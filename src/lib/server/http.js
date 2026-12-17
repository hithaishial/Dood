import { NextResponse } from 'next/server';

export function jsonResponse(data, status = 200, cookies = []) {
  const res = NextResponse.json(data, {
    status,
    headers: { 'Cache-Control': 'no-store' }
  });
  if (Array.isArray(cookies)) {
    for (const cookieStr of cookies) {
      if (cookieStr) res.headers.append('Set-Cookie', cookieStr);
    }
  } else if (typeof cookies === 'string' && cookies) {
    res.headers.append('Set-Cookie', cookies);
  }
  return res;
}

export async function readJsonBody(request) {
  try {
    return await request.json();
  } catch {
    const err = new Error('Invalid JSON request body.');
    err.statusCode = 400;
    throw err;
  }
}
