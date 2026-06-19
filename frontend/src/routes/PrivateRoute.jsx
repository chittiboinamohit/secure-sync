import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        backgroundColor: 'hsl(var(--background))',
        color: 'hsl(var(--foreground))'
      }}>
        <div className="presence-avatar" style={{ borderStyle: 'dashed' }}>...</div>
      </div>
    );
  }

  // Redirect to login if user is not authenticated
  return user ? children : <Navigate to="/login" replace />;
};

export default PrivateRoute;
