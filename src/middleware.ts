import { NextRequest, NextResponse } from 'next/server';
import { getSessionFromToken } from '@/lib/auth';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Public routes that don't need auth
  if (pathname === '/' || pathname.startsWith('/api/auth/login')) {
    return NextResponse.next();
  }

  // Get session token
  const token = request.cookies.get('session')?.value;

  // Protected routes require authentication
  if (pathname.startsWith('/game') || pathname.startsWith('/api/')) {
    if (!token) {
      // Redirect to login for game routes
      if (pathname.startsWith('/game')) {
        return NextResponse.redirect(new URL('/', request.url));
      }
      // Return 401 for API routes
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Verify token
    const session = await getSessionFromToken(token);
    if (!session) {
      if (pathname.startsWith('/game')) {
        return NextResponse.redirect(new URL('/', request.url));
      }
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/game/:path*', '/api/:path*'],
};
