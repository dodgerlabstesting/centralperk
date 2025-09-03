'use client';
import { useRouter } from 'next/navigation';
import { LogOut, ClipboardList, X, Coffee, AlertOctagon, Edit } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useState } from 'react';
import Link from 'next/link';

interface SidebarItem {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  items?: SidebarItem[];
  onLogout?: () => void;
  isAdmin?: boolean;
}

export default function Sidebar({ isOpen, onClose, items = [], onLogout, isAdmin }: SidebarProps) {
  const router = useRouter();
  const [menuStatus, setMenuStatus] = useState<'open' | 'closed'>('open');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      fetch('/api/toggle-menu-status')
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setMenuStatus(data.status);
          }
        });
    }
  }, [isAdmin]);

  const toggleMenuStatus = async () => {
    if (!isAdmin) return;
    setIsLoading(true);
    try {
      const res = await fetch('/api/toggle-menu-status', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setMenuStatus(data.status);
      }
    } catch (error) {
      console.error('Failed to toggle menu status:', error);
    }
    setIsLoading(false);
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
            <div className="flex flex-col h-full">
              <button
                onClick={onClose}
                className="absolute top-4 right-4 text-gray-500 hover:text-gray-700"
              >
                <X className="w-6 h-6" />
              </button>

              <div className="mt-16 flex flex-col gap-2">
                {isAdmin && (
                  <>
                    <Link
                      href="/menu-editor"
                      className="w-full bg-orange-50 hover:bg-orange-100 text-orange-600 px-4 py-3 rounded-xl font-semibold transition-colors flex items-center gap-2"
                      onClick={onClose}
                    >
                      <Edit className="w-5 h-5" />
                      Edit Menu
                    </Link>

                    <button
                      onClick={toggleMenuStatus}
                      disabled={isLoading}
                      className={`w-full px-4 py-3 rounded-xl font-semibold transition-colors flex items-center gap-2 ${
                        menuStatus === 'open'
                          ? 'bg-red-50 hover:bg-red-100 text-red-600'
                          : 'bg-green-50 hover:bg-green-100 text-green-600'
                      }`}
                    >
                      {isLoading ? (
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-current" />
                      ) : menuStatus === 'open' ? (
                        <AlertOctagon className="w-5 h-5" />
                      ) : (
                        <Coffee className="w-5 h-5" />
                      )}
                      {menuStatus === 'open' ? 'Close Menu' : 'Open Menu'}
                    </button>
                  </>
                )}

                {items.map((item, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      item.onClick();
                      onClose();
                    }}
                    className="w-full bg-orange-50 hover:bg-orange-100 text-orange-600 px-4 py-3 rounded-xl font-semibold transition-colors flex items-center gap-2"
                  >
                    {item.icon}
                    {item.label}
                  </button>
                ))}
              </div>

              <button
                onClick={onLogout}
                className="mt-auto mb-8 flex items-center gap-2 bg-red-600 text-white px-4 py-3 rounded-xl font-semibold hover:bg-red-700 transition w-full"
              >
                <LogOut className="w-5 h-5" />
                Logout
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
