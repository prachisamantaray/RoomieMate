import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const AdminRoute = ({ children }) => {
  const { currentUser, userRole, loading } = useAuth();

  if (loading) {
    return (
      <div className="page-container">
        <div style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
          <p>Verifying admin permissions...</p>
        </div>
      </div>
    );
  }

  // Redirect logged-out users to /login
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  // Redirect non-admin authenticated users to /dashboard
  if (userRole !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default AdminRoute;
