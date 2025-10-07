import './globals.css';
import type { Metadata } from 'next';
import { CartProvider } from '@/context/CartContext';
import { GlobalOrderCleanup } from '@/components/GlobalOrderCleanup';
import "@fortawesome/fontawesome-svg-core/styles.css";
import { config } from "@fortawesome/fontawesome-svg-core";
config.autoAddCss = false;
export const metadata: Metadata = {
  title: 'Central Perk',
  description: 'Your favorite coffee shop from F.R.I.E.N.D.S',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        <CartProvider>
          <GlobalOrderCleanup />
          {children}
        </CartProvider>
      </body>
    </html>
  );
}
