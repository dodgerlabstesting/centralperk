import { initializeApp } from 'firebase/app';
import { getAuth, RecaptchaVerifier, signInWithPhoneNumber, onAuthStateChanged, setPersistence, browserLocalPersistence } from 'firebase/auth';

// Firebase configuration from environment variables
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

// Initialize Firebase app
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// Set persistence
setPersistence(auth, browserLocalPersistence).catch((error) => {
  console.error('Error setting persistence:', error);
});

export const getAuthInstance = () => {
  return auth;
};

// Check for existing authenticated user
export const checkExistingAuth = () => {
  const auth = getAuthInstance();
  return new Promise((resolve) => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      unsubscribe();
      resolve(user);
    });
  });
};

// Check if user data exists in localStorage
export const getExistingUserData = () => {
  if (typeof window === 'undefined') return null;
  
  const userData = {
    name: localStorage.getItem('userName'),
    phone: localStorage.getItem('userPhno'),
    authData: localStorage.getItem('authData')
  };
  
  // Only require name and phone for phone-based authentication
  return userData.name && userData.phone ? userData : null;
};

// Check if user has valid auth cookie
export const checkAuthCookie = () => {
  if (typeof document === 'undefined') return null;
  
  const cookieMatch = document.cookie.match(/auth=([^;]+)/);
  if (!cookieMatch) return null;
  
  try {
    const authData = JSON.parse(decodeURIComponent(cookieMatch[1]));
    // Check if cookie is not expired (less than 24 hours old)
    const isValid = authData.timestamp && (Date.now() - authData.timestamp) < 86400000;
    return isValid ? authData : null;
  } catch {
    return null;
  }
};

// Phone authentication utilities
export const setupRecaptcha = (containerId: string, timeoutMs: number = 10000) => {
  const auth = getAuthInstance();
  
  return new Promise<RecaptchaVerifier>((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      reject(new Error('reCAPTCHA initialization timed out'));
    }, timeoutMs);

    try {
      // Check if DOM element exists
      const container = document.getElementById(containerId);
      if (!container) {
        clearTimeout(timeoutId);
        throw new Error(`Container with id '${containerId}' not found`);
      }

      // Clear any existing reCAPTCHA instances
      const existingRecaptcha = container.querySelector('.grecaptcha-badge');
      if (existingRecaptcha) {
        existingRecaptcha.remove();
      }

      // Clear container content
      container.innerHTML = '';

      // Configure for invisible reCAPTCHA v2 only
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const config: any = {
        size: 'invisible',
        callback: () => {
          clearTimeout(timeoutId);
        },
        'expired-callback': () => {
          console.log('reCAPTCHA expired');
        },
        'error-callback': () => {
          clearTimeout(timeoutId);
          reject(new Error('reCAPTCHA error'));
        }
      };

      const verifier = new RecaptchaVerifier(auth, containerId, config);
      clearTimeout(timeoutId);
      resolve(verifier);
    } catch (error) {
      clearTimeout(timeoutId);
      reject(error);
    }
  });
};

export const sendOTP = async (phoneNumber: string, recaptchaVerifier: RecaptchaVerifier) => {
  const auth = getAuthInstance();
  try {
    const confirmationResult = await signInWithPhoneNumber(auth, phoneNumber, recaptchaVerifier);
    return confirmationResult;
  } catch (error) {
    throw error;
  }
};

// Utility function to save authentication state
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const saveAuthState = (user: any, role: string = 'customer') => {
  const authData = {
    username: user.displayName || user.phoneNumber || user.email,
    role: role,
    uid: user.uid,
    phoneNumber: user.phoneNumber,
    email: user.email,
    timestamp: Date.now()
  };

  // Save to cookie for server-side validation
  document.cookie = `auth=${encodeURIComponent(JSON.stringify(authData))}; path=/; max-age=86400; secure; samesite=strict`;

  // Also save to localStorage as backup
  localStorage.setItem('authData', JSON.stringify(authData));
};

export default app;