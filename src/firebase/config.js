import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';

// Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyDAjXJ3yXz0umhQcgRb3F8YdRDpKAN3Ey8",
    authDomain: "clara-b9264.firebaseapp.com",
    projectId: "clara-b9264",
    storageBucket: "clara-b9264.firebasestorage.app",
    messagingSenderId: "129581089311",
    appId: "1:129581089311:web:35a11016a92820324d4b2a",
    measurementId: "G-8VRNM6M6GM"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize services
export const auth = getAuth(app);
export const db = getFirestore(app);

// Uncomment for local development with Firebase emulators
// if (location.hostname === 'localhost') {
//   connectAuthEmulator(auth, 'http://localhost:9099');
//   connectFirestoreEmulator(db, 'localhost', 8080);
// }

export default app;
