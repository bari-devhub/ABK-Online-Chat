import { initializeApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-database.js";

// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBKz5L9wiobe-puIOfe2bIFsHgMOMgkZRg",
  authDomain: "abk-chat-online.firebaseapp.com",
  databaseURL: "https://abk-chat-online-default-rtdb.firebaseio.com",
  projectId: "abk-chat-online",
  storageBucket: "abk-chat-online.firebasestorage.app",
  messagingSenderId: "526281830047",
  appId: "1:526281830047:web:c7a2e68d10b40e4a29bcaa",
  measurementId: "G-VGQ10KVNL0"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);
