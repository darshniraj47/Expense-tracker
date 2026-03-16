// Firebase Configuration
// Applied from user project credentials
const firebaseConfig = {
  apiKey: "AIzaSyDCnmxSCNNgVqu1Z1wERAOs-VZdAVC3O_w",
  authDomain: "expense-tracker-c9d97.firebaseapp.com",
  projectId: "expense-tracker-c9d97",
  storageBucket: "expense-tracker-c9d97.firebasestorage.app",
  messagingSenderId: "860009543057",
  appId: "1:860009543057:web:09ef3e91e21f41ed669630",
  measurementId: "G-DLED6X8C93"
};

// Initialize Firebase (Compat mode for simple script tags)
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

// Export as globals
window.auth = auth;
window.db = db;
window.firebase = firebase;
