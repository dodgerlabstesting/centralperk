'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Coffee, Heart } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  // Responsive background image logic
  const [bgSrc, setBgSrc] = useState('/background1.jpg');
  const router = useRouter();

  useEffect(() => {
    function handleResize() {
      if (window.innerWidth >= 450) {
        setBgSrc('/pc_bg.png'); // Use large image for desktop
      } else {
        setBgSrc('/background1.jpg'); // Use mobile image for smaller screens
      }
    }
    handleResize(); // Set on mount
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background Image */}
      <div className="absolute inset-0">
        <Image
          src={bgSrc}
          alt="Central Perk Background"
          fill
          className="object-cover"
          priority
          onError={() => {
            // Fallback if image doesn't exist
            const target = document.querySelector('.bg-fallback');
            if (target) {
              target.classList.remove('hidden');
            }
          }}
        />
        {/* Fallback gradient background */}
        <div className="bg-fallback hidden absolute inset-0 bg-gradient-to-br from-amber-600 via-orange-600 to-yellow-700"></div>
        {/* Dark overlay for better text readability */}
        <div className="absolute inset-0 bg-black/40"></div>
      </div>
      
      {/* Content */}
      <div className="relative z-10 min-h-screen flex flex-col justify-center items-center px-4 py-8 -mt-12">
        
        {/* Header */}
        <div className="text-center mb-4">
          <h1 className="text-4xl font-light text-orange-800 mb-2 drop-shadow-lg font-serif italic tracking-wider">
            How you doin&apos;?
          </h1>
        </div>

        {/* Mobile-First CTA Button */}
        <div className="w-full max-w-xs">
          <button
            className="w-full bg-white/20 backdrop-blur-sm hover:bg-white/30 text-white py-4 rounded-2xl text-lg font-semibold shadow-xl transition-all duration-300 active:scale-95 flex items-center justify-center gap-2 border border-white/30"
            onClick={() => router.push('/verify')}
          >
            <Coffee className="w-5 h-5" />
            Browse Menu
          </button>
        </div>

        {/* Footer */}
        <div className="absolute bottom-0 left-0 right-0 text-center text-white/60 text-sm pb-2">
          <p className="flex items-center justify-center gap-1">
            Created with <Heart className="w-4 h-4 text-rose-400 mx-1" /> by DodgerLabs
          </p>
        </div>
      </div>
    </div>
  );
}
