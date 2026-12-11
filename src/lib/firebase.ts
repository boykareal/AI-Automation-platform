// Import the functions you need from the SDKs you need
import { initializeApp,getApps,getApp } from "firebase/app";
import { getAnalytics,isSupported,type Analytics } from "firebase/analytics";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_API_KEY,
  authDomain: "aiautomation-d841c.firebaseapp.com",
  projectId: "aiautomation-d841c",
  storageBucket: "aiautomation-d841c.firebasestorage.app",
  messagingSenderId: "799238161203",
  appId: "1:799238161203:web:725c908a61906d05d57446",
  measurementId: "G-C879C6HLK9",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app)
export const googleProvider = new GoogleAuthProvider()

export const analyticsPromise: Promise<Analytics | null> = isSupported()
  .then((supported) => (supported ? getAnalytics(app) : null))
  .catch(() => null);
