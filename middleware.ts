// middleware.ts - Enhanced security middleware with JWT authentication and security headers
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import jwt from "jsonwebtoken";

export function middleware(request: NextRequest) {
  // Create response with comprehensive security headers
  const response = NextResponse.next();

  // Add security headers to all responses
  addSecurityHeaders(response);

  // Skip authentication for API routes (they handle their own auth)
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return response;
  }

  // Customer routes that require phone authentication
  const customerRoutes = ["/menu", "/cart", "/order-summary", "/orders"];
  const isCustomerRoute = customerRoutes.some((route) =>
    request.nextUrl.pathname.startsWith(route)
  );

  if (isCustomerRoute) {
    // Check for customer authentication cookie
    const customerAuthCookie = request.cookies.get("customerAuth");

    if (!customerAuthCookie) {
      return NextResponse.redirect(new URL("/phone-login", request.url));
    }

    // Verify customer JWT token
    try {
      const JWT_SECRET = process.env.JWT_SECRET || "your-fallback-secret-key";
      jwt.verify(customerAuthCookie.value, JWT_SECRET);
      return response;
    } catch (_error) {
      const redirectResponse = NextResponse.redirect(
        new URL("/phone-login", request.url)
      );
      redirectResponse.cookies.delete("customerAuth");
      addSecurityHeaders(redirectResponse);
      return redirectResponse;
    }
  }

  // Skip authentication for public routes
  const publicRoutes = ["/login", "/verify", "/", "/phone-login"];
  if (publicRoutes.includes(request.nextUrl.pathname)) {
    return response;
  }

  const authCookie = request.cookies.get("auth");
  const loginUrl = new URL("/login", request.url);

  // If there's no auth cookie, redirect to login
  if (!authCookie) {
    return NextResponse.redirect(loginUrl);
  }

  try {
    // Verify JWT token instead of parsing plain JSON
    const JWT_SECRET = process.env.JWT_SECRET || "your-fallback-secret-key";
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const decoded = jwt.verify(authCookie.value, JWT_SECRET) as any;

    // Extract user information from JWT payload
    const user = {
      email: decoded.email,
      role: decoded.role,
      name: decoded.name,
    };

    // Check for admin-only routes
    if (
      request.nextUrl.pathname.startsWith("/barista-management") ||
      request.nextUrl.pathname.startsWith("/menu-editor")
    ) {
      if (user.role !== "admin") {
        return NextResponse.redirect(loginUrl);
      }
    }

    // Check for barista-only routes
    if (request.nextUrl.pathname.startsWith("/barista-dashboard")) {
      if (user.role !== "barista" && user.role !== "admin") {
        return NextResponse.redirect(loginUrl);
      }
    }

    // Add user info to response headers for pages that need it (optional)
    response.headers.set("x-user-email", user.email);
    response.headers.set("x-user-role", user.role);

    return response;
  } catch (_error) {
    // Clear invalid auth cookie
    const redirectResponse = NextResponse.redirect(loginUrl);
    redirectResponse.cookies.delete("auth");
    addSecurityHeaders(redirectResponse);

    return redirectResponse;
  }
}

// Function to add comprehensive security headers
function addSecurityHeaders(response: NextResponse) {
  // Content Security Policy - Allow Firebase and reCAPTCHA
  const cspPolicy = [
    "default-src 'self'",
    // ✅ Allow scripts from Next.js, Google services, and PhonePe
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://vercel.live https://www.gstatic.com https://www.google.com/recaptcha/ https://www.google.com https://apis.google.com https://mercury.phonepe.com https://mercury-uat.phonepe.com https://mercury-t2.phonepe.com https://mercury-t3.phonepe.com https://*.phonepe.com",
    // ✅ Allow inline styles and Google Fonts
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    // ✅ Allow images from HTTPS, data URIs, and blobs
    "img-src 'self' data: https: blob:",
    // ✅ Allow backend + Firebase + PhonePe connections
    "connect-src 'self' https://api.github.com https://vercel.live wss://ws-us3.pusher.com https://*.googleapis.com https://*.google.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://*.firebaseio.com https://*.cloudfunctions.net https://mercury.phonepe.com https://mercury-uat.phonepe.com https://mercury-t2.phonepe.com https://mercury-t3.phonepe.com https://*.phonepe.com",
    // ✅ Allow iframes from Google reCAPTCHA and all PhonePe environments
    "frame-src 'self' https://www.google.com/recaptcha/ https://recaptcha.google.com/recaptcha/ https://www.recaptcha.net/recaptcha/ https://mercury.phonepe.com https://mercury-uat.phonepe.com https://mercury-t2.phonepe.com https://mercury-t3.phonepe.com https://*.phonepe.com",
    // ✅ Restrict embedding, form actions, and base URIs
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");

  response.headers.set("Content-Security-Policy", cspPolicy);

  // Prevent clickjacking
  response.headers.set("X-Frame-Options", "DENY");

  // XSS Protection
  response.headers.set("X-XSS-Protection", "1; mode=block");

  // Prevent MIME type sniffing
  response.headers.set("X-Content-Type-Options", "nosniff");

  // Referrer Policy
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");

  // Permissions Policy
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=()"
  );

  // HSTS (HTTP Strict Transport Security) - Only in production
  if (process.env.NODE_ENV === "production") {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains; preload"
    );
  }

  // Remove server information
  response.headers.set("Server", "Central-Perk");

  // Cache control for sensitive pages
  response.headers.set("Cache-Control", "no-cache, no-store, must-revalidate");
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
}

// Specify which routes the middleware should apply to
export const config = {
  matcher: [
    // Protected customer routes
    "/menu/:path*",
    "/cart/:path*",
    "/order-summary/:path*",
    "/orders/:path*",
    // Protected admin/barista routes
    "/barista-management/:path*",
    "/dashboard/:path*",
    "/menu-editor/:path*",
    "/barista-dashboard/:path*",
    // API routes for security headers only
    "/api/:path*",
    // All other routes for security headers
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
