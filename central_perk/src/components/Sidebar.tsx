'use client';
import { useRouter } from 'next/navigation';
import { LogOut, ClipboardList } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const router = useRouter();

  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('userName');
      localStorage.removeItem('userPhno');
      localStorage.removeItem('userEmail');
      window.location.replace('/verify');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black z-40"
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween' }}
            className="fixed right-0 top-0 h-full w-64 bg-white shadow-lg z-50 p-4"
          >
            <div className="flex flex-col gap-4">
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 p-3 rounded-xl hover:bg-red-50 text-red-600"
              >
                <LogOut className="w-5 h-5" />
                <span>Logout</span>
              </button>
              <button
                onClick={() => router.push('/orders')}
                className="flex items-center gap-2 p-3 rounded-xl hover:bg-orange-50 text-gray-700"
              >
                <ClipboardList className="w-5 h-5" />
                <span>My Orders</span>
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
