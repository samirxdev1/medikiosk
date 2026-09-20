import React from 'react';
import { Routes, Route } from 'react-router-dom';
import WelcomePage from './pages/WelcomePage';
import AuthPage from './pages/AuthPage';
import ConversationPage from './pages/ConversationPage';
import DocumentUploadPage from './pages/DocumentUploadPage';
import SummaryPage from './pages/SummaryPage';

import PhysicianLoginPage from './pages/physician/PhysicianLoginPage';
import PhysicianQueuePage from './pages/physician/PhysicianQueuePage';
import PatientFullRecordPage from './pages/physician/PatientFullRecordPage';
import PhysicianProtectedRoute from './components/physician/PhysicianProtectedRoute';

const AppRoutes = () => {
  return (
    <Routes>
      {/* Patient Kiosk Flow */}
      <Route path="/" element={<WelcomePage />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/conversation" element={<ConversationPage />} />
      <Route path="/documents" element={<DocumentUploadPage />} />
      <Route path="/summary" element={<SummaryPage />} />

      {/* Physician Module */}
      <Route path="/physician/login" element={<PhysicianLoginPage />} />
      <Route
        path="/physician/queue"
        element={
          <PhysicianProtectedRoute>
            <PhysicianQueuePage />
          </PhysicianProtectedRoute>
        }
      />
      <Route
        path="/physician/visit/:visitId"
        element={
          <PhysicianProtectedRoute>
            <PatientFullRecordPage />
          </PhysicianProtectedRoute>
        }
      />
    </Routes>
  );
};

export default AppRoutes;