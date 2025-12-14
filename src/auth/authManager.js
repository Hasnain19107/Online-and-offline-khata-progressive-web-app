import {
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    GoogleAuthProvider,
    signInWithPopup
} from 'firebase/auth';
import { auth } from '../firebase/config.js';
import { setCurrentUserId } from '../db/schema.js';

// Google Auth Provider
const googleProvider = new GoogleAuthProvider();

// Sign up with email and password
export const signUp = async (email, password) => {
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        setCurrentUserId(userCredential.user.uid);
        return { success: true, user: userCredential.user };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// Sign in with email and password
export const signIn = async (email, password) => {
    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        setCurrentUserId(userCredential.user.uid);
        return { success: true, user: userCredential.user };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// Sign in with Google
export const signInWithGoogle = async () => {
    try {
        const result = await signInWithPopup(auth, googleProvider);
        setCurrentUserId(result.user.uid);
        return { success: true, user: result.user };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// Sign out
export const logout = async () => {
    try {
        await signOut(auth);
        setCurrentUserId(null);
        return { success: true };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

// Get current user
export const getCurrentUser = () => {
    return auth.currentUser;
};

// Auth state observer
export const observeAuthState = (callback) => {
    return onAuthStateChanged(auth, (user) => {
        if (user) {
            setCurrentUserId(user.uid);
        } else {
            setCurrentUserId(null);
        }
        callback(user);
    });
};

// Check if user is authenticated
export const isAuthenticated = () => {
    return auth.currentUser !== null;
};
