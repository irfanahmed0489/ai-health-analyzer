import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Symptom Analysis
export const analyzeSymptoms = async (symptoms, userId, age = null, gender = null) => {
  try {
    const response = await apiClient.post('/api/analyze', {
      symptoms,
      userId,
      age,
      gender
    });
    return response.data;
  } catch (error) {
    console.error('Error analyzing symptoms:', error);
    throw error;
  }
};

// Health Coaching
export const getHealthCoaching = async (userId, period = 'week') => {
  try {
    const response = await apiClient.post('/api/coach', {
      userId,
      period
    });
    return response.data;
  } catch (error) {
    console.error('Error getting coaching:', error);
    throw error;
  }
};

// Health Trends
export const getHealthTrends = async (userId) => {
  try {
    const response = await apiClient.post('/api/trends', {
      userId
    });
    return response.data;
  } catch (error) {
    console.error('Error getting trends:', error);
    throw error;
  }
};

// Health Notes
export const addNote = async (userId, note, date = null) => {
  try {
    const response = await apiClient.post('/api/notes', {
      userId,
      note,
      date
    });
    return response.data;
  } catch (error) {
    console.error('Error adding note:', error);
    throw error;
  }
};

export const getNotes = async (userId) => {
  try {
    const response = await apiClient.get(`/api/notes/${userId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching notes:', error);
    throw error;
  }
};

// Medications
export const addMedication = async (userId, medicationData) => {
  try {
    const response = await apiClient.post('/api/medications', {
      userId,
      ...medicationData
    });
    return response.data;
  } catch (error) {
    console.error('Error adding medication:', error);
    throw error;
  }
};

export const getMedications = async (userId) => {
  try {
    const response = await apiClient.get(`/api/medications/${userId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching medications:', error);
    throw error;
  }
};

// Generate Report
export const generateReport = async (userId, startDate = null, endDate = null) => {
  try {
    const response = await apiClient.post('/api/report', {
      userId,
      startDate,
      endDate
    });
    return response.data;
  } catch (error) {
    console.error('Error generating report:', error);
    throw error;
  }
};

// Get User History
export const getUserHistory = async (userId) => {
  try {
    const response = await apiClient.get(`/api/history/${userId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching history:', error);
    throw error;
  }
};

// Health Check
export const checkAPIHealth = async () => {
  try {
    const response = await apiClient.get('/health');
    return response.data;
  } catch (error) {
    console.error('Error checking API health:', error);
    throw error;
  }
};

export default apiClient