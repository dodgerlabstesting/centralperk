'use client';

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RecaptchaVerifier, ConfirmationResult, onAuthStateChanged } from 'firebase/auth';
import { auth, setupRecaptcha, sendOTP, saveAuthState, getExistingUserData, checkAuthCookie } from '@/lib/firebase';
import { useRouter } from 'next/navigation';

export default function PhoneLoginPage() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [step, setStep] = useState<'phone' | 'otp' | 'details'>('phone');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [retryCountdown, setRetryCountdown] = useState(0);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [recaptchaVerifier, setRecaptchaVerifier] = useState<RecaptchaVerifier | null>(null);
  const [recaptchaLoading, setRecaptchaLoading] = useState(true);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const router = useRouter();

  // Refs for OTP input boxes
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Check for existing authentication on component mount
  useEffect(() => {
    const checkExistingUser = async () => {
      try {
        // Check for valid auth cookie first (fastest)
        const authCookie = checkAuthCookie();
        if (authCookie && authCookie.role === 'customer') {
          console.log('Found valid auth cookie, redirecting to menu');
          router.replace('/menu');
          return;
        }

        // Check for existing user data in localStorage
        const existingUserData = getExistingUserData();
        if (existingUserData && existingUserData.name && existingUserData.phone && existingUserData.email) {
          console.log('Found existing user data, redirecting to menu');
          
          // Restore auth state
          const userData = {
            phoneNumber: `+91${existingUserData.phone}`,
            uid: `phone_${existingUserData.phone}`,
            email: existingUserData.email,
            displayName: existingUserData.name
          };
          
          saveAuthState(userData, 'customer');
          router.replace('/menu');
          return;
        }

      } catch (error) {
        console.error('Error checking existing auth:', error);
      } finally {
        setIsCheckingAuth(false);
      }
    };

    checkExistingUser();
  }, [router]);

  // Initialize reCAPTCHA verifier - wait for component to fully mount and auth check to complete
  useEffect(() => {
    if (isCheckingAuth) return; // Don't initialize reCAPTCHA until auth check is done

    const initRecaptcha = async () => {
      try {
        setRecaptchaLoading(true);
        
        // Wait a bit to ensure DOM is fully rendered
        await new Promise(resolve => setTimeout(resolve, 200));
        
        // Try invisible reCAPTCHA first
        try {
          const verifier = setupRecaptcha('recaptcha-container', 'invisible');
          setRecaptchaVerifier(verifier);
          setError(''); // Clear any previous errors
        } catch (invisibleError) {
          console.log('Invisible reCAPTCHA failed, trying visible:', invisibleError);
          
          // Fallback to visible reCAPTCHA
          const verifier = setupRecaptcha('recaptcha-container', 'normal');
          setRecaptchaVerifier(verifier);
          setError(''); // Clear any previous errors
        }
        
      } catch (error) {
        console.error('Failed to initialize reCAPTCHA:', error);
        setError('Failed to initialize security verification. Please refresh the page.');
      } finally {
        setRecaptchaLoading(false);
      }
    };

    initRecaptcha();

    return () => {
      if (recaptchaVerifier) {
        try {
          recaptchaVerifier.clear();
        } catch (error) {
          console.log('Error clearing reCAPTCHA:', error);
        }
      }
    };
  }, [isCheckingAuth]); // Depend on isCheckingAuth to avoid race conditions

  // Countdown timer for retry after rate limiting
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (retryCountdown > 0) {
      interval = setInterval(() => {
        setRetryCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [retryCountdown]);

  const formatPhoneNumber = (phone: string) => {
    if (!phone.startsWith('+')) {
      return '+91' + phone.replace(/\D/g, '');
    }
    return phone;
  };

  // Handle OTP input change
  const handleOtpChange = (index: number, value: string) => {
    // Only allow numeric input
    const numericValue = value.replace(/\D/g, '');
    if (numericValue.length > 1) return;

    const newOtp = [...otp];
    newOtp[index] = numericValue;
    setOtp(newOtp);

    // Auto-focus next input
    if (numericValue && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  // Handle OTP input keydown
  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      // Focus previous input on backspace if current is empty
      otpRefs.current[index - 1]?.focus();
    } else if (e.key === 'Enter' && otp.every(digit => digit !== '')) {
      // Submit OTP if all fields are filled and Enter is pressed
      handleVerifyOTP();
    }
  };

  // Handle paste in OTP inputs
  const handleOtpPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '');
    if (pastedData.length === 6) {
      const newOtp = pastedData.split('').slice(0, 6);
      setOtp(newOtp);
      // Focus the last input
      otpRefs.current[5]?.focus();
    }
  };

  const handleSendOTP = async () => {
    if (retryCountdown > 0) {
      setError(`Please wait ${retryCountdown} seconds before trying again.`);
      return;
    }

    if (!recaptchaVerifier) {
      setError('Please wait for security verification to load.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const formattedPhone = formatPhoneNumber(phoneNumber);
      console.log('Sending OTP to:', formattedPhone);

      const confirmation = await sendOTP(formattedPhone, recaptchaVerifier);
      setConfirmationResult(confirmation);
      setStep('otp');
      // Focus first OTP input when step changes
      setTimeout(() => otpRefs.current[0]?.focus(), 100);
    } catch (err: any) {
      console.error('Error sending OTP:', err);

      // Handle reCAPTCHA Enterprise warning gracefully
      if (err.message?.includes('Failed to initialize reCAPTCHA Enterprise config') || 
          err.code === 'auth/argument-error') {
        console.log('reCAPTCHA issue detected, trying alternative approach');
        try {
          // Clear existing verifier
          if (recaptchaVerifier) {
            recaptchaVerifier.clear();
          }
          
          // Try to create a new verifier for retry
          await new Promise(resolve => setTimeout(resolve, 500));
          const retryVerifier = setupRecaptcha('recaptcha-container-retry', 'normal');
          const formattedPhone = formatPhoneNumber(phoneNumber);
          const confirmation = await sendOTP(formattedPhone, retryVerifier);
          setConfirmationResult(confirmation);
          setRecaptchaVerifier(retryVerifier); // Update the verifier reference
          setStep('otp');
          setTimeout(() => otpRefs.current[0]?.focus(), 100);
          return;
        } catch (retryErr: any) {
          console.error('Retry with alternative reCAPTCHA failed:', retryErr);
        }
      }

      // Handle specific Firebase errors
      if (err.code === 'auth/too-many-requests') {
        setError('Too many requests. Please wait 15 minutes and try again, or try a different phone number.');
        setRetryCountdown(900); // 15 minutes countdown
      } else if (err.code === 'auth/invalid-phone-number') {
        setError('Invalid phone number format. Please check and try again.');
      } else if (err.code === 'auth/quota-exceeded') {
        setError('SMS quota exceeded. Please try again later.');
      } else if (err.code === 'auth/captcha-check-failed') {
        setError('Security verification failed. Please try again.');
      } else if (err.code === 'auth/web-storage-unsupported') {
        setError('Your browser does not support web storage. Please enable cookies and try again.');
      } else {
        setError(err.message || 'Failed to send OTP. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (!confirmationResult) {
      setError('Please request OTP first.');
      return;
    }

    const otpString = otp.join('');
    if (otpString.length !== 6) {
      setError('Please enter complete OTP.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const result = await confirmationResult.confirm(otpString);
      const user = result.user;
      console.log('OTP verified successfully:', user);

      // Check if this is a returning user
      const existingUserData = getExistingUserData();
      const phoneWithoutCountryCode = phoneNumber.replace(/^\+91/, '');
      
      if (existingUserData && existingUserData.phone === phoneWithoutCountryCode) {
        // Returning user - skip details collection and go directly to menu
        console.log('Returning user detected, skipping details collection');
        
        const userData = {
          phoneNumber: `+91${phoneWithoutCountryCode}`,
          uid: user.uid,
          email: existingUserData.email,
          displayName: existingUserData.name
        };
        
        saveAuthState(userData, 'customer');
        router.push('/menu');
      } else {
        // New user - collect details
        setStep('details');
      }
    } catch (err: any) {
      console.error('Error verifying OTP:', err);

      if (err.code === 'auth/invalid-verification-code') {
        setError('Invalid OTP. Please check and try again.');
      } else if (err.code === 'auth/code-expired') {
        setError('OTP has expired. Please request a new one.');
        setStep('phone');
        setOtp(['', '', '', '', '', '']);
      } else {
        setError('Invalid OTP. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteRegistration = () => {
    if (
      !name.trim() ||
      !email.trim() ||
      !/^[\w-.]+@([\w-]+\.)+[\w-]{2,4}$/.test(email)
    ) {
      setError('Please enter a valid name and email address');
      return;
    }

    setError('');

    // Save user info to localStorage
    localStorage.setItem('userName', name.trim());
    localStorage.setItem('userPhno', phoneNumber);
    localStorage.setItem('userEmail', email.trim());

    // Save auth state with customer role
    const userData = {
      phoneNumber: `+91${phoneNumber}`,
      uid: `phone_${phoneNumber}`,
      email: email.trim(),
      displayName: name.trim()
    };
    
    saveAuthState(userData, 'customer');

    // Redirect to menu
    router.push('/menu');
  };

  const handleKeyPress = (e: React.KeyboardEvent, action: () => void) => {
    if (e.key === 'Enter') {
      action();
    }
  };

  const handleResendOTP = async () => {
    setLoading(true);
    setError('');
    setOtp(['', '', '', '', '', '']); // Clear OTP inputs

    try {
      // If we don't have a verifier or it's not working, try to create a new one
      let verifierToUse = recaptchaVerifier;
      
      if (!verifierToUse) {
        try {
          await new Promise(resolve => setTimeout(resolve, 500));
          verifierToUse = setupRecaptcha('recaptcha-container', 'invisible');
          setRecaptchaVerifier(verifierToUse);
        } catch (setupError) {
          console.error('Failed to setup invisible verifier, trying visible:', setupError);
          try {
            verifierToUse = setupRecaptcha('recaptcha-container', 'normal');
            setRecaptchaVerifier(verifierToUse);
          } catch (visibleSetupError) {
            console.error('Failed to setup visible verifier:', visibleSetupError);
            setError('Please refresh the page and try again.');
            return;
          }
        }
      }

      const formattedPhone = formatPhoneNumber(phoneNumber);
      const confirmation = await sendOTP(formattedPhone, verifierToUse);
      setConfirmationResult(confirmation);
      // Focus first OTP input after resend
      setTimeout(() => otpRefs.current[0]?.focus(), 100);
    } catch (err: any) {
      console.error('Error resending OTP:', err);
      
      // If error is related to reCAPTCHA, try with a different approach
      if (err.code === 'auth/argument-error' || err.message?.includes('reCAPTCHA')) {
        try {
          const newVerifier = setupRecaptcha('recaptcha-container-retry', 'normal');
          const formattedPhone = formatPhoneNumber(phoneNumber);
          const confirmation = await sendOTP(formattedPhone, newVerifier);
          setConfirmationResult(confirmation);
          setRecaptchaVerifier(newVerifier);
          setTimeout(() => otpRefs.current[0]?.focus(), 100);
        } catch (retryErr: any) {
          setError(retryErr.message || 'Failed to resend OTP. Please refresh and try again.');
        }
      } else {
        setError(err.message || 'Failed to resend OTP. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-100 via-purple-50 to-white">
      {/* Show loading state while checking existing auth */}
      {isCheckingAuth ? (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600">Checking your login status...</p>
          </div>
        </div>
      ) : (
        <>
          {/* Header Illustration */}
          <div className="relative">
            <div className="flex justify-center items-center">
              <div className="relative w-full h-full overflow-hidden">
                <img
                  src="/Login/loginpage.jpg"
                  alt="Food delivery illustration"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Title */}
            <div className="text-center mt-6">
              <h1 className="text-2xl font-bold text-gray-800 mb-1">
                Food Delivered in <span className="text-purple-600">20 mins</span>
              </h1>
            </div>
          </div>

      {/* Login Form */}
      <div className="px-6">
        {step === 'phone' ? (
          <div className="space-y-4">
            <div className="relative">
              <div className="flex items-center bg-gray-100 rounded-xl px-4 py-4">
                <span className="text-gray-500 font-medium text-base mr-3">+91</span>
                <Input
                  type="tel"
                  placeholder="Enter Phone Number"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  onKeyPress={(e) => handleKeyPress(e, handleSendOTP)}
                  className="border-0 bg-transparent text-gray-800 placeholder-gray-400 text-base font-medium focus-visible:ring-0 focus-visible:ring-offset-0 p-0"
                />
              </div>
            </div>

            {error && (
              <div className="text-red-500 text-sm text-center bg-red-50 p-2 rounded-lg">
                {error}
              </div>
            )}

            <Button
              onClick={handleSendOTP}
              disabled={loading || retryCountdown > 0 || phoneNumber.length !== 10 || recaptchaLoading}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white rounded-xl py-6 text-lg font-semibold transition-all duration-200 disabled:opacity-50"
            >
              {recaptchaLoading ? (
                <div className="flex items-center justify-center">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  Loading security check...
                </div>
              ) : loading ? (
                <div className="flex items-center justify-center">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  Sending OTP...
                </div>
              ) : retryCountdown > 0 ? (
                `Wait ${retryCountdown}s`
              ) : (
                'Continue'
              )}
            </Button>

            {/* reCAPTCHA container - will be visible when challenge is needed */}
            <div id="recaptcha-container" className="flex justify-center my-4"></div>
            <div id="recaptcha-container-retry" className="flex justify-center my-4"></div>
          </div>
        ) : step === 'otp' ? (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-xl font-semibold text-gray-800 mb-2">Enter OTP</h2>
              <p className="text-sm text-gray-500 mb-4">
                OTP sent to +91 {phoneNumber}
              </p>
              <p className="text-xs text-gray-400">
                Didn't receive? Check your messages or try resending
              </p>
            </div>

            {/* Improved OTP Input Boxes */}
            <div className="flex justify-center space-x-3 px-4">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => { otpRefs.current[index] = el; }}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(index, e)}
                  onPaste={index === 0 ? handleOtpPaste : undefined}
                  className={`
                    w-12 h-14 sm:w-14 sm:h-16 
                    text-2xl sm:text-3xl font-bold text-center 
                    border-2 rounded-xl
                    transition-all duration-200
                    focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500
                    ${digit ? 'border-purple-400 bg-purple-50 text-purple-700' : 'border-gray-300 bg-white text-gray-700'}
                    ${error && !digit ? 'border-red-300 bg-red-50' : ''}
                    hover:border-purple-300
                  `}
                />
              ))}
            </div>

            {/* OTP Input Helper Text */}
            <div className="text-center">
              <p className="text-xs text-gray-400">
                Enter the 6-digit code • Tap to paste if copied
              </p>
            </div>

            {error && (
              <div className="text-red-500 text-sm text-center bg-red-50 p-3 rounded-lg border border-red-200">
                <div className="flex items-center justify-center">
                  <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  {error}
                </div>
              </div>
            )}

            <Button
              onClick={handleVerifyOTP}
              disabled={loading || otp.some(digit => digit === '')}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white rounded-xl py-6 text-lg font-semibold transition-all duration-200 disabled:opacity-50"
            >
              {loading ? (
                <div className="flex items-center justify-center">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  Verifying...
                </div>
              ) : (
                'Verify OTP'
              )}
            </Button>

            <div className="flex flex-col space-y-3">
              {/* <Button
                variant="outline"
                onClick={handleResendOTP}
                disabled={loading}
                className="w-full border-purple-600 text-purple-600 hover:bg-purple-50 rounded-xl py-5 text-base font-medium"
              >
                {loading ? (
                  <div className="flex items-center justify-center">
                    <div className="w-4 h-4 border-2 border-purple-600 border-t-transparent rounded-full animate-spin mr-2"></div>
                    Resending...
                  </div>
                ) : (
                  <>
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    Resend OTP
                  </>
                )}
              </Button> */}

              <Button
                variant="ghost"
                onClick={() => {
                  setStep('phone');
                  setOtp(['', '', '', '', '', '']);
                  setError('');
                  setConfirmationResult(null);
                }}
                className="w-full text-purple-600 hover:text-purple-700 hover:bg-purple-50 rounded-xl py-5 text-base font-medium"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                Change Phone Number
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-xl font-semibold text-gray-800 mb-2">Complete Your Profile</h2>
              <p className="text-sm text-gray-500">
                Please provide your details to continue
              </p>
            </div>

            <div className="space-y-4">
              <Input
                type="text"
                placeholder="Your Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border-2 border-gray-200 rounded-xl py-6 px-4 text-base focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:border-purple-500"
              />
              <Input
                type="email"
                placeholder="Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border-2 border-gray-200 rounded-xl py-6 px-4 text-base focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:border-purple-500"
              />
            </div>

            {error && (
              <div className="text-red-500 text-sm text-center bg-red-50 p-2 rounded-lg">
                {error}
              </div>
            )}

            <Button
              onClick={handleCompleteRegistration}
              disabled={loading || !name.trim() || !email.trim()}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white rounded-xl py-6 text-lg font-semibold transition-all duration-200 disabled:opacity-50"
            >
              Complete Registration
            </Button>

            <Button
              variant="ghost"
              onClick={() => {
                setStep('phone');
                setOtp(['', '', '', '', '', '']);
                setName('');
                setEmail('');
                setError('');
                setConfirmationResult(null);
              }}
              className="w-full text-purple-600 hover:text-purple-700 hover:bg-purple-50 rounded-xl py-6 text-base font-medium"
            >
              Start Over
            </Button>
          </div>
        )}

        {/* Terms and Privacy */}
        <div className="text-center mt-8 px-4">
          <p className="text-sm text-gray-500">
            By continuing, you agree to our{' '}
            <button className="text-purple-600 font-medium hover:underline">
              Terms of Use
            </button>{' '}
            &{' '}
            <button className="text-purple-600 font-medium hover:underline">
              Privacy Policy
            </button>
          </p>
        </div>
      </div>

      {/* Bottom spacing for mobile */}
      <div className="h-20"></div>
      </>
      )}
    </div>
  );
}