import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'wpa_payout_super_secret_jwt_key_2026_dev!';
const API_BASE_URL = process.env.PAYOUT_API_URL || 'http://localhost:8080/api/v1';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const apiRes = await fetch(`${API_BASE_URL}/auth/sign-in`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    const data = await apiRes.json();
    if (!apiRes.ok) {
      return NextResponse.json({ error: data.error || 'Authentication failed' }, { status: apiRes.status });
    }

    const response = NextResponse.json({ user: data.user });
    
    // Set HttpOnly Cookie securely
    response.cookies.set({
      name: 'wpa_admin_session',
      value: data.token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 8 * 60 * 60 // 8 hours
    });

    return response;
  } catch (err) {
    return NextResponse.json({ error: 'Auth API connection error' }, { status: 502 });
  }
}
