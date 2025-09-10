import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { randomBytes } from 'crypto';

// Global storage declaration for persistence across requests
declare global {
  var otpStorage: Map<string, { otp: string; email: string; expires: number }> | undefined;
  var otpCleanupInterval: NodeJS.Timeout | undefined;
}

// Use global storage to persist across requests in development
if (!global.otpStorage) {
  global.otpStorage = new Map();
}
const otpStorage = global.otpStorage;

// Clean up expired OTPs every 5 minutes
if (!global.otpCleanupInterval) {
  global.otpCleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [sessionId, data] of otpStorage.entries()) {
      if (data.expires < now) {
        otpStorage.delete(sessionId);
      }
    }
  }, 5 * 60 * 1000);
}

export async function POST(req: Request) {
  try {
    const { email } = await req.json();
    if (!email) {
      return NextResponse.json({ success: false, message: 'Missing email' }, { status: 400 });
    }

    // Generate OTP on the server side
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Use environment variables for credentials
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;

    if (!smtpUser || !smtpPass) {
      return NextResponse.json({ success: false, message: 'SMTP credentials not set' }, { status: 500 });
    }

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const mailOptions = {
      from: `"Central Perk Cafe" <${smtpUser}>`,
      to: email,
      subject: 'Your Central Perk Cafe OTP',
      text: `Your OTP for Central Perk Cafe is: ${otp}`,
      html: `<p>Your OTP for <b>Central Perk Cafe</b> is: <b>${otp}</b></p>`,
    };

    await transporter.sendMail(mailOptions);

    // Generate a secure session ID
    const sessionId = randomBytes(32).toString('hex');
    
    // Store OTP securely in server memory with expiration (5 minutes)
    otpStorage.set(sessionId, {
      otp: otp,
      email: email,
      expires: Date.now() + (5 * 60 * 1000) // 5 minutes from now
    });

    // Return only the session ID to the client
    return NextResponse.json({ 
      success: true, 
      sessionId: sessionId 
    });
  } catch (err) {
    return NextResponse.json({ success: false, message: 'Failed to send OTP' }, { status: 500 });
  }
}
