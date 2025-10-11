'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

function LoginContent() {
  const [usernameOrEmail, setUsernameOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  // Check auth status on mount
  useEffect(() => {
    const checkAuth = async () => {
      const res = await fetch('/api/check-auth');
      const data = await res.json();
      
      if (data.success) {
        // If already logged in, redirect to the intended page or default
        const redirectTo = searchParams.get('from') || '/dashboard';
        router.replace(redirectTo);
      }
    };
    
    checkAuth();
  }, [router, searchParams]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        body: JSON.stringify({ usernameOrEmail, password }),
        headers: { 'Content-Type': 'application/json' },
      });
      
      const data = await res.json();
      if (data.success) {
        // Keep loading state while redirecting
        const redirectTo = searchParams.get('from') || '/dashboard';
        router.push(redirectTo);
        // Don't set loading to false - let the redirect happen
      } else {
        setError(data.message || 'Login failed');
        setIsLoading(false);
      }
    } catch (_err) {
      setError('An error occurred. Please try again.');
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen relative">
      {/* Loading Overlay */}
      {isLoading && (
        <div className="fixed inset-0 bg-white/90 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="text-center">
            <div className="relative w-24 h-24 mx-auto mb-6">
              {/* Outer spinning ring */}
              <div className="absolute inset-0 border-4 border-gray-200 rounded-full"></div>
              <div className="absolute inset-0 border-4 border-[#7e0bb1] rounded-full border-t-transparent animate-spin"></div>
              {/* Inner pulsing circle */}
              <div className="absolute inset-0 m-auto w-16 h-16 bg-purple-50 rounded-full animate-pulse"></div>
              {/* Icon */}
              <svg 
                className="absolute inset-0 m-auto w-10 h-10 text-[#7e0bb1]" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Signing You In</h3>
            <p className="text-gray-600 text-sm">Please wait while we verify your credentials...</p>
            <div className="flex items-center justify-center space-x-1.5 mt-4">
              <div className="w-2 h-2 bg-[#7e0bb1] rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
              <div className="w-2 h-2 bg-[#7e0bb1] rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
              <div className="w-2 h-2 bg-[#7e0bb1] rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
            </div>
          </div>
        </div>
      )}

      {/* Header Illustration */}
      <div className="relative pb-6">
        <div className="flex justify-center items-center">
          <div className="relative w-full max-w-md">
            <img
              src="/Login/loginpage.jpg"
              alt="Staff login illustration"
              className="w-full object-contain"
            />
          </div>
        </div>

        {/* Title */}
        <div className="text-center mt-8 px-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            Staff <span className="text-[#7e0bb1]">Portal</span>
          </h1>
          <p className="text-gray-600 text-base mt-2">Sign in to access your dashboard</p>
        </div>
      </div>

      {/* Login Form */}
      <div className="px-6 mt-6">
        <form onSubmit={handleLogin} className="space-y-5 max-w-md mx-auto">
          <div className="relative">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Username or Email
            </label>
            <input
              type="text"
              placeholder="Enter your username or email"
              value={usernameOrEmail}
              required
              disabled={isLoading}
              onChange={e => setUsernameOrEmail(e.target.value)}
              className="w-full bg-white border-2 border-gray-200 rounded-2xl py-4 px-5 text-base text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#7e0bb1] focus:border-[#7e0bb1] transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>

          <div className="relative">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Password
            </label>
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              required
              disabled={isLoading}
              onChange={e => setPassword(e.target.value)}
              className="w-full bg-white border-2 border-gray-200 rounded-2xl py-4 px-5 text-base text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#7e0bb1] focus:border-[#7e0bb1] transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>

          {error && (
            <div className="text-red-600 text-sm text-center bg-red-50 p-3 rounded-xl border border-red-200">
              <div className="flex items-center justify-center">
                <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                <span className="font-medium">{error}</span>
              </div>
            </div>
          )}

          <button 
            type="submit"
            disabled={isLoading}
            className="w-full bg-[#7e0bb1] hover:bg-[#6a0996] disabled:bg-gray-400 disabled:cursor-not-allowed text-white rounded-2xl py-4 text-lg font-semibold transition-all duration-200 shadow-md relative overflow-hidden"
          >
            {isLoading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Signing In...</span>
              </span>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        {/* Footer Text */}
        <div className="text-center mt-10 px-4 max-w-md mx-auto">
          <p className="text-sm text-gray-600">
            Need help? Contact your administrator
          </p>
        </div>
      </div>

      {/* Bottom spacing for mobile */}
      <div className="h-24"></div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#7e0bb1] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-700">Loading...</p>
        </div>
      </div>
    }>
      <LoginContent />
    </Suspense>
  );
}
