import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function POST(req: Request) {
  try {
    const { otp } = await req.json();
    if (!otp) {
      return NextResponse.json({ success: false, message: 'Missing OTP' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const storedOtp = cookieStore.get('otp')?.value;
    const storedEmail = cookieStore.get('otpEmail')?.value;

    if (!storedOtp || !storedEmail) {
      return NextResponse.json({ 
        success: false, 
        message: 'OTP expired or not found. Please request a new OTP.' 
      }, { status: 400 });
    }

    if (otp !== storedOtp) {
      return NextResponse.json({ 
        success: false, 
        message: 'Invalid OTP' 
      }, { status: 400 });
    }

    // OTP is valid, clear the cookies and return success
    const response = NextResponse.json({ 
      success: true, 
      message: 'OTP verified successfully',
      email: storedEmail 
    });
    
    // Clear the OTP cookies after successful verification
    response.cookies.delete('otp');
    response.cookies.delete('otpEmail');

    return response;
  } catch (err) {
    return NextResponse.json({ 
      success: false, 
      message: 'Failed to verify OTP' 
    }, { status: 500 });
  }
}
