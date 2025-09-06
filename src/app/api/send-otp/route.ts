import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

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

    // Create response with secure cookies
    const response = NextResponse.json({ success: true });
    
    // Store OTP securely in cookies with expiration (5 minutes)
    response.cookies.set('otp', otp, {
      maxAge: 300, // 5 minutes
      secure: process.env.NODE_ENV === 'production',
      httpOnly: true,
      sameSite: 'strict'
    });
    response.cookies.set('otpEmail', email, {
      maxAge: 300, // 5 minutes
      secure: process.env.NODE_ENV === 'production',
      httpOnly: true,
      sameSite: 'strict'
    });

    return response;
  } catch (err) {
    return NextResponse.json({ success: false, message: 'Failed to send OTP' }, { status: 500 });
  }
}
