'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

export default function LoginPage() {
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
        const redirectTo = searchParams.get('from') || '/';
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
      router.push('/dashboard');
    } else {
      setError(data.message || 'Login failed');
    }
  }

  return (
    // <div className="min-h-screen flex items-center justify-center bg-[url('/pink-joey_chandler.png')] bg-cover bg-center bg-fixed">
    <div className="min-h-screen flex items-center justify-center bg-[url('/pink-joey.png')] md:bg-[url('/pink-joey-pc.png')] bg-cover bg-center bg-fixed">

      <form onSubmit={handleLogin} className="bg-white/40 backdrop-blur-md rounded-2xl shadow-xl p-8 w-full max-w-md mx-9 flex flex-col gap-4">      
        <h2 className="text-2xl font-bold text-orange-800 mb-2 text-center">Staff Login</h2>
        <input
          type="text"
          placeholder="Username or Email"
          value={usernameOrEmail}
          required
          onChange={e => setUsernameOrEmail(e.target.value)}
          className="border rounded-lg px-4 py-2 text-gray-800 bg-white"
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          required
          onChange={e => setPassword(e.target.value)}
          className="border rounded-lg px-4 py-2 text-gray-800 bg-white"
        />
        {error && <div className="text-red-500 text-sm text-center">{error}</div>}
        <button type="submit" className="bg-orange-600 text-white rounded-lg py-2 font-bold hover:bg-orange-700 transition">
          Login
        </button>
      </form>
    </div>
  );
}