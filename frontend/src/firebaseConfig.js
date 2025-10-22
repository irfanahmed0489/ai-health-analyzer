import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyAaM_w97QLMgWnXIYPV3GVJz0X-lpaDBVQ",
  authDomain: "g-one-4d319.firebaseapp.com",
  databaseURL: "https://g-one-4d319-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "g-one-4d319",
  storageBucket: "g-one-4d319.firebasestorage.app",
  messagingSenderId: "262792900753",
  appId: "1:262792900753:web:2227ec3e7e765167f8cf30",
  measurementId: "G-VZSNTP6GPH"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);
export default app;