'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function VerifyPage() {
  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [name, setName] = useState('');
  const [phno, setPhno] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [sentOtp, setSentOtp] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const router = useRouter();

  // Simulate sending OTP (replace with real API in production)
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
    const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
    setSentOtp(generatedOtp);

    // Send OTP to email via API
    const res = await fetch('/api/send-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp: generatedOtp }),
    });
    setSending(false);
    if (res.ok) {
      setStep('otp');
    } else {
      setError('Failed to send OTP. Please try again.');
    }
  }

  function verifyOtp() {
    if (otp === sentOtp) {
      // Save user info to localStorage/session if needed
      localStorage.setItem('userName', name);
      localStorage.setItem('userPhno', phno);
      localStorage.setItem('userEmail', email);
      router.push('/menu');
    } else {
      setError('Invalid OTP');
    }
  }

  return (
  // <div className="text-center mb-8">
  //     <img src="/logo.png" alt="Central Perk logo with a steaming coffee cup, cheerful and welcoming tone" className="mx-auto mb-4" style={{ background: 'transparent' }} />
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-100 to-yellow-100">
      <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-sm flex flex-col gap-4">
        <h2 className="text-2xl font-bold text-orange-700 mb-2 text-center">Verify to Continue</h2>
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
              className="bg-orange-600 text-white rounded-lg py-2 font-bold hover:bg-orange-700 transition"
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
              className="bg-orange-600 text-white rounded-lg py-2 font-bold hover:bg-orange-700 transition"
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
