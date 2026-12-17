import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  getConnectedRoommatesWithChats, 
  subscribeToMessages, 
  sendMessage,
  getChatId
} from '../utils/chat';
import ChatList from '../components/ChatList';
import ChatWindow from '../components/ChatWindow';
import '../styles/Chat.css';

const Chat = () => {
  const { currentUser } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [connections, setConnections] = useState([]);
  const [activeConnection, setActiveConnection] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [error, setError] = useState('');
  
  // Mobile responsive toggle view state ('list' | 'chat')
  const [mobileView, setMobileView] = useState('list');

  // Load all connections
  const loadConnections = async (targetUserId = null) => {
    if (!currentUser?.uid) return;

    try {
      setLoadingList(true);
      setError('');
      const data = await getConnectedRoommatesWithChats(currentUser.uid);
      setConnections(data);

      // Check target UID from location state if passed from Requests / Dashboard
      const initialUid = targetUserId || location.state?.targetUserId;

      if (initialUid && data.length > 0) {
        const found = data.find(c => c.otherUser.id === initialUid);
        if (found) {
          setActiveConnection(found);
          setMobileView('chat');
        } else if (data.length > 0 && !activeConnection) {
          // If specified target not in connections, default to first or keep null
          setActiveConnection(data[0]);
        }
      } else if (data.length > 0 && !activeConnection) {
        // Default to first connection if none active yet on desktop
        if (window.innerWidth > 768) {
          setActiveConnection(data[0]);
        }
      }
    } catch (err) {
      console.error('Error loading chat connections:', err);
      if (err.code === 'permission-denied') {
        setError('Firebase Permission Error: Security rules do not allow access to chats.');
      } else {
        setError('Failed to load your connections. Please try again.');
      }
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    loadConnections();
  }, [currentUser]);

  // Subscribe to messages whenever activeConnection changes
  useEffect(() => {
    if (!activeConnection?.chatId) {
      setMessages([]);
      return;
    }

    setLoadingMessages(true);
    const unsubscribe = subscribeToMessages(activeConnection.chatId, (newMessages) => {
      setMessages(newMessages);
      setLoadingMessages(false);
    });

    return () => unsubscribe();
  }, [activeConnection?.chatId]);

  const handleSelectConnection = (conn) => {
    setActiveConnection(conn);
    setMobileView('chat');
  };

  const handleSendMessage = async (text) => {
    if (!activeConnection || !currentUser?.uid) return;

    const chatId = activeConnection.chatId;
    const otherUid = activeConnection.otherUser.id;

    await sendMessage(chatId, currentUser.uid, otherUid, text);

    // Update local connections list preview
    setConnections(prev => prev.map(c => {
      if (c.chatId === chatId) {
        return {
          ...c,
          lastMessage: text,
          updatedAt: new Date()
        };
      }
      return c;
    }));
  };

  const handleBackToList = () => {
    setMobileView('list');
  };

  if (error) {
    return (
      <div className="page-container">
        <div className="chat-error-card">
          <p style={{ color: '#991b1b', fontWeight: 600 }}>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-page-container container">
      <div className="chat-header-section">
        <h1>Roommate Chat</h1>
        <p>Connect and talk with your accepted roommate matches in real time.</p>
      </div>

      <div className={`chat-layout-card mobile-view-${mobileView}`}>
        {/* Left Side Sidebar */}
        <div className="chat-sidebar">
          <div className="chat-sidebar-header">
            <h3>Messages</h3>
          </div>
          <ChatList
            connections={connections}
            activeChatId={activeConnection?.chatId}
            onSelectConnection={handleSelectConnection}
            loading={loadingList}
          />
        </div>

        {/* Right Side Conversation Area */}
        <div className="chat-main-area">
          <ChatWindow
            connection={activeConnection}
            messages={messages}
            currentUid={currentUser?.uid}
            onSendMessage={handleSendMessage}
            onBack={handleBackToList}
            loadingMessages={loadingMessages}
          />
        </div>
      </div>
    </div>
  );
};

export default Chat;
