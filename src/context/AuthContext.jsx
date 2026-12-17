import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  updateProfile
} from 'firebase/auth';
import { doc, setDoc, getDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase/config';

const AuthContext = createContext();

// Custom hook to use AuthContext easily in components
export const useAuth = () => {
  return useContext(AuthContext);
};

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);

  // Register user and create Firestore profile document users/{uid} with role: "user"
  const register = async (email, password, name) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Update display name in Firebase Auth profile
    await updateProfile(user, { displayName: name });

    // Store user document in Firestore using user.uid as document ID with role: "user"
    await setDoc(doc(db, 'users', user.uid), {
      name: name,
      email: email,
      role: 'user',
      createdAt: serverTimestamp()
    });

    return user;
  };

  // Login existing user
  const login = (email, password) => {
    return signInWithEmailAndPassword(auth, email, password);
  };

  // Logout current user
  const logout = () => {
    return signOut(auth);
  };

  // Subscribe to Firebase auth state changes to persist session and load user role in real-time
  useEffect(() => {
    let unsubscribeDoc = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      console.log('AUTH DEBUG UID:', user?.uid);
      setCurrentUser(user);

      if (unsubscribeDoc) {
        unsubscribeDoc();
        unsubscribeDoc = null;
      }

      if (user) {
        const userDocRef = doc(db, 'users', user.uid);
        
        // Immediate getDoc read for fast initial hydration
        try {
          const initialSnap = await getDoc(userDocRef);
          if (initialSnap.exists()) {
            const data = initialSnap.data();
            const fetchedRole = (data.role || 'user').toLowerCase().trim();
            console.log('AUTH DEBUG ROLE:', fetchedRole);
            setUserRole(fetchedRole);
          } else {
            console.warn('Document users/' + user.uid + ' does not exist in Firestore. Checking roommateProfiles...');
            const profileSnap = await getDoc(doc(db, 'roommateProfiles', user.uid));
            if (profileSnap.exists() && profileSnap.data().role) {
              const pRole = profileSnap.data().role.toLowerCase().trim();
              console.log('AUTH DEBUG FALLBACK ROLE:', pRole);
              setUserRole(pRole);
            } else {
              setUserRole('user');
            }
          }
        } catch (err) {
          console.error('[AUTH ERROR] Initial getDoc failed:', err);
          setUserRole('user');
        } finally {
          setLoading(false);
        }

        // Attach real-time listener for subsequent updates
        unsubscribeDoc = onSnapshot(userDocRef, (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            const fetchedRole = (data.role || 'user').toLowerCase().trim();
            setUserRole(fetchedRole);
          }
        }, (err) => {
          console.error('[AUTH ERROR] Real-time snapshot listener error:', err);
        });
      } else {
        setUserRole(null);
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeDoc) unsubscribeDoc();
    };
  }, []);

  const isAdmin = userRole === 'admin';

  console.log('[AUTH CONTEXT RENDER] userRole:', userRole, 'isAdmin:', isAdmin, 'loading:', loading);

  const value = {
    currentUser,
    userRole,
    isAdmin,
    loading,
    register,
    login,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

