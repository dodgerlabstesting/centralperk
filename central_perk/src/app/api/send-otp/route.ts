import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export async function POST(req: Request) {
  try {
    const { email, otp } = await req.json();
    if (!email || !otp) {
      return NextResponse.json({ success: false, message: 'Missing email or otp' }, { status: 400 });
    }

    // Configure nodemailer SMTP
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: 'irfu2003@gmail.com',
        pass: 'eafbyntmdtrpfrto',
      },
    });

    const mailOptions = {
      from: '"Central Perk Cafe" <irfu2003@gmail.com>',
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
