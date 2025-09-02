'use client';

import Link from 'next/link';
import { useCart } from '@/context/CartContext';

export default function FloatingCartButton() {
  const { state } = useCart();

  return (
    <Link href="/cart" className="fixed bottom-6 right-6 z-50">
      <button
        className="bg-black/80 backdrop-blur-md hover:bg-orange-600 text-white px-6 py-4 rounded-full flex items-center gap-2 shadow-2xl transition-all duration-300 active:scale-95 border border-white/30 hover:scale-110 hover:shadow-orange-500"
        style={{ transition: 'transform 0.2s, box-shadow 0.2s' }}
      >
        <span className="text-xl">🛒</span>
        <span className="font-semibold">Cart</span>
        {state.itemCount > 0 && (
          <span className="bg-red-500 text-white rounded-full px-2 py-1 text-xs font-bold">
            {state.itemCount}
          </span>
        )}
      </button>
    </Link>
  );
}