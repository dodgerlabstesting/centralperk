'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

function LoginContent() {
  const [usernameOrEmail, setUsernameOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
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
    
    const res = await fetch('/api/login', {
      method: 'POST',
      body: JSON.stringify({ usernameOrEmail, password }),
      headers: { 'Content-Type': 'application/json' },
    });
    
    const data = await res.json();
    if (data.success) {
      // Redirect to intended page or dashboard
      const redirectTo = searchParams.get('from') || '/dashboard';
      router.push(redirectTo);
    } else {
      setError(data.message || 'Login failed');
    }
  }

  return (
    <div className="min-h-screen">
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
              onChange={e => setUsernameOrEmail(e.target.value)}
              className="w-full bg-white border-2 border-gray-200 rounded-2xl py-4 px-5 text-base text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#7e0bb1] focus:border-[#7e0bb1] transition-all shadow-sm"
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
              onChange={e => setPassword(e.target.value)}
              className="w-full bg-white border-2 border-gray-200 rounded-2xl py-4 px-5 text-base text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#7e0bb1] focus:border-[#7e0bb1] transition-all shadow-sm"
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
            className="w-full bg-[#7e0bb1] hover:bg-[#6a0996] text-white rounded-2xl py-4 text-lg font-semibold transition-all duration-200 shadow-md"
          >
            Sign In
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
