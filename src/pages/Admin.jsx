import React from 'react';
import { useAuth } from '../context/AuthContext';
import '../styles/Admin.css';

const Admin = () => {
  const { currentUser } = useAuth();

  return (
    <div className="admin-page-container container">
      <div className="admin-header-card">
        <h1>Admin Dashboard</h1>
        <p className="admin-subtext">RoomieMatch System Administration & Overview</p>

        <div className="admin-info-box">
          <div className="admin-info-item">
            <span>Administrator Name</span>
            <strong>{currentUser?.displayName || 'Admin'}</strong>
          </div>
          <div className="admin-info-item">
            <span>Admin Email</span>
            <strong>{currentUser?.email || 'N/A'}</strong>
          </div>
        </div>

        <div className="admin-placeholder-box">
          <h3>Admin Dashboard Ready</h3>
          <p>
            You have administrator privileges. Additional management tools, statistics, and reporting will appear here.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Admin;
