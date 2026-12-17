import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  addDoc, 
  updateDoc, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../firebase/config';

/**
 * Generate a deterministic chatId from two user UIDs
 */
export const getChatId = (uid1, uid2) => {
  if (!uid1 || !uid2) return null;
  return [uid1, uid2].sort().join('_');
};

/**
 * Fetch all accepted roommates for the current user and their profile details,
 * along with active chat document metadata (if any).
 */
export const getConnectedRoommatesWithChats = async (currentUid) => {
  if (!currentUid) return [];

  // 1. Get accepted requests where current user is sender or receiver
  const sentQuery = query(
    collection(db, 'roommateRequests'),
    where('senderId', '==', currentUid),
    where('status', '==', 'accepted')
  );

  const receivedQuery = query(
    collection(db, 'roommateRequests'),
    where('receiverId', '==', currentUid),
    where('status', '==', 'accepted')
  );

  const [sentSnap, receivedSnap] = await Promise.all([
    getDocs(sentQuery),
    getDocs(receivedQuery)
  ]);

  const connectedUserIds = new Set();
  sentSnap.forEach(docSnap => {
    connectedUserIds.add(docSnap.data().receiverId);
  });
  receivedSnap.forEach(docSnap => {
    connectedUserIds.add(docSnap.data().senderId);
  });

  const connections = [];

  // 2. Fetch profile & chat metadata for each connected user
  for (const otherUid of connectedUserIds) {
    const chatId = getChatId(currentUid, otherUid);
    
    // Fetch profile
    let profile = { name: 'Roommate Candidate', city: '' };
    try {
      const profileSnap = await getDoc(doc(db, 'roommateProfiles', otherUid));
      if (profileSnap.exists()) {
        profile = { id: otherUid, ...profileSnap.data() };
      }
    } catch (e) {
      console.error(`Error fetching profile for ${otherUid}:`, e);
    }

    // Fetch chat doc (if exists)
    let chatData = null;
    try {
      const chatSnap = await getDoc(doc(db, 'chats', chatId));
      if (chatSnap.exists()) {
        chatData = chatSnap.data();
      }
    } catch (e) {
      console.error(`Error fetching chat metadata for ${chatId}:`, e);
    }

    connections.push({
      chatId,
      otherUser: profile,
      lastMessage: chatData?.lastMessage || '',
      updatedAt: chatData?.updatedAt || null
    });
  }

  // Sort by latest message / updatedAt descending
  connections.sort((a, b) => {
    const timeA = a.updatedAt?.toMillis ? a.updatedAt.toMillis() : (a.updatedAt?.seconds ? a.updatedAt.seconds * 1000 : 0);
    const timeB = b.updatedAt?.toMillis ? b.updatedAt.toMillis() : (b.updatedAt?.seconds ? b.updatedAt.seconds * 1000 : 0);
    return timeB - timeA;
  });

  return connections;
};

/**
 * Subscribe to real-time messages in a specific chat room
 */
export const subscribeToMessages = (chatId, callback) => {
  if (!chatId) return () => {};

  console.log('[CHAT DEBUG] Subscribing to messages for chatId:', chatId);
  const colRef = collection(db, 'chats', chatId, 'messages');

  return onSnapshot(colRef, (snapshot) => {
    console.log('[CHAT DEBUG] onSnapshot fired! Total raw docs received:', snapshot.docs.length);
    const messages = snapshot.docs.map(docSnap => ({
      id: docSnap.id,
      ...docSnap.data()
    }));

    // Sort chronologically by createdAt (handling null/pending serverTimestamps)
    messages.sort((a, b) => {
      const getMillis = (t) => {
        if (!t) return Date.now(); // pending timestamp defaults to current time
        if (t.toMillis) return t.toMillis();
        if (t.seconds) return t.seconds * 1000;
        if (t instanceof Date) return t.getTime();
        return 0;
      };
      return getMillis(a.createdAt) - getMillis(b.createdAt);
    });

    console.log('[CHAT DEBUG] Sorted messages array being passed to callback:', messages);
    callback(messages);
  }, (err) => {
    console.error('[CHAT DEBUG ERROR] Error in messages snapshot listener:', err);
  });
};

/**
 * Send a message in a chat room
 */
export const sendMessage = async (chatId, currentUid, otherUid, text) => {
  const trimmedText = text.trim();
  if (!trimmedText || trimmedText.length > 500) {
    console.warn('[CHAT DEBUG] Message validation failed. Empty or too long:', trimmedText);
    return;
  }

  console.log('[CHAT DEBUG] 1. Initiating sendMessage with:', { chatId, currentUid, otherUid, text: trimmedText });

  const chatDocRef = doc(db, 'chats', chatId);
  
  try {
    // 1. Ensure parent chat document exists or update metadata
    console.log('[CHAT DEBUG] 2. Setting/Updating parent chat document:', chatId);
    await setDoc(chatDocRef, {
      participants: [currentUid, otherUid],
      lastMessage: trimmedText,
      updatedAt: serverTimestamp()
    }, { merge: true });
    console.log('[CHAT DEBUG] 3. Parent chat document set successfully.');

    // 2. Add message to subcollection
    const messagesColRef = collection(db, 'chats', chatId, 'messages');
    console.log('[CHAT DEBUG] 4. Adding message document to subcollection...');
    const docRef = await addDoc(messagesColRef, {
      senderId: currentUid,
      text: trimmedText,
      createdAt: serverTimestamp()
    });
    console.log('[CHAT DEBUG] 5. Message document added successfully with ID:', docRef.id);
  } catch (err) {
    console.error('[CHAT DEBUG ERROR] Error during sendMessage write:', err);
    throw err;
  }
};
