'use client';
import { useRouter } from 'next/navigation';
import { LogOut, X, Coffee, AlertOctagon, Edit, XCircle } from 'lucide-react';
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
            animate={{ opacity: 0.4 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black z-40"
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed right-0 top-0 h-full w-80 bg-white shadow-2xl z-50 border-l border-gray-200"
          >
            <div className="flex flex-col h-full">
              {/* Header */}
              <div className="px-6 py-5 border-b border-gray-200 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Menu</h2>
                  <p className="text-sm text-gray-600">Admin Controls</p>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-gray-600" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-4">
                <div className="flex flex-col gap-3">
                  {isAdmin && (
                    <>
                      <div className="mb-2">
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-1">
                          Menu Management
                        </p>
                        <Link
                          href="/menu-editor"
                          className="w-full bg-blue-50 hover:bg-blue-100 text-blue-700 px-4 py-3 rounded-lg font-medium transition-colors flex items-center gap-3 border border-blue-200"
                          onClick={onClose}
                        >
                          <Edit className="w-5 h-5" />
                          <span>Edit Menu</span>
                        </Link>
                      </div>

                      <div className="mb-2">
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-1">
                          Menu Status
                        </p>
                        <button
                          onClick={toggleMenuStatus}
                          disabled={isLoading}
                          className={`w-full px-4 py-3 rounded-lg font-medium transition-all flex items-center gap-3 border ${
                            menuStatus === 'open'
                              ? 'bg-red-50 hover:bg-red-100 text-red-700 border-red-200'
                              : 'bg-green-50 hover:bg-green-100 text-green-700 border-green-200'
                          } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                          {isLoading ? (
                            <div className="animate-spin rounded-full h-5 w-5 border-2 border-current border-t-transparent" />
                          ) : menuStatus === 'open' ? (
                            <XCircle className="w-5 h-5" />
                          ) : (
                            <Coffee className="w-5 h-5" />
                          )}
                          <span>{menuStatus === 'open' ? 'Close Menu' : 'Open Menu'}</span>
                        </button>
                      </div>
                    </>
                  )}

                  {items.length > 0 && (
                    <div className="mb-2">
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-1">
                        Quick Actions
                      </p>
                      {items.map((item, index) => (
                        <button
                          key={index}
                          onClick={() => {
                            item.onClick();
                            onClose();
                          }}
                          className="w-full bg-gray-50 hover:bg-gray-100 text-gray-700 px-4 py-3 rounded-lg font-medium transition-colors flex items-center gap-3 border border-gray-200 mb-2"
                        >
                          {item.icon}
                          <span>{item.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
                <button
                  onClick={onLogout}
                  className="w-full flex items-center justify-center gap-3 bg-red-600 text-white px-4 py-3 rounded-lg font-medium hover:bg-red-700 transition-colors shadow-sm"
                >
                  <LogOut className="w-5 h-5" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
