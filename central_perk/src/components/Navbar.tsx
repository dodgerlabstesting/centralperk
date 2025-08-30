'use client';

import Link from 'next/link';
import { useCart } from '@/context/CartContext';

export default function Navbar() {
  const { state } = useCart();

  return (
    <nav className="bg-white/10 backdrop-blur-md border-b border-white/20 shadow-lg sticky top-0 z-50">
      <div className="px-4 py-3">
        <div className="flex justify-between items-center">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2">
            <div className="text-xl">☕</div>
            <span className="text-lg font-bold text-white">Central Perk</span>
          </Link>

          {/* Cart Button */}
          <Link href="/cart" className="relative">
            <button className="bg-white/20 backdrop-blur-sm hover:bg-white/30 text-white px-4 py-3 rounded-xl flex items-center space-x-2 transition-all duration-300 active:scale-95 border border-white/30">
              <span>🛒</span>
              <span className="font-medium">Cart</span>
              {state.itemCount > 0 && (
                <span className="bg-red-500 text-white rounded-full px-2 py-1 text-xs font-bold">
                  {state.itemCount}
                </span>
              )}
            </button>
          </Link>
        </div>
      </div>
    </nav>
  );
}
