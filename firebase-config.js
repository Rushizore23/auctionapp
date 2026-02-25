// firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyDeG0p2grVfJ532Fujvvks5FzpLW5IIQz0",
  authDomain: "auctionadmin-e8003.firebaseapp.com",
  projectId: "auctionadmin-e8003",
  storageBucket: "auctionadmin-e8003.appspot.com",
  messagingSenderId: "111142833374",
  appId: "1:111142833374:web:af63be54b7eb4e214c864f"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const storage = getStorage(app);