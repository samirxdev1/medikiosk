import React from 'react';
import { Routes, Route } from 'react-router-dom';
import WelcomePage from './pages/WelcomePage';
import AuthPage from './pages/AuthPage';
import ConversationPage from './pages/ConversationPage';
import DocumentUploadPage from './pages/DocumentUploadPage';

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<WelcomePage />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/conversation" element={<ConversationPage />} />
      <Route path="/documents" element={<DocumentUploadPage />} />
    </Routes>
  );
};

export default AppRoutes;