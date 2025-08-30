'use client';

import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { motion } from 'framer-motion';

export default function Navbar() {
  const { state } = useCart();

  return (
    <motion.nav 
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className="bg-amber-50 border-b-2 border-orange-200 shadow-md sticky top-0 z-50"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2">
            <div className="text-2xl">☕</div>
            <span className="text-xl font-bold text-orange-800">Central Perk</span>
          </Link>

          {/* Navigation Links */}
          <div className="hidden md:flex space-x-8">
            <Link 
              href="/" 
              className="text-orange-800 hover:text-orange-600 px-3 py-2 rounded-md text-sm font-medium transition-colors"
            >
              Home
            </Link>
            <Link 
              href="/menu" 
              className="text-orange-800 hover:text-orange-600 px-3 py-2 rounded-md text-sm font-medium transition-colors"
            >
              Menu
            </Link>
            <Link 
              href="/dashboard" 
              className="text-orange-800 hover:text-orange-600 px-3 py-2 rounded-md text-sm font-medium transition-colors"
            >
              Dashboard
            </Link>
          </div>

          {/* Cart Button */}
          <Link href="/cart" className="relative">
            <motion.button 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 transition-colors"
            >
              <span>🛒</span>
              <span>Cart</span>
              {state.itemCount > 0 && (
                <motion.span 
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="bg-red-500 text-white rounded-full px-2 py-1 text-xs ml-1"
                >
                  {state.itemCount}
                </motion.span>
              )}
            </motion.button>
          </Link>
        </div>
      </div>
    </motion.nav>
  );
}
