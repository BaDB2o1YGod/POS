import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';
import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

const intlMiddleware = createMiddleware(routing);

const protectedPaths = ['/dashboard', '/pos', '/inventory', '/customers', '/promotions', '/audit'];

export default async function middleware(req: NextRequest) {
  const token = await getToken({ req });
  
  const pathname = req.nextUrl.pathname;
  const localeRegex = new RegExp(`^/(${routing.locales.join('|')})`);
  const pathWithoutLocale = pathname.replace(localeRegex, '') || '/';
  
  const isProtected = protectedPaths.some(p => pathWithoutLocale.startsWith(p));
  const isLogin = pathWithoutLocale.startsWith('/login');

  const currentLocale = pathname.match(localeRegex)?.[1] || routing.defaultLocale;

  if (isProtected && !token) {
    return NextResponse.redirect(new URL(`/${currentLocale}/login`, req.url));
  }

  if (isLogin && token) {
     return NextResponse.redirect(new URL(`/${currentLocale}/dashboard`, req.url));
  }

  // Role checks
  if (pathWithoutLocale.startsWith('/audit') && token?.role !== 'OWNER' && token?.role !== 'MANAGER') {
    return NextResponse.redirect(new URL(`/${currentLocale}/dashboard`, req.url));
  }

  if ((pathWithoutLocale.startsWith('/inventory') || pathWithoutLocale.startsWith('/promotions')) && token?.role === 'CASHIER') {
    return NextResponse.redirect(new URL(`/${currentLocale}/pos`, req.url));
  }

  return intlMiddleware(req);
}

export const config = {
  // Match all pathnames except for
  // - /api (API routes)
  // - /_next (Next.js internals)
  // - static files (e.g. /favicon.ico, /sitemap.xml)
  matcher: ['/((?!api|_next|.*\\..*).*)']
};
