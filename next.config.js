/** @type {import('next').NextConfig} */
// eslint-disable-next-line @typescript-eslint/no-require-imports
const path = require("path");

const nextConfig = {
  // output: 'standalone',

  // Security headers configuration
  async headers() {
    return [
      {
        // Apply security headers to all routes
        source: "/(.*)",
        headers: [
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-XSS-Protection",
            value: "1; mode=block",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=()",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains; preload",
          },
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.gstatic.com https://www.google.com/recaptcha/ https://www.google.com https://apis.google.com https://mercury.phonepe.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https: blob:; connect-src 'self' https: https://*.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com; frame-src 'self' https://www.google.com/recaptcha/ https://recaptcha.google.com/recaptcha/ https://mercury-uat.phonepe.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
          },
        ],
      },
    ];
  },

  // Image configuration with security
  images: {
    domains: ["localhost"],
    dangerouslyAllowSVG: false,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },

  // TypeScript configuration
  typescript: {
    ignoreBuildErrors: false, // Enable build errors for better security
  },

  // ESLint configuration
  eslint: {
    // All critical ESLint ERRORS have been fixed! ✓
    // Remaining ~100 warnings (unused imports/variables, img elements) won't block functionality.
    // Next.js treats warnings as build errors, so keeping this true until warnings are addressed.
    // To see warnings: run `npx eslint . --ext .ts,.tsx`
    ignoreDuringBuilds: false,
  },

  // Environment variables that should be available to the client
  env: {
    CUSTOM_KEY: process.env.CUSTOM_KEY,
    NEXT_PUBLIC_FIREBASE_API_KEY: process.env.FIREBASE_API_KEY,
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.FIREBASE_AUTH_DOMAIN,
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID,
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: process.env.FIREBASE_STORAGE_BUCKET,
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID:
      process.env.FIREBASE_MESSAGING_SENDER_ID,
    NEXT_PUBLIC_FIREBASE_APP_ID: process.env.FIREBASE_APP_ID,
    NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID: process.env.FIREBASE_MEASUREMENT_ID,
  },

  // Experimental features for security
  // Note: `serverComponentsExternalPackages` moved to `serverExternalPackages` in newer Next.js versions.
  serverExternalPackages: ["bcryptjs"],

  // Webpack configuration for security
  webpack: (config, { dev, isServer }) => {
    // Ensure the '@' alias resolves to the src directory in all environments
    if (!config.resolve) config.resolve = {};
    if (!config.resolve.alias) config.resolve.alias = {};
    config.resolve.alias["@"] = path.resolve(__dirname, "src");
    // Security-related webpack configurations
    if (!dev && !isServer) {
      // Minimize bundle size and remove development artifacts
      config.optimization.minimize = true;
    }

    return config;
  },

  // Rewrites for API security (if needed)
  async rewrites() {
    return [
      // Add any security-related rewrites here
    ];
  },

  // Redirects for security
  async redirects() {
    return [
      // Force HTTPS in production
      {
        source: "/:path*",
        has: [
          {
            type: "header",
            key: "x-forwarded-proto",
            value: "http",
          },
        ],
        destination: "https://localhost:3000/:path*",
        permanent: true,
      },
    ];
  },
};

module.exports = nextConfig;
