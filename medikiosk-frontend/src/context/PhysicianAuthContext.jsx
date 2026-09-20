import React, { createContext, useContext, useState, useEffect } from 'react';

const PhysicianAuthContext = createContext(null);

export const usePhysicianAuth = () => {
  const context = useContext(PhysicianAuthContext);
  if (!context) {
    throw new Error('usePhysicianAuth must be used within a PhysicianAuthProvider');
  }
  return context;
};

export const PhysicianAuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => sessionStorage.getItem('physicianToken') || null);
  const [physician, setPhysician] = useState(() => {
    const stored = sessionStorage.getItem('physicianUser');
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch {
        return null;
      }
    }
    return null;
  });

  useEffect(() => {
    if (token) {
      sessionStorage.setItem('physicianToken', token);
    } else {
      sessionStorage.removeItem('physicianToken');
    }
  }, [token]);

  useEffect(() => {
    if (physician) {
      sessionStorage.setItem('physicianUser', JSON.stringify(physician));
    } else {
      sessionStorage.removeItem('physicianUser');
    }
  }, [physician]);

  const login = (newToken, physicianData) => {
    setToken(newToken);
    setPhysician(physicianData);
  };

  const logout = () => {
    setToken(null);
    setPhysician(null);
    sessionStorage.removeItem('physicianToken');
    sessionStorage.removeItem('physicianUser');
  };

  return (
    <PhysicianAuthContext.Provider
      value={{
        token,
        physician,
        login,
        logout,
        isAuthenticated: !!token,
      }}
    >
      {children}
    </PhysicianAuthContext.Provider>
  );
};
