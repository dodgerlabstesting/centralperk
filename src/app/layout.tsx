"use client";
import "./globals.css";
import type { Metadata } from "next";
import { CartProvider } from "@/context/CartContext";
import { GlobalOrderCleanup } from "@/components/GlobalOrderCleanup";
import "@fortawesome/fontawesome-svg-core/styles.css";
import { config } from "@fortawesome/fontawesome-svg-core";
import Script from "next/script";
config.autoAddCss = false;

export {};

declare global {
  interface Window {
    PhonePeCheckout?: {
      transact: (config: any) => void;
      closePage: () => void;
    };
  }
}

// export const metadata: Metadata = {
//   title: "Central Perk",
//   description: "Your favorite coffee shop from F.R.I.E.N.D.S",
// };

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Script
          src="https://mercury.phonepe.com/web/bundle/checkout.js"
          strategy="afterInteractive"
          onLoad={() => {
            console.log("✅ PhonePe Checkout script loaded");
          }}
          onError={() => {
            console.error("❌ Failed to load PhonePe script");
          }}
        />
        <CartProvider>
          <GlobalOrderCleanup />
          {children}
        </CartProvider>
      </body>
    </html>
  );
}
