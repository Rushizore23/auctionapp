// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDeG0p2grVfJ532Fujvvks5FzpLW5IIQz0",
  authDomain: "auctionadmin-e8003.firebaseapp.com",
  projectId: "auctionadmin-e8003",
  storageBucket: "auctionadmin-e8003.firebasestorage.app",
  messagingSenderId: "111142833374",
  appId: "1:111142833374:web:af63be54b7eb4e214c864f",
  measurementId: "G-W35D70FCYV"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);