import React from 'react';
import { Navigate } from 'react-router-dom';
import { usePhysicianAuth } from '../../context/PhysicianAuthContext';

const PhysicianProtectedRoute = ({ children }) => {
  const { isAuthenticated } = usePhysicianAuth();

  if (!isAuthenticated) {
    return <Navigate to="/physician/login" replace />;
  }

  return children;
};

export default PhysicianProtectedRoute;
