import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyCiDNSutcbEiTHcJRYwTYRTwZ26R1VrkxY",
  authDomain: "eshopy-60abb.firebaseapp.com",
  projectId: "eshopy-60abb",
  storageBucket: "eshopy-60abb.firebasestorage.app",
  messagingSenderId: "12849385764",
  appId: "1:12849385764:web:e0c7b677683b549f19a3b1",
  measurementId: "G-9W3JCM9C9L"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const analytics = null;
