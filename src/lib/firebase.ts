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
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID
};

let app: any = null;
let authInstance: any = null;

export const getAuthInstance = async () => {
  if (authInstance) return authInstance;
  app = initializeApp(firebaseConfig);
  authInstance = getAuth(app);
  await setPersistence(authInstance, browserLocalPersistence);
  return authInstance;
};

// Check for existing authenticated user
export const checkExistingAuth = async () => {
  const auth = await getAuthInstance();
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
export const setupRecaptcha = async (containerId: string, timeoutMs: number = 30000) => {
  const auth = await getAuthInstance();
  
  return new Promise<RecaptchaVerifier>((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      reject(new Error('reCAPTCHA initialization timed out'));
    }, timeoutMs);

    try {
      // Wait for DOM to be fully ready
      const waitForElement = () => {
        const container = document.getElementById(containerId);
        if (!container) {
          // Retry after a short delay
          setTimeout(waitForElement, 100);
          return;
        }

        try {
          // Clear any existing reCAPTCHA instances globally
          const existingBadges = document.querySelectorAll('.grecaptcha-badge');
          existingBadges.forEach(badge => {
            const parent = badge.parentElement;
            if (parent && parent !== container) {
              parent.remove();
            } else {
              badge.remove();
            }
          });

          // Clear container content
          container.innerHTML = '';

          // Configure for invisible reCAPTCHA v2 only
          const config: any = {
            size: 'invisible',
            callback: (response: string) => {
              console.log('reCAPTCHA v2 verified successfully');
              clearTimeout(timeoutId);
            },
            'expired-callback': () => {
              console.log('reCAPTCHA expired, needs refresh');
            },
            'error-callback': (error: any) => {
              console.error('reCAPTCHA error callback:', error);
              clearTimeout(timeoutId);
              reject(new Error('reCAPTCHA verification error'));
            }
          };

          const verifier = new RecaptchaVerifier(auth, containerId, config);
          
          // Render the reCAPTCHA to ensure it's initialized
          verifier.render().then((widgetId) => {
            console.log('reCAPTCHA widget rendered with ID:', widgetId);
            clearTimeout(timeoutId);
            resolve(verifier);
          }).catch((renderError) => {
            console.error('reCAPTCHA render error:', renderError);
            clearTimeout(timeoutId);
            reject(new Error('Failed to render reCAPTCHA: ' + renderError.message));
          });
        } catch (error) {
          clearTimeout(timeoutId);
          console.error('Failed to setup reCAPTCHA:', error);
          reject(error);
        }
      };

      // Start waiting for element
      waitForElement();
    } catch (error) {
      clearTimeout(timeoutId);
      console.error('Failed to setup reCAPTCHA:', error);
      reject(error);
    }
  });
};

export const sendOTP = async (phoneNumber: string, recaptchaVerifier: RecaptchaVerifier) => {
  const auth = await getAuthInstance();
  try {
    const confirmationResult = await signInWithPhoneNumber(auth, phoneNumber, recaptchaVerifier);
    console.log("OTP sent successfully with reCAPTCHA v2");
    return confirmationResult;
  } catch (error: any) {
    console.error('Error sending OTP:', error);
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