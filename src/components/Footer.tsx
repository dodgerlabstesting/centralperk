'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';

export default function Footer() {
  return (
    <footer className="bg-orange-800 text-white py-12 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-4 gap-8">
          
          {/* Logo & Description */}
          <div className="md:col-span-2">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              className="flex items-center mb-4"
            >
              <div className="text-3xl mr-3">☕</div>
              <span className="text-2xl font-bold">Central Perk</span>
            </motion.div>
            <p className="text-orange-200 mb-4 max-w-md">
              Your favorite neighborhood café, now with modern QR-based ordering. 
              Where every cup tells a story and every order brings friends together.
            </p>
            <p className="text-orange-300 text-sm">
              &ldquo;Could we BE any more convenient?&rdquo;
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/" className="text-orange-200 hover:text-white transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/menu" className="text-orange-200 hover:text-white transition-colors">
                  Menu
                </Link>
              </li>
              <li>
                <Link href="/cart" className="text-orange-200 hover:text-white transition-colors">
                  Cart
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="text-orange-200 hover:text-white transition-colors">
                  Staff Dashboard
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Visit Us</h3>
            <div className="text-orange-200 space-y-2">
              <p>📍 Central Perk Café</p>
              <p>New York, NY 10014</p>
              <p>📞 (555) CENTRAL</p>
              <p>📧 hello@centralperk.com</p>
            </div>
          </div>
        </div>

        <hr className="border-orange-700 my-8" />
        
        <div className="flex flex-col md:flex-row justify-between items-center">
          <p className="text-orange-300 text-sm">
            © 2024 Central Perk. Created with ❤️ by DodgerLabs
          </p>
          <div className="flex space-x-4 mt-4 md:mt-0">
            <span className="text-orange-200 text-sm">Follow us:</span>
            <span className="text-orange-200 hover:text-white cursor-pointer transition-colors">📘</span>
            <span className="text-orange-200 hover:text-white cursor-pointer transition-colors">📷</span>
            <span className="text-orange-200 hover:text-white cursor-pointer transition-colors">🐦</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
