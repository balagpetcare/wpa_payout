import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'wpa_payout_super_secret_jwt_key_2026_dev!';
const API_BASE_URL = process.env.PAYOUT_API_URL || 'http://localhost:8080/api/v1';

export async function GET(request: NextRequest, { params }: { params: { path: string[] } }) {
  return proxyRequest(request, params.path, 'GET');
}

export async function POST(request: NextRequest, { params }: { params: { path: string[] } }) {
  return proxyRequest(request, params.path, 'POST');
}

export async function PUT(request: NextRequest, { params }: { params: { path: string[] } }) {
  return proxyRequest(request, params.path, 'PUT');
}

export async function DELETE(request: NextRequest, { params }: { params: { path: string[] } }) {
  return proxyRequest(request, params.path, 'DELETE');
}

async function proxyRequest(request: NextRequest, pathParts: string[], method: string) {
  const sessionCookie = request.cookies.get('wpa_admin_session')?.value;

  if (!sessionCookie) {
    return NextResponse.json({ error: 'Unauthorized: Session cookie missing' }, { status: 401 });
  }

  let decodedToken: any;
  try {
    decodedToken = jwt.verify(sessionCookie, JWT_SECRET, {
      issuer: 'wpa-payout-auth-service',
      audience: 'wpa-payout-system'
    });
  } catch (err) {
    return NextResponse.json({ error: 'Unauthorized: Invalid or expired session token' }, { status: 401 });
  }

  const path = pathParts.join('/');
  const targetUrl = `${API_BASE_URL}/${path}${request.nextUrl.search}`;

  let body = undefined;
  if (method !== 'GET' && method !== 'HEAD') {
    try {
      body = await request.text();
    } catch {
      body = undefined;
    }
  }

  try {
    const apiResponse = await fetch(targetUrl, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${sessionCookie}`, // Forward verified JWT to backend Fastify API
      },
      body: body ? body : undefined,
    });

    const data = await apiResponse.json().catch(() => ({}));
    return NextResponse.json(data, { status: apiResponse.status });
  } catch (error) {
    return NextResponse.json({ error: 'Backend API connection failed' }, { status: 502 });
  }
}
