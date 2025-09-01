import admin from 'firebase-admin';

// Only initialize once
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.applicationDefault(), // Use GOOGLE_APPLICATION_CREDENTIALS env var or provide service account JSON
  });
}

export default admin;
