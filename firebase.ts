
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { getAuth, GoogleAuthProvider } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

// Your verified web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAKhjebj3A4QhfTLm9XLlUM-A6bC0EPqkM",
  authDomain: "icreate-vitb.firebaseapp.com",
  projectId: "icreate-vitb",
  storageBucket: "icreate-vitb.firebasestorage.app",
  messagingSenderId: "875798061410",
  appId: "1:875798061410:web:0b41cb4c427154f9750c3b",
  measurementId: "G-QXJSZLQGMZ"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
// Export Firestore instance
export const db = getFirestore(app);
// Export Auth instances
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
