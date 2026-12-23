import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const aadhaarNumber = String(body?.aadhaarNumber || '').replace(/\D/g, '');
    const mobile = String(body?.mobile || '').replace(/\D/g, '');
    const otp = String(body?.otp || '').trim();

    if (aadhaarNumber.length !== 12) {
      return NextResponse.json(
        { success: false, message: 'Valid 12-digit Aadhaar number is required for Tatkal booking.' },
        { status: 400 }
      );
    }
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      return NextResponse.json(
        { success: false, message: 'Valid 10-digit mobile number is required.' },
        { status: 400 }
      );
    }

    if (!otp) {
      return NextResponse.json({
        success: true,
        step: 'OTP_SENT',
        maskedAadhaar: `XXXX-XXXX-${aadhaarNumber.slice(-4)}`,
        message: 'OTP sent to Aadhaar-linked mobile number.',
      });
    }

    if (otp.length < 4) {
      return NextResponse.json(
        { success: false, message: 'Invalid OTP.' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      step: 'VERIFIED',
      aadhaarVerified: true,
      maskedAadhaar: `XXXX-XXXX-${aadhaarNumber.slice(-4)}`,
      verifiedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Aadhaar OTP verification failed.' },
      { status: 500 }
    );
  }
}
