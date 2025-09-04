'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { UserPlus, Trash2, ArrowLeft, LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import LoadingSpinner from '@/components/LoadingSpinner';

interface Barista {
  _id: string;
  username: string;
  email: string;
  phno: string;
  role: string;
}

export default function BaristaManagementPage() {
  // Authentication states
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  
  // Existing states
  const [baristas, setBaristas] = useState<Barista[]>([]);
  const [addingBarista, setAddingBarista] = useState(false);
  const [newBarista, setNewBarista] = useState({ 
    username: '', 
    password: '', 
    email: '', 
    phno: '' 
  });
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [baristaToDelete, setBaristaToDelete] = useState<string | null>(null);
  const router = useRouter();

  // Authentication check and data fetching
  useEffect(() => {
    async function checkAuthAndFetchData() {
      try {
        // Check authentication first
        const authRes = await fetch('/api/check-auth');
        const authData = await authRes.json();
        
        if (!authData.success) {
          router.replace('/login?from=/barista-management');
          return;
        }
        
        // Check if user has admin role
        if (authData.role !== 'admin') {
          // Redirect non-admin users to their appropriate dashboard
          if (authData.role === 'barista') {
            router.replace('/barista-dashboard');
          } else {
            router.replace('/dashboard');
          }
          return;
        }
        
        // User is authenticated and is admin, proceed to fetch baristas
        setIsAuthorized(true);
        await fetchBaristas();
      } catch (error) {
        console.error('Authentication check failed:', error);
        router.replace('/login?from=/barista-management');
      } finally {
        setIsLoading(false);
      }
    }

    checkAuthAndFetchData();
  }, [router]);

  const fetchBaristas = async () => {
    try {
      const res = await fetch('/api/barista-management');
      if (!res.ok) {
        if (res.status === 401) {
          router.replace('/login?from=/barista-management');
          return;
        }
        throw new Error('Failed to fetch baristas');
      }
      const data = await res.json();
      setBaristas(data.baristas || []);
    } catch (error) {
      console.error('Failed to fetch baristas:', error);
      alert('Failed to fetch baristas. Please try again.');
    }
  };

  const handleAddBarista = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Enhanced client-side validation
    const errors = [];
    
    if (!newBarista.username.trim()) errors.push('Username is required');
    if (!newBarista.email.trim()) errors.push('Email is required');
    if (!newBarista.password.trim()) errors.push('Password is required');
    if (!newBarista.phno.trim()) errors.push('Phone number is required');
    
    if (newBarista.password.length < 6) errors.push('Password must be at least 6 characters');
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (newBarista.email.trim() && !emailRegex.test(newBarista.email.trim())) {
      errors.push('Please enter a valid email address');
    }

    if (errors.length > 0) {
      alert('Please fix the following errors:\n' + errors.join('\n'));
      return;
    }

    try {
      const res = await fetch('/api/barista-management', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: newBarista.username.trim(),
          email: newBarista.email.trim(),
          password: newBarista.password,
          phno: newBarista.phno.trim()
        }),
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        if (res.status === 401) {
          router.replace('/login?from=/barista-management');
          return;
        }
        
        // Display the specific error message from the API
        const errorMessage = data.error || `Server error (${res.status}): Failed to add barista`;
        alert(`Error: ${errorMessage}`);
        return;
      }
      
      // Success
      setBaristas(prev => [
        ...prev,
        {
          _id: data.userId,
          username: newBarista.username.trim(),
          email: newBarista.email.trim(),
          phno: newBarista.phno.trim(),
          role: 'barista'
        }
      ]);
      setNewBarista({ username: '', password: '', email: '', phno: '' });
      setAddingBarista(false);
      alert('✅ Barista added successfully!');
      
    } catch (error: any) {
      console.error('Network error:', error);
      alert(`❌ Network Error: ${error.message || 'Unable to connect to server. Please check your connection and try again.'}`);
    }
  };

  const handleDeleteBarista = async () => {
    if (!baristaToDelete) return;

    try {
      const res = await fetch('/api/barista-management', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ baristaId: baristaToDelete }),
      });
      
      if (!res.ok) {
        if (res.status === 401) {
          router.replace('/login?from=/barista-management');
          return;
        }
        
        // Try to get error message, fallback to status text
        let errorMessage;
        try {
          const data = await res.json();
          errorMessage = data.error;
        } catch {
          errorMessage = res.statusText || `HTTP ${res.status} Error`;
        }
        
        alert(`❌ Error: ${errorMessage || 'Failed to delete barista'}`);
        return;
      }
      
      // Success - don't try to parse JSON, just proceed
      setBaristas(prev => prev.filter(b => b._id !== baristaToDelete));
      alert('✅ Barista account has been deleted successfully!');
      
    } catch (error: any) {
      console.error('Network error:', error);
      alert(`❌ Network Error: ${error.message || 'Unable to connect to server. Please try again.'}`);
    } finally {
      setShowConfirmModal(false);
      setBaristaToDelete(null);
    }
  };

  const openDeleteModal = (baristaId: string) => {
    setBaristaToDelete(baristaId);
    setShowConfirmModal(true);
  };

  const handleLogout = async () => {
    await fetch('/api/logout', { method: 'POST' });
    router.replace('/login');
  };

  // Show loading spinner while checking authentication
  if (isLoading) {
    return <LoadingSpinner message="Checking permissions..." />;
  }

  // Don't render anything if not authorized (will be redirected)
  if (!isAuthorized) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 pb-20">
      {/* Header */}
      <div className="px-4 py-6">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2">
            <button
              onClick={() => router.back()}
              className="p-3 rounded-xl bg-white shadow-md hover:shadow-lg transition-all duration-200 border border-orange-200"
              aria-label="Go back"
            >
              <ArrowLeft className="w-5 h-5 text-orange-600" />
            </button>
            <h1 className="text-3xl font-bold text-orange-800 ml-2">
              Barista Management
            </h1>
          </div>
        </div>

        {/* Add Barista Form */}
        {addingBarista ? (
          <motion.form
            onSubmit={handleAddBarista}
            className="bg-white p-8 rounded-3xl shadow-xl mb-8 border border-orange-100"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
              <UserPlus className="w-6 h-6 text-orange-600" />
              Add New Barista
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
              <div>
                <label className="block text-sm font-bold text-gray-800 mb-2">
                  Username *
                </label>
                <input
                  type="text"
                  value={newBarista.username}
                  onChange={(e) => setNewBarista({ ...newBarista, username: e.target.value })}
                  className="w-full p-4 rounded-xl border-2 border-gray-300 bg-gray-50 text-gray-800 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 focus:bg-white transition-all duration-200 shadow-sm"
                  placeholder="Enter username"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-800 mb-2">
                  Email *
                </label>
                <input
                  type="email"
                  value={newBarista.email}
                  onChange={(e) => setNewBarista({ ...newBarista, email: e.target.value })}
                  className="w-full p-4 rounded-xl border-2 border-gray-300 bg-gray-50 text-gray-800 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 focus:bg-white transition-all duration-200 shadow-sm"
                  placeholder="Enter email address"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-800 mb-2">
                  Phone Number *
                </label>
                <input
                  type="text"
                  value={newBarista.phno}
                  onChange={(e) => setNewBarista({ ...newBarista, phno: e.target.value })}
                  className="w-full p-4 rounded-xl border-2 border-gray-300 bg-gray-50 text-gray-800 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 focus:bg-white transition-all duration-200 shadow-sm"
                  placeholder="Enter phone number"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-800 mb-2">
                  Password *
                </label>
                <input
                  type="password"
                  value={newBarista.password}
                  onChange={(e) => setNewBarista({ ...newBarista, password: e.target.value })}
                  className="w-full p-4 rounded-xl border-2 border-gray-300 bg-gray-50 text-gray-800 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 focus:bg-white transition-all duration-200 shadow-sm"
                  placeholder="Enter password (min. 6 characters)"
                  required
                  minLength={6}
                />
              </div>
            </div>
            <div className="flex justify-end gap-4">
              <button
                type="button"
                onClick={() => setAddingBarista(false)}
                className="px-6 py-3 rounded-xl bg-gray-200 text-gray-700 font-bold transition-all duration-300 hover:bg-gray-300 hover:shadow-md border border-gray-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-orange-500 text-white font-bold transition-all duration-300 hover:bg-orange-600 hover:shadow-lg flex items-center gap-2 border border-orange-600"
              >
                <UserPlus className="w-5 h-5" />
                Add Barista
              </button>
            </div>
          </motion.form>
        ) : (
          <div className="mb-8">
            <button
              onClick={() => setAddingBarista(true)}
              className="px-6 py-3 rounded-xl bg-orange-500 text-white font-bold transition-all duration-300 hover:bg-orange-600 hover:shadow-lg flex items-center gap-2 border border-orange-600"
            >
              <UserPlus className="w-5 h-5" />
              Add New Barista
            </button>
          </div>
        )}

        {/* Barista List - Cards */}
        <motion.div
          className="bg-white rounded-3xl shadow-xl overflow-hidden border border-orange-100"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="px-8 py-6 border-b border-gray-200 bg-gradient-to-r from-orange-50 to-amber-50">
            <h2 className="text-xl font-bold text-gray-800">
              Current Baristas ({baristas.length})
            </h2>
          </div>
          <div className="p-8">
            {baristas.length === 0 ? (
              <div className="text-center py-20">
                <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <UserPlus className="w-10 h-10 text-orange-500" />
                </div>
                <h3 className="text-2xl font-bold text-gray-700 mb-3">
                  No baristas found
                </h3>
                <p className="text-gray-500 text-lg">
                  Add new baristas using the button above
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {baristas.map((barista) => (
                  <motion.div
                    key={barista._id}
                    className="bg-gradient-to-br from-orange-50 to-amber-50 rounded-2xl p-6 hover:shadow-xl transition-all duration-300 border-2 border-orange-100 hover:border-orange-200"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    whileHover={{ scale: 1.03 }}
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-xl font-bold text-gray-800 mb-2">
                          {barista.username}
                        </h3>
                        <span className="inline-flex items-center px-3 py-1 bg-orange-500 text-white text-sm font-bold rounded-full shadow-sm">
                          ☕ {barista.role}
                        </span>
                      </div>
                      <button
                        onClick={() => openDeleteModal(barista._id)}
                        className="p-2 text-gray-400 hover:text-red-500 transition-colors rounded-lg hover:bg-red-50 border border-transparent hover:border-red-200"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                    <div className="space-y-3">
                      <div className="flex items-center text-sm text-gray-700">
                        <span className="font-bold mr-3 text-gray-800 min-w-[60px]">Email:</span>
                        <span className="truncate bg-white px-2 py-1 rounded-lg border border-gray-200 flex-1">
                          {barista.email}
                        </span>
                      </div>
                      <div className="flex items-center text-sm text-gray-700">
                        <span className="font-bold mr-3 text-gray-800 min-w-[60px]">Phone:</span>
                        <span className="bg-white px-2 py-1 rounded-lg border border-gray-200">
                          {barista.phno}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Enhanced Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm overflow-y-auto h-full w-full flex items-center justify-center z-[100] p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="relative p-8 bg-white w-full max-w-md mx-auto rounded-2xl shadow-2xl border border-gray-200"
          >
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Trash2 className="w-8 h-8 text-red-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-800 mb-2">Confirm Deletion</h3>
              <p className="text-gray-600 text-lg leading-relaxed">
                Are you sure you want to delete this barista account? This action cannot be undone.
              </p>
            </div>
            <div className="flex gap-4">
              <button
                onClick={() => {
                  setShowConfirmModal(false);
                  setBaristaToDelete(null);
                }}
                className="flex-1 px-6 py-3 text-gray-700 bg-gray-100 border-2 border-gray-300 rounded-xl font-bold hover:bg-gray-200 hover:border-gray-400 transition-all duration-200"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteBarista}
                className="flex-1 px-6 py-3 text-white bg-red-600 border-2 border-red-700 rounded-xl font-bold hover:bg-red-700 hover:border-red-800 transition-all duration-200 flex items-center justify-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
