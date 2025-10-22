import { 
  signInWithPopup, 
  signOut as firebaseSignOut,
  onAuthStateChanged 
} from 'firebase/auth';
import { 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  where, 
  orderBy, 
  limit,
  doc,
  setDoc,
  deleteDoc,
  Timestamp
} from 'firebase/firestore';
import { auth, googleProvider, db } from './firebaseConfig';

// Authentication Services
export const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error('Error signing in with Google:', error);
    throw error;
  }
};

export const signOut = async () => {
  try {
    await firebaseSignOut(auth);
  } catch (error) {
    console.error('Error signing out:', error);
    throw error;
  }
};

export const getCurrentUser = () => {
  return auth.currentUser;
};

export const onAuthChange = (callback) => {
  return onAuthStateChanged(auth, callback);
};

// Firestore Services

// Health Analyses
export const saveAnalysis = async (userId, symptoms, predictions) => {
  try {
    const analysisData = {
      userId,
      symptoms,
      predictions,
      timestamp: Timestamp.now(),
      createdAt: new Date().toISOString()
    };
    
    const docRef = await addDoc(collection(db, 'analyses'), analysisData);
    return { id: docRef.id, ...analysisData };
  } catch (error) {
    console.error('Error saving analysis:', error);
    throw error;
  }
};

export const getUserAnalyses = async (userId, limitCount = 50) => {
  try {
    const q = query(
      collection(db, 'analyses'),
      where('userId', '==', userId),
      orderBy('timestamp', 'desc'),
      limit(limitCount)
    );
    
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error fetching analyses:', error);
    throw error;
  }
};

// Health Notes
export const addHealthNote = async (userId, note, date = null) => {
  try {
    const noteData = {
      userId,
      note,
      date: date || new Date().toISOString().split('T')[0],
      timestamp: Timestamp.now(),
      createdAt: new Date().toISOString()
    };
    
    const docRef = await addDoc(collection(db, 'health_notes'), noteData);
    return { id: docRef.id, ...noteData };
  } catch (error) {
    console.error('Error adding note:', error);
    throw error;
  }
};

export const getUserNotes = async (userId) => {
  try {
    const q = query(
      collection(db, 'health_notes'),
      where('userId', '==', userId),
      orderBy('timestamp', 'desc')
    );
    
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error fetching notes:', error);
    throw error;
  }
};

export const deleteHealthNote = async (noteId) => {
  try {
    await deleteDoc(doc(db, 'health_notes', noteId));
  } catch (error) {
    console.error('Error deleting note:', error);
    throw error;
  }
};

// Medications
export const addMedication = async (userId, medicationData) => {
  try {
    const medData = {
      userId,
      ...medicationData,
      timestamp: Timestamp.now(),
      createdAt: new Date().toISOString(),
      active: true
    };
    
    const docRef = await addDoc(collection(db, 'medications'), medData);
    return { id: docRef.id, ...medData };
  } catch (error) {
    console.error('Error adding medication:', error);
    throw error;
  }
};

export const getUserMedications = async (userId) => {
  try {
    const q = query(
      collection(db, 'medications'),
      where('userId', '==', userId),
      where('active', '==', true)
    );
    
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
  } catch (error) {
    console.error('Error fetching medications:', error);
    throw error;
  }
};

export const updateMedication = async (medId, updates) => {
  try {
    const medRef = doc(db, 'medications', medId);
    await setDoc(medRef, updates, { merge: true });
  } catch (error) {
    console.error('Error updating medication:', error);
    throw error;
  }
};

export const deleteMedication = async (medId) => {
  try {
    const medRef = doc(db, 'medications', medId);
    await setDoc(medRef, { active: false }, { merge: true });
  } catch (error) {
    console.error('Error deleting medication:', error);
    throw error;
  }
};

// Coaching Sessions
export const saveCoachingSession = async (userId, report) => {
  try {
    const sessionData = {
      userId,
      report,
      timestamp: Timestamp.now(),
      createdAt: new Date().toISOString()
    };
    
    const docRef = await addDoc(collection(db, 'coaching_sessions'), sessionData);
    return { id: docRef.id, ...sessionData };
  } catch (error) {
    console.error('Error saving coaching session:', error);
    throw error;
  }
};

export const getLatestCoachingSession = async (userId) => {
  try {
    const q = query(
      collection(db, 'coaching_sessions'),
      where('userId', '==', userId),
      orderBy('timestamp', 'desc'),
      limit(1)
    );
    
    const querySnapshot = await getDocs(q);
    if (querySnapshot.empty) return null;
    
    const doc = querySnapshot.docs[0];
    return { id: doc.id, ...doc.data() };
  } catch (error) {
    console.error('Error fetching coaching session:', error);
    throw error;
  }
};

// User Profile
export const saveUserProfile = async (userId, profileData) => {
  try {
    const userRef = doc(db, 'users', userId);
    await setDoc(userRef, {
      ...profileData,
      updatedAt: Timestamp.now()
    }, { merge: true });
  } catch (error) {
    console.error('Error saving user profile:', error);
    throw error;
  }
};

export const getUserProfile = async (userId) => {
  try {
    const userRef = doc(db, 'users', userId);
    const docSnap = await getDoc(userRef);
    
    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() };
    }
    return null;
  } catch (error) {
    console.error('Error fetching user profile:', error);
    throw error;
  }
};