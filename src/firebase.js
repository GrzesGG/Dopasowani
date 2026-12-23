import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";
import { getAuth, setPersistence, browserLocalPersistence } from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyD4fMiSWkZr2delJUe9KfOnD3tz0ltsVSc",
  authDomain: "dopasowani-41ef3.firebaseapp.com",
  databaseURL: "https://dopasowani-41ef3-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "dopasowani-41ef3",
  storageBucket: "dopasowani-41ef3.firebasestorage.app",
  messagingSenderId: "512436375876",
  appId: "1:512436375876:web:14467a55345954f1380711"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
export const auth = getAuth(app);

// Zapamiętuj sesję po odświeżeniu i zamknięciu przeglądarki
setPersistence(auth, browserLocalPersistence).catch(() => {});

// Adres e-mail Admina (z uprawnieniami Premium)
export const ADMIN_EMAIL = "gradtke@int.pl";