'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function VerifyPage() {
  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [name, setName] = useState('');
  const [phno, setPhno] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const router = useRouter();

  // Send OTP securely via API
  async function sendOtp() {
    if (
      !name.trim() ||
      !/^\d{10}$/.test(phno) ||
      !email.trim() ||
      !/^[\w-.]+@([\w-]+\.)+[\w-]{2,4}$/.test(email)
    ) {
      setError('Enter a valid name, 10-digit phone number, and email');
      return;
    }
    setError('');
    setSending(true);

    // Send only email to server - OTP will be generated server-side
    const res = await fetch('/api/send-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    setSending(false);
    
    const result = await res.json();
    if (result.success && result.sessionId) {
      setSessionId(result.sessionId);
      setStep('otp');
    } else {
      setError('Failed to send OTP. Please try again.');
    }
  }

  async function verifyOtp() {
    if (!otp.trim()) {
      setError('Please enter the OTP');
      return;
    }

    setError('');
    setSending(true);

    // Verify OTP with server
    const res = await fetch('/api/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ otp, sessionId }),
    });

    setSending(false);
    const result = await res.json();

    if (result.success) {
      // Save user info to localStorage/session if needed
      localStorage.setItem('userName', name);
      localStorage.setItem('userPhno', phno);
      localStorage.setItem('userEmail', email);
      router.push('/menu');
    } else {
      setError(result.message || 'Invalid OTP');
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[url('/pink-joey.png')] md:bg-[url('/pink-joey-pc.png')] bg-cover bg-center bg-fixed">
      <div className="bg-white/40 rounded-2xl shadow-xl p-8 w-full max-w-sm mx-9 flex flex-col gap-2">
        <h2 className="anton-regular text-2xl font-bold text-orange-800 mb-2 text-center">Verify to Continue</h2>
        {step === 'form' ? (
          <>
            <input
              type="text"
              placeholder="Your Name"
              value={name}
              onChange={e => setName(e.target.value)}
              className="border rounded-lg px-4 py-2 text-gray-800 bg-white"
            />
            <input
              type="tel"
              placeholder="Phone Number"
              value={phno}
              onChange={e => setPhno(e.target.value.replace(/\D/, ''))}
              maxLength={10}
              className="border rounded-lg px-4 py-2 text-gray-800 bg-white"
            />
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="border rounded-lg px-4 py-2 text-gray-800 bg-white"
            />
            {error && <div className="text-red-500 text-sm text-center">{error}</div>}
            <button
              className="bg-orange-800 text-white rounded-lg py-2 font-bold hover:bg-orange-700 transition"
              onClick={sendOtp}
              disabled={sending}
            >
              {sending ? 'Sending...' : 'Send OTP'}
            </button>
          </>
        ) : (
          <>
            <div className="text-center text-gray-700 mb-2">
              OTP sent to <span className="font-semibold">{email}</span>
            </div>
            <input
              type="text"
              placeholder="Enter OTP"
              value={otp}
              onChange={e => setOtp(e.target.value.replace(/\D/, ''))}
              maxLength={6}
              className="border rounded-lg px-4 py-2 text-gray-800 bg-white"
            />
            {error && <div className="text-red-500 text-sm text-center">{error}</div>}
            <button
              className="bg-orange-800 text-white rounded-lg py-2 font-bold hover:bg-orange-700 transition"
              onClick={verifyOtp}
            >
              Verify OTP
            </button>
          </>
        )}
      </div>
    </div>
    // </div>
  );
}
