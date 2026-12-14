import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBdWb7xkJuGZJ9An2iTLYHzDbWSM4xwEBs",
  authDomain: "usdt-a1c51.firebaseapp.com",
  projectId: "usdt-a1c51",
  storageBucket: "usdt-a1c51.firebasestorage.app",
  messagingSenderId: "735136106491",
  appId: "1:735136106491:web:721fda445b471d04032d5e",
  measurementId: "G-Y808XPQTNW"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const analytics = null;
