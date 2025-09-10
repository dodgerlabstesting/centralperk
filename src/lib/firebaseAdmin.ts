import admin from 'firebase-admin';

// Only initialize Firebase if not in build mode and credentials are available
function initializeFirebase() {
  if (!admin.apps.length && typeof window === 'undefined') {
    // Skip initialization during build process
    if (process.env.NODE_ENV === 'development' && !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      return null;
    }
    
    try {
      if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
        admin.initializeApp({
          credential: admin.credential.applicationDefault(),
        });
      } else {
        // Minimal initialization for production without credentials
        admin.initializeApp({
          projectId: process.env.FIREBASE_PROJECT_ID || 'central-perk-dev',
        });
      }
    } catch (error) {
      console.warn('Firebase initialization failed:', error);
      return null;
    }
  }
  return admin;
}

// Initialize Firebase
const firebaseAdmin = initializeFirebase();

export default firebaseAdmin;
