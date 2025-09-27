import { initializeApp } from 'firebase/app';
import { getAuth, RecaptchaVerifier, signInWithPhoneNumber, onAuthStateChanged, setPersistence, browserLocalPersistence } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyBdlPeAHuntaIqlPcRK7KRJ6gaMcCQw0Qs",
  authDomain: "central-perk-8734e.firebaseapp.com",
  projectId: "central-perk-8734e",
  storageBucket: "central-perk-8734e.firebasestorage.app",
  messagingSenderId: "91304949986",
  appId: "1:91304949986:web:582f7396edf8cb8e9706bb",
  measurementId: "G-CX990H4VJF"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Set persistence to local storage
setPersistence(auth, browserLocalPersistence);

// Check for existing authenticated user
export const checkExistingAuth = () => {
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
    email: localStorage.getItem('userEmail'),
    authData: localStorage.getItem('authData')
  };
  
  return userData.name && userData.phone && userData.email ? userData : null;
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
export const setupRecaptcha = (containerId: string, size: 'invisible' | 'normal' = 'invisible') => {
  try {
    // Check if DOM element exists
    const container = document.getElementById(containerId);
    if (!container) {
      throw new Error(`Container with id '${containerId}' not found`);
    }

    // Clear any existing reCAPTCHA instances
    const existingRecaptcha = container.querySelector('.grecaptcha-badge');
    if (existingRecaptcha) {
      existingRecaptcha.remove();
    }

    // Clear container content
    container.innerHTML = '';

    const config: any = {
      size: size,
      callback: () => {
        console.log('reCAPTCHA solved');
      },
      'expired-callback': () => {
        console.log('reCAPTCHA expired');
      }
    };

    // Add theme for visible reCAPTCHA
    if (size === 'normal') {
      config.theme = 'light';
    }

    return new RecaptchaVerifier(auth, containerId, config);
  } catch (error) {
    console.error('Failed to setup reCAPTCHA:', error);
    throw error;
  }
};

export const sendOTP = async (phoneNumber: string, recaptchaVerifier: RecaptchaVerifier) => {
  try {
    const confirmationResult = await signInWithPhoneNumber(auth, phoneNumber, recaptchaVerifier);
    console.log("OTP sent successfully");
    return confirmationResult;
  } catch (error: any) {
    console.error('Error sending OTP:', error);

    // Handle reCAPTCHA Enterprise warnings - these are expected when not using Enterprise
    if (error?.message?.includes('Failed to initialize reCAPTCHA Enterprise config') &&
        error?.message?.includes('Triggering the reCAPTCHA v2 verification')) {
      console.log('Using reCAPTCHA v2 (Enterprise not configured)');
      // This is expected behavior, try again as the system falls back to v2
      try {
        const retryResult = await signInWithPhoneNumber(auth, phoneNumber, recaptchaVerifier);
        console.log("OTP sent successfully with reCAPTCHA v2");
        return retryResult;
      } catch (retryError: any) {
        console.error('Retry failed:', retryError);
        throw retryError;
      }
    }

    throw error;
  }
};

// Utility function to save authentication state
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