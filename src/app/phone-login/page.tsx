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
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [recaptchaVerifier, setRecaptchaVerifier] = useState<RecaptchaVerifier | null>(null);
  const [recaptchaLoading, setRecaptchaLoading] = useState(true);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isRedirecting, setIsRedirecting] = useState(false);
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

    let isMounted = true;
    let retryAttempt = 0;
    const maxRetries = 3;

    const initRecaptcha = async () => {
      try {
        setRecaptchaLoading(true);
        setError(''); // Clear any previous errors
        
        // Wait longer on mobile devices to ensure DOM is fully ready
        const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
        const delay = isMobile ? 800 : 500;
        await new Promise(resolve => setTimeout(resolve, delay));
        
        if (!isMounted) return;
        
        // Setup invisible reCAPTCHA v2 with longer timeout for mobile
        const timeout = isMobile ? 30000 : 20000;
        const verifier = await setupRecaptcha('recaptcha-container', timeout);
        
        if (!isMounted) {
          verifier.clear();
          return;
        }
        
        setRecaptchaVerifier(verifier);
        console.log('reCAPTCHA initialized successfully');
        
      } catch (error: any) {
        console.error('Failed to initialize reCAPTCHA (attempt ' + (retryAttempt + 1) + '):', error);
        
        if (!isMounted) return;
        
        // Retry logic for mobile devices
        retryAttempt++;
        if (retryAttempt < maxRetries) {
          console.log('Retrying reCAPTCHA initialization...');
          await new Promise(resolve => setTimeout(resolve, 1000));
          if (isMounted) {
            initRecaptcha();
          }
          return;
        }
        
        // Show error after all retries failed
        if (error.message?.includes('timed out')) {
          setError('Security verification is taking longer than expected. Please check your internet connection and refresh the page.');
        } else if (error.message?.includes('not found')) {
          setError('Page not fully loaded. Please refresh and try again.');
        } else {
          setError('Failed to initialize security verification. Please refresh the page and try again.');
        }
      } finally {
        if (isMounted) {
          setRecaptchaLoading(false);
        }
      }
    };

    initRecaptcha();

    return () => {
      isMounted = false;
      if (recaptchaVerifier) {
        try {
          recaptchaVerifier.clear();
          console.log('reCAPTCHA cleared');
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

          // Show redirecting state
          setIsRedirecting(true);
          
          // Small delay to show the success state before redirect
          await new Promise(resolve => setTimeout(resolve, 800));
          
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

      // Keep loading state while redirecting
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Redirect to menu
      router.push('/menu');
    } catch (error) {
      console.error('Registration error:', error);
      setError('An error occurred during registration. Please try again.');
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent, action: () => void) => {
    if (e.key === 'Enter') {
      action();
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
                <div className="flex items-center justify-center mb-2">
                  <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                  {error}
                </div>
                {error.includes('refresh') && (
                  <button
                    onClick={() => window.location.reload()}
                    className="mt-2 text-[#7e0bb1] font-semibold hover:underline"
                  >
                    Refresh Page
                  </button>
                )}
              </div>
            )}

            <Button
              onClick={handleSendOTP}
              disabled={loading || retryCountdown > 0 || phoneNumber.length !== 10 || recaptchaLoading}
              className="w-full bg-[#7e0bb1] hover:bg-[#6a0996] text-white rounded-xl py-6 text-lg font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
            >
              {recaptchaLoading ? (
                <div className="flex items-center text-sm justify-center">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  Getting ready...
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

            {/* reCAPTCHA container - invisible v2 */}
            <div id="recaptcha-container" className="flex justify-center"></div>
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
                    ${digit ? 'border-[#7e0bb1] bg-purple-50 text-[#7e0bb1]' : 'border-gray-300 bg-white text-gray-700'}
                    ${error && !digit ? 'border-red-400 bg-red-50' : ''}
                    hover:border-[#9c4dc4]
                  `}
                />
              ))}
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

            {/* Verify OTP Button */}
            <div className="px-2">
              <Button
                onClick={handleVerifyOTP}
                disabled={loading || isRedirecting || otp.some(digit => digit === '')}
                className="w-full bg-[#7e0bb1] hover:bg-[#6a0996] text-white rounded-xl py-6 text-lg font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
              >
                {isRedirecting ? (
                  <div className="flex items-center justify-center">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                    <span className="animate-pulse">Logging you in...</span>
                  </div>
                ) : loading ? (
                  <div className="flex items-center justify-center">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                    Verifying OTP...
                  </div>
                ) : (
                  'Verify OTP'
                )}
              </Button>
            </div>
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
                className="w-full bg-white border-2 border-gray-200 rounded-xl py-6  px-5 text-base focus-visible:ring-2 focus-visible:ring-[#7e0bb1] focus-visible:border-[#7e0bb1] shadow-sm"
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
                  <div className="w-6 h-6 border-3 border-white border-t-transparent rounded-full animate-spin mr-3"></div>
                  <span className="animate-pulse">Completing Registration...</span>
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
            <button 
              onClick={() => router.push('/terms')}
              className="text-[#7e0bb1] font-semibold hover:underline"
            >
              Terms and Conditions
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