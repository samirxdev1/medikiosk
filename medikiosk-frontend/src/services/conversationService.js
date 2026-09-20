// src/services/conversationService.js

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

const getAuthHeaders = (isFormData = false) => {
  const token = sessionStorage.getItem('token');
  const headers = {};
  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

export const startConversation = async (visitId, chiefComplaint, languageCode = 'en') => {
  const response = await fetch(`${API_BASE_URL}/converse/start`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ visitId, chiefComplaint, languageCode }),
  });
  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to start conversation');
  }
  return data.data;
};

export const nextTurn = async (conversationId, answer, inputMode) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 35000);
  try {
    const response = await fetch(`${API_BASE_URL}/converse/next`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ conversationId, answer, inputMode }),
      signal: controller.signal,
    });
    const data = await response.json();
    if (!response.ok || !data.success) {
      throw new Error(data.message || 'Failed to process next turn');
    }
    return data.data;
  } finally {
    clearTimeout(timeoutId);
  }
};

export const completeConversation = async (conversationId) => {
  const response = await fetch(`${API_BASE_URL}/converse/${conversationId}/complete`, {
    method: 'PUT',
    headers: getAuthHeaders(),
  });
  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to complete conversation');
  }
  return data.data;
};

export const getConversation = async (conversationId) => {
  const response = await fetch(`${API_BASE_URL}/converse/${conversationId}`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });
  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Failed to fetch conversation');
  }
  return data.data;
};

export const transcribeVoice = async (audioBlob, languageCode = 'en-IN') => {
  const formData = new FormData();
  formData.append('audio', audioBlob, 'recording.webm');
  formData.append('languageCode', languageCode);

  const response = await fetch(`${API_BASE_URL}/voice/transcribe`, {
    method: 'POST',
    headers: getAuthHeaders(true),
    body: formData,
  });
  const data = await response.json();
  if (!response.ok || !data.success) {
    throw new Error(data.message || 'Transcription failed');
  }
  return data.data;
};
