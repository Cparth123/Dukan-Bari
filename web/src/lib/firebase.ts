/**
 * Dukan Bari - Firebase Client SDK Configuration
 */

export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyAGtQOO79Xi_ZsW3zjSQCtcfNtY_rao9y4",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "dukan-bari.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "dukan-bari",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "dukan-bari.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "740104440982",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:740104440982:web:a3b6d4649d8d324da306b7"
};

export default firebaseConfig;

