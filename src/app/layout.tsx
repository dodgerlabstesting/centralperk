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
  interface PhonePeTransactConfig {
    [key: string]: unknown;
  }

  interface Window {
    PhonePeCheckout?: {
      transact: (config: PhonePeTransactConfig) => void;
      closePage: () => void;
    };
  }
}

export const metadata: Metadata = {
  title: "Central Perk",
  description: "Your favorite coffee shop from F.R.I.E.N.D.S",
};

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
        />
        <CartProvider>
          <GlobalOrderCleanup />
          {children}
        </CartProvider>
      </body>
    </html>
  );
}
