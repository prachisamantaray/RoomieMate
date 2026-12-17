import React from 'react';

const ChatList = ({ connections, activeChatId, onSelectConnection, loading }) => {
  if (loading) {
    return (
      <div className="chat-list-loading">
        <p>Loading connections...</p>
      </div>
    );
  }

  if (!connections || connections.length === 0) {
    return (
      <div className="chat-list-empty">
        <p>No connections yet.</p>
        <span className="chat-empty-subtext">Accept roommate requests to start chatting!</span>
      </div>
    );
  }

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp.seconds * 1000);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    
    if (isToday) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <div className="chat-list">
      {connections.map((item) => {
        const isSelected = item.chatId === activeChatId;
        const name = item.otherUser?.name || 'Roommate Candidate';
        const city = item.otherUser?.city;

        return (
          <button
            key={item.chatId}
            className={`chat-list-item ${isSelected ? 'active' : ''}`}
            onClick={() => onSelectConnection(item)}
          >
            <div className="chat-avatar">
              {name.charAt(0).toUpperCase()}
            </div>

            <div className="chat-item-content">
              <div className="chat-item-header">
                <span className="chat-item-name">{name}</span>
                {item.updatedAt && (
                  <span className="chat-item-time">{formatTime(item.updatedAt)}</span>
                )}
              </div>

              {city && <span className="chat-item-city">📍 {city}</span>}

              <p className="chat-item-preview">
                {item.lastMessage || 'No messages yet. Start the conversation!'}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
};

export default ChatList;
