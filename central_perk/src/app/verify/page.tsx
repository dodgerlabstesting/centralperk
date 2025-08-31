'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function VerifyPage() {
  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [name, setName] = useState('');
  const [phno, setPhno] = useState('');
  const [otp, setOtp] = useState('');
  const [sentOtp, setSentOtp] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();

  // Simulate sending OTP (replace with real API in production)
  function sendOtp() {
    if (!name.trim() || !/^\d{10}$/.test(phno)) {
      setError('Enter a valid name and 10-digit phone number');
      return;
    }
    setError('');
    const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
    setSentOtp(generatedOtp);
    setStep('otp');
    // In production, send OTP via SMS API here
    alert(`Demo OTP sent: ${generatedOtp}`);
  }

  function verifyOtp() {
    if (otp === sentOtp) {
      // Save user info to localStorage/session if needed
      localStorage.setItem('userName', name);
      localStorage.setItem('userPhno', phno);
      router.push('/menu');
    } else {
      setError('Invalid OTP');
    }
  }

  return (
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
              className="border rounded-lg px-4 py-2"
            />
            <input
              type="tel"
              placeholder="Phone Number"
              value={phno}
              onChange={e => setPhno(e.target.value.replace(/\D/, ''))}
              maxLength={10}
              className="border rounded-lg px-4 py-2"
            />
            {error && <div className="text-red-500 text-sm text-center">{error}</div>}
            <button
              className="bg-orange-600 text-white rounded-lg py-2 font-bold hover:bg-orange-700 transition"
              onClick={sendOtp}
            >
              Send OTP
            </button>
          </>
        ) : (
          <>
            <div className="text-center text-gray-700 mb-2">
              OTP sent to <span className="font-semibold">{phno}</span>
            </div>
            <input
              type="text"
              placeholder="Enter OTP"
              value={otp}
              onChange={e => setOtp(e.target.value.replace(/\D/, ''))}
              maxLength={6}
              className="border rounded-lg px-4 py-2"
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
  );
}
