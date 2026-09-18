import React from 'react';
import { Routes, Route } from 'react-router-dom';
import WelcomePage from './pages/WelcomePage';
import AuthPage from './pages/AuthPage';
import ConversationPage from './pages/ConversationPage';
import DocumentUploadPage from './pages/DocumentUploadPage';

import SummaryPage from './pages/SummaryPage';

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<WelcomePage />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/conversation" element={<ConversationPage />} />
      <Route path="/documents" element={<DocumentUploadPage />} />
      <Route path="/summary" element={<SummaryPage />} />
    </Routes>
  );
};

export default AppRoutes;