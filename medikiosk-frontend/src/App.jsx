import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import { AuthProvider } from './context/AuthContext';
import { PatientProvider } from './context/PatientContext';
import { VisitProvider } from './context/VisitContext';
import { PhysicianAuthProvider } from './context/PhysicianAuthContext';
import AppRoutes from './routes';

function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <AuthProvider>
          <PatientProvider>
            <VisitProvider>
              <PhysicianAuthProvider>
                <AppRoutes />
              </PhysicianAuthProvider>
            </VisitProvider>
          </PatientProvider>
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}

export default App;

