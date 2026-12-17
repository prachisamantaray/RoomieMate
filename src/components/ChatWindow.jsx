import React, { useState, useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble';

const ChatWindow = ({ 
  connection, 
  messages, 
  currentUid, 
  onSendMessage, 
  onBack, 
  loadingMessages 
}) => {
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);

  const otherUser = connection?.otherUser || {};
  const maxChars = 500;

  // Auto scroll to bottom when messages update
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!inputText.trim() || sending) return;

    try {
      setSending(true);
      const text = inputText;
      setInputText('');
      await onSendMessage(text);
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  if (!connection) {
    return (
      <div className="chat-window-empty">
        <div className="empty-chat-icon">💬</div>
        <h3>Select a roommate to start chatting</h3>
        <p>Choose an accepted connection from the sidebar to view conversations.</p>
      </div>
    );
  }

  return (
    <div className="chat-window">
      {/* Header */}
      <div className="chat-window-header">
        <button className="chat-back-btn" onClick={onBack} title="Back to connections">
          ← Back
        </button>
        <div className="chat-user-avatar">
          {(otherUser.name || 'R').charAt(0).toUpperCase()}
        </div>
        <div className="chat-header-info">
          <h2>{otherUser.name || 'Roommate Candidate'}</h2>
          {otherUser.city && <span className="chat-user-city">📍 {otherUser.city}</span>}
        </div>
      </div>

      {/* Messages Feed */}
      <div className="chat-messages-container">
        {loadingMessages ? (
          <div className="chat-feed-loading">
            <p>Loading messages...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="chat-feed-empty">
            <p>No messages yet. Start the conversation!</p>
          </div>
        ) : (
          messages.map((msg) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              isCurrentUser={msg.senderId === currentUid}
            />
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <form className="chat-input-area" onSubmit={handleSubmit}>
        <div className="chat-input-wrapper">
          <textarea
            className="chat-textarea"
            placeholder="Type your message..."
            value={inputText}
            maxLength={maxChars}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
          />
          <span className={`char-count ${inputText.length >= maxChars ? 'limit' : ''}`}>
            {inputText.length}/{maxChars}
          </span>
        </div>

        <button 
          type="submit" 
          className="btn btn-primary send-btn"
          disabled={!inputText.trim() || sending}
        >
          {sending ? 'Sending...' : 'Send'}
        </button>
      </form>
    </div>
  );
};

export default ChatWindow;
