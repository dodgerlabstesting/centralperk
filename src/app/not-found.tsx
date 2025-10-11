import Link from 'next/link';
import { Coffee, Home, ArrowLeft, Search, Banana, Lollipop } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4">
      <div className="text-center max-w-md w-full">
        {/* Coffee Icon with Animation */}
        <div className="mb-8 flex justify-center">
          <div className="relative">
            <div className="w-32 h-32 bg-gray-100 rounded-3xl flex items-center justify-center">
              <Lollipop className="w-16 h-16 text-gray-400" strokeWidth={1.5} />
            </div>
 
          </div>
        </div>

        {/* Heading */}
        <h1 className="text-3xl font-bold text-gray-900 mb-3">
          Page Not Found
        </h1>

        {/* Description */}
        <p className="text-gray-500 mb-8 text-sm leading-relaxed">
          Oops! The page you&apos;re looking for doesn&apos;t exist. It might have been moved or deleted.
        </p>

        {/* Action Buttons */}
        <div className="space-y-3 flex flex-col  gap-3">
          <Link href="/menu">
            <button className="w-full bg-gray-900 hover:bg-gray-800 text-white py-4 rounded-2xl font-semibold transition-all duration-200 active:scale-95 flex items-center justify-center gap-2">
              <Coffee className="w-5 h-5" />
              Browse Menu
            </button>
          </Link>

          <Link href="/">
            <button className="w-full bg-gray-100 hover:bg-gray-200 text-gray-900 py-4 rounded-2xl font-semibold transition-all duration-200 active:scale-95 flex items-center justify-center gap-2">
              <Home className="w-5 h-5" />
              Go Home
            </button>
          </Link>
        </div>

        {/* Additional Help */}
        <div className="mt-8 pt-8 border-t border-gray-100">
          <p className="text-xs text-gray-400 mb-3">Need help?</p>
          <div className="flex items-center justify-center gap-4 text-sm">
            <Link href="/phone-login" className="text-gray-600 hover:text-gray-900 transition-colors flex items-center gap-1">
              <ArrowLeft className="w-4 h-4" />
              Back to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
