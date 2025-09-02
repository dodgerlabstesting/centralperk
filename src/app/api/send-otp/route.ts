import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export async function POST(req: Request) {
  try {
    const { email, otp } = await req.json();
    if (!email || !otp) {
      return NextResponse.json({ success: false, message: 'Missing email or otp' }, { status: 400 });
    }

    // Use environment variables for credentials
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    console.log('SMTP User:', smtpUser);
    console.log('SMTP Pass:', smtpPass);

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

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ success: false, message: 'Failed to send OTP' }, { status: 500 });
  }
}
