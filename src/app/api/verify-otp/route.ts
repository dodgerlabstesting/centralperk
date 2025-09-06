import { NextResponse } from 'next/server';

// Import the same storage from send-otp (in production, use shared storage like Redis)
declare global {
  var otpStorage: Map<string, { otp: string; email: string; expires: number }> | undefined;
  var otpCleanupInterval: NodeJS.Timeout | undefined;
}

// Use global storage to persist across requests in development
if (!global.otpStorage) {
  global.otpStorage = new Map();
}
const otpStorage = global.otpStorage;

export async function POST(req: Request) {
  try {
    const { otp, sessionId } = await req.json();
    if (!otp || !sessionId) {
      return NextResponse.json({ success: false, message: 'Missing OTP or session ID' }, { status: 400 });
    }

    const storedData = otpStorage.get(sessionId);

    if (!storedData) {
      return NextResponse.json({ 
        success: false, 
        message: 'Session not found or expired. Please request a new OTP.' 
      }, { status: 400 });
    }

    // Check if OTP has expired
    if (Date.now() > storedData.expires) {
      otpStorage.delete(sessionId);
      return NextResponse.json({ 
        success: false, 
        message: 'OTP expired. Please request a new OTP.' 
      }, { status: 400 });
    }

    if (otp !== storedData.otp) {
      return NextResponse.json({ 
        success: false, 
        message: 'Invalid OTP' 
      }, { status: 400 });
    }

    // OTP is valid, clear the session and return success
    otpStorage.delete(sessionId);
    
    return NextResponse.json({ 
      success: true, 
      message: 'OTP verified successfully',
      email: storedData.email 
    });
  } catch (err) {
    return NextResponse.json({ 
      success: false, 
      message: 'Failed to verify OTP' 
    }, { status: 500 });
  }
}
