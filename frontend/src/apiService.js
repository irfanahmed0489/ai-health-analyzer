import axios from 'axios';

// FIXED: Ensure the API URL always includes the port
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

console.log('API Base URL:', API_BASE_URL); // Debug log

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 second timeout
});

// Add request interceptor for debugging
apiClient.interceptors.request.use(
  (config) => {
    console.log('Making request to:', config.baseURL + config.url);
    return config;
  },
  (error) => {
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

// Add response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.code === 'ERR_NETWORK' || error.message.includes('ERR_CONNECTION_REFUSED')) {
      console.error('Backend server is not running! Start it with: uvicorn main:app --reload --port 8000');
      throw new Error('Cannot connect to backend server. Please ensure the backend is running on http://localhost:8000');
    }
    
    if (error.response) {
      // Server responded with error status
      console.error('API Error Response:', error.response.data);
      throw new Error(error.response.data.detail || 'API request failed');
    } else if (error.request) {
      // Request was made but no response received
      console.error('No response received:', error.request);
      throw new Error('No response from server. Check if backend is running.');
    } else {
      // Something else happened
      console.error('Error:', error.message);
      throw error;
    }
  }
);

// Symptom Analysis
export const analyzeSymptoms = async (symptoms, userId, age = null, gender = null) => {
  try {
    console.log('Analyzing symptoms:', { symptoms, userId });
    const response = await apiClient.post('/api/analyze', {
      symptoms,
      userId,
      age,
      gender
    });
    return response.data;
  } catch (error) {
    console.error('Error analyzing symptoms:', error.message);
    throw error;
  }
};

// Health Coaching
export const getHealthCoaching = async (userId, period = 'week') => {
  try {
    console.log('Getting health coaching for user:', userId);
    const response = await apiClient.post('/api/coach', {
      userId,
      period
    });
    return response.data;
  } catch (error) {
    console.error('Error getting coaching:', error.message);
    throw error;
  }
};

// Health Trends
export const getHealthTrends = async (userId) => {
  try {
    console.log('Getting health trends for user:', userId);
    const response = await apiClient.post('/api/trends', {
      userId
    });
    return response.data;
  } catch (error) {
    console.error('Error getting trends:', error.message);
    throw error;
  }
};

// Health Notes
export const addNote = async (userId, note, date = null) => {
  try {
    console.log('Adding note for user:', userId);
    const response = await apiClient.post('/api/notes', {
      userId,
      note,
      date: date || new Date().toISOString().split('T')[0]
    });
    return response.data;
  } catch (error) {
    console.error('Error adding note:', error.message);
    throw error;
  }
};

export const getNotes = async (userId) => {
  try {
    console.log('Fetching notes for user:', userId);
    const response = await apiClient.get(`/api/notes/${userId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching notes:', error.message);
    throw error;
  }
};

// Medications
export const addMedication = async (userId, medicationData) => {
  try {
    console.log('Adding medication for user:', userId);
    const response = await apiClient.post('/api/medications', {
      userId,
      ...medicationData
    });
    return response.data;
  } catch (error) {
    console.error('Error adding medication:', error.message);
    throw error;
  }
};

export const getMedications = async (userId) => {
  try {
    console.log('Fetching medications for user:', userId);
    const response = await apiClient.get(`/api/medications/${userId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching medications:', error.message);
    throw error;
  }
};

// Generate Report
export const generateReport = async (userId, startDate = null, endDate = null) => {
  try {
    console.log('Generating report for user:', userId);
    const response = await apiClient.post('/api/report', {
      userId,
      startDate,
      endDate
    });
    return response.data;
  } catch (error) {
    console.error('Error generating report:', error.message);
    throw error;
  }
};

// Get User History
export const getUserHistory = async (userId) => {
  try {
    console.log('Fetching history for user:', userId);
    const response = await apiClient.get(`/api/history/${userId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching history:', error.message);
    throw error;
  }
};

// Health Check
export const checkAPIHealth = async () => {
  try {
    console.log('Checking API health...');
    const response = await apiClient.get('/health');
    console.log('API Health:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error checking API health:', error.message);
    throw error;
  }
};

export default apiClient;