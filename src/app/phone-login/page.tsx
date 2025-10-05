'use client';

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RecaptchaVerifier, ConfirmationResult, onAuthStateChanged } from 'firebase/auth';
import { setupRecaptcha, sendOTP, saveAuthState, getExistingUserData, checkAuthCookie } from '@/lib/firebase';
import { useRouter } from 'next/navigation';

export default function PhoneLoginPage() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [name, setName] = useState('');
  const [step, setStep] = useState<'phone' | 'otp' | 'details'>('phone');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [retryCountdown, setRetryCountdown] = useState(0);
  const [resendCountdown, setResendCountdown] = useState(0);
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
        if (existingUserData && existingUserData.name && existingUserData.phone) {
          console.log('Found existing user data, redirecting to menu');
          
          // Restore auth state
          const userData = {
            phoneNumber: `+91${existingUserData.phone}`,
            uid: `phone_${existingUserData.phone}`,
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
          const verifier = await setupRecaptcha('recaptcha-container', 'invisible');
          setRecaptchaVerifier(verifier);
          setError(''); // Clear any previous errors
        } catch (invisibleError) {
          console.log('Invisible reCAPTCHA failed, trying visible:', invisibleError);
          
          // Fallback to visible reCAPTCHA
          const verifier = await setupRecaptcha('recaptcha-container', 'normal');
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

  // Countdown timer for resend OTP
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (resendCountdown > 0) {
      interval = setInterval(() => {
        setResendCountdown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [resendCountdown]);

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
      setResendCountdown(30); // Start 30 second countdown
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
          setResendCountdown(30); // Start 30 second countdown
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

      // Check if user exists in database
      const phoneWithoutCountryCode = phoneNumber.replace(/^\+91/, '');
      
      try {
        const checkUserResponse = await fetch('/api/check-customer', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: phoneWithoutCountryCode })
        });

        const checkUserResult = await checkUserResponse.json();

        if (checkUserResult.success && checkUserResult.exists) {
          // User exists, log them in directly
          const userName = checkUserResult.name;
          console.log('Existing user detected:', userName);
          
          // Save to localStorage
          localStorage.setItem('userName', userName);
          localStorage.setItem('userPhno', phoneWithoutCountryCode);

          // Save auth state
          const userData = {
            phoneNumber: `+91${phoneWithoutCountryCode}`,
            uid: user.uid,
            displayName: userName
          };
          
          saveAuthState(userData, 'customer');

          // Redirect to menu
          router.push('/menu');
        } else {
          // New user, ask for name
          console.log('New user, requesting details');
          setStep('details');
        }
      } catch (apiError) {
        console.error('Error checking user:', apiError);
        // If API fails, proceed to registration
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

  const handleCompleteRegistration = async () => {
    if (!name.trim() || name.trim().length < 2) {
      setError('Please enter a valid name (at least 2 characters)');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Register customer in database
      const response = await fetch('/api/register-customer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          phone: phoneNumber
        })
      });

      const result = await response.json();

      if (!result.success) {
        setError(result.message || 'Registration failed. Please try again.');
        setLoading(false);
        return;
      }

      // Save user info to localStorage
      localStorage.setItem('userName', name.trim());
      localStorage.setItem('userPhno', phoneNumber);

      // Save auth state with customer role
      const userData = {
        phoneNumber: `+91${phoneNumber}`,
        uid: `phone_${phoneNumber}`,
        displayName: name.trim()
      };
      
      saveAuthState(userData, 'customer');

      // Redirect to menu
      router.push('/menu');
    } catch (error) {
      console.error('Registration error:', error);
      setError('An error occurred during registration. Please try again.');
    } finally {
      setLoading(false);
    }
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
      setResendCountdown(30); // Restart 30 second countdown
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
          setResendCountdown(30); // Restart 30 second countdown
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
    <div className="min-h-screen ">
      {/* Show loading state while checking existing auth */}
      {isCheckingAuth ? (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-[#7e0bb1] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-700">Checking your login status...</p>
          </div>
        </div>
      ) : (
        <>
          {/* Header Illustration */}
          <div className="relative  pb-6">
            {/* Back Button for OTP step */}
            {step === 'otp' && (
              <button
                onClick={() => {
                  setStep('phone');
                  setOtp(['', '', '', '', '', '']);
                  setError('');
                  setConfirmationResult(null);
                }}
                className="absolute top-8 left-6 z-10 w-12 h-12 bg-[#7e0bb1] rounded-full flex items-center justify-center text-white hover:bg-[#6a0996] transition-colors shadow-lg"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
            )}

            <div className="flex justify-center items-center ">
              <div className="relative w-full max-w-md">
                <img
                  src="/Login/loginpage.jpg"
                  alt="Food delivery illustration"
                  className="w-full object-contain"
                />
              </div>
            </div>

            {/* Title */}
            {step === 'phone' && (
              <div className="text-center mt-8 px-6">
                <h1 className="text-xl sm:text-3xl font-bold text-gray-900">
                  Food Delivered in <span className="text-[#7e0bb1]">20 mins</span>
                </h1>
              </div>
            )}
          </div>

      {/* Login Form */}
      <div className="px-6 mt-6">
        {step === 'phone' ? (
          <div className="space-y-5 max-w-md mx-auto">
            <div className="relative">
              <div className="flex items-center bg-white rounded-2xl px-5 py-4 shadow-sm border border-gray-200">
                <span className="text-gray-700 font-semibold text-base mr-2">+91</span>
                <Input
                  type="tel"
                  placeholder="Enter Phone Number"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  onKeyPress={(e) => handleKeyPress(e, handleSendOTP)}
                  className="border-0 bg-transparent text-gray-800 placeholder-gray-400 text-base font-normal focus-visible:ring-0 focus-visible:ring-offset-0 p-0 h-auto"
                />
              </div>
            </div>

            {error && (
              <div className="text-red-600 text-sm text-center bg-red-50 p-3 rounded-xl border border-red-200">
                {error}
              </div>
            )}

            <Button
              onClick={handleSendOTP}
              disabled={loading || retryCountdown > 0 || phoneNumber.length !== 10 || recaptchaLoading}
              className="w-full bg-[#7e0bb1] hover:bg-[#6a0996] text-white rounded-2xl py-6 text-lg font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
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
          <div className="space-y-8 max-w-md mx-auto">
            <div className="text-left px-2">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">OTP Verification</h2>
              <p className="text-sm text-gray-600">
                OTP has been sent to <span className="font-semibold text-gray-900">+91 {phoneNumber}</span>
              </p>
            </div>

            {/* OTP Input Boxes */}
            <div className="flex justify-between gap-2 px-2">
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
                    w-[46px] h-[58px] sm:w-[52px] sm:h-[64px]
                    text-2xl font-bold text-center 
                    border-2 rounded-xl
                    transition-all duration-200
                    focus:outline-none focus:ring-2 focus:ring-[#7e0bb1] focus:border-[#7e0bb1]
                    ${digit ? 'border-gray-900 bg-white text-gray-900' : 'border-gray-300 bg-gray-100 text-gray-700'}
                    ${error && !digit ? 'border-red-300 bg-red-50' : ''}
                    hover:border-gray-400
                  `}
                />
              ))}
            </div>

            {/* Resend OTP Timer */}
            <div className="text-left px-2">
              {resendCountdown > 0 ? (
                <p className="text-sm text-gray-600">
                  Resend OTP in <span className="font-semibold text-gray-900">{resendCountdown}s</span>
                </p>
              ) : (
                <button
                  onClick={handleResendOTP}
                  disabled={loading}
                  className="text-sm text-[#7e0bb1] font-semibold hover:text-[#6a0996] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Resending...' : 'Resend OTP'}
                </button>
              )}
            </div>

            {error && (
              <div className="text-red-600 text-sm text-center bg-red-50 p-3 rounded-xl border border-red-200 mx-2">
                <div className="flex items-center justify-center">
                  <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  {error}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6 max-w-md mx-auto">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Complete Your Profile</h2>
              <p className="text-base text-gray-600">
                Please provide your details to continue
              </p>
            </div>

            <div className="space-y-4">
              <Input
                type="text"
                placeholder="Your Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyPress={(e) => handleKeyPress(e, handleCompleteRegistration)}
                className="w-full bg-white border-2 border-gray-200 rounded-2xl py-4 px-5 text-base focus-visible:ring-2 focus-visible:ring-[#7e0bb1] focus-visible:border-[#7e0bb1] shadow-sm"
              />
            </div>

            {error && (
              <div className="text-red-600 text-sm text-center bg-red-50 p-3 rounded-xl border border-red-200">
                {error}
              </div>
            )}

            <Button
              onClick={handleCompleteRegistration}
              disabled={loading || !name.trim()}
              className="w-full bg-[#7e0bb1] hover:bg-[#6a0996] text-white rounded-2xl py-6 text-lg font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
            >
              {loading ? (
                <div className="flex items-center justify-center">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  Completing...
                </div>
              ) : (
                'Complete Registration'
              )}
            </Button>
          </div>
        )}

        {/* Terms and Privacy */}
        <div className="text-center mt-10 px-4 max-w-md mx-auto">
          <p className="text-sm text-gray-600 leading-relaxed">
            By continuing, you agree to our{' '}
            <button className="text-[#7e0bb1] font-semibold hover:underline">
              Terms of Use
            </button>{' '}
            &{' '}
            <button className="text-[#7e0bb1] font-semibold hover:underline">
              Privacy Policy
            </button>
          </p>
        </div>
      </div>

      {/* Bottom spacing for mobile */}
      <div className="h-24"></div>
      </>
      )}
    </div>
  );
}