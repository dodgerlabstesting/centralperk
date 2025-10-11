'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { 
  UserPlus, 
  Trash2, 
  ArrowLeft, 
  Mail, 
  Phone, 
  User, 
  Lock,
  Users,
  Shield,
  X,
  Check,
  AlertTriangle,
  ChefHat
} from 'lucide-react';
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
  // eslint-disable-next-line react-hooks/exhaustive-deps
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
      
    } catch (error) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const err = error as any;
      console.error('Network error:', err);
      alert(`❌ Network Error: ${err.message || 'Unable to connect to server. Please check your connection and try again.'}`);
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
      
    } catch (error) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const err = error as any;
      console.error('Network error:', err);
      alert(`❌ Network Error: ${err.message || 'Unable to connect to server. Please try again.'}`);
    } finally {
      setShowConfirmModal(false);
      setBaristaToDelete(null);
    }
  };

  const openDeleteModal = (baristaId: string) => {
    setBaristaToDelete(baristaId);
    setShowConfirmModal(true);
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
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.back()}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                aria-label="Go back"
              >
                <ArrowLeft className="w-5 h-5 text-gray-700" />
              </button>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                  <Users className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                    Barista Management
                  </h1>
                  <p className="text-sm text-gray-500 hidden sm:block">Manage staff accounts</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">

        {/* Add Barista Form */}
        {addingBarista ? (
          <motion.form
            onSubmit={handleAddBarista}
            className="bg-white rounded-xl border border-gray-200 mb-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                    <UserPlus className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">Add New Barista</h2>
                    <p className="text-sm text-gray-500">Create a new staff account</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAddingBarista(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>
            </div>
            
            <div className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Username *
                  </label>
                  <input
                    type="text"
                    value={newBarista.username}
                    onChange={(e) => setNewBarista({ ...newBarista, username: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm"
                    placeholder="Enter username"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                    <Mail className="w-4 h-4" />
                    Email *
                  </label>
                  <input
                    type="email"
                    value={newBarista.email}
                    onChange={(e) => setNewBarista({ ...newBarista, email: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm"
                    placeholder="Enter email address"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                    <Phone className="w-4 h-4" />
                    Phone Number *
                  </label>
                  <input
                    type="text"
                    value={newBarista.phno}
                    onChange={(e) => setNewBarista({ ...newBarista, phno: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm"
                    placeholder="Enter phone number"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                    <Lock className="w-4 h-4" />
                    Password *
                  </label>
                  <input
                    type="password"
                    value={newBarista.password}
                    onChange={(e) => setNewBarista({ ...newBarista, password: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm"
                    placeholder="Min. 6 characters"
                    required
                    minLength={6}
                  />
                </div>
              </div>
              
              <div className="flex flex-col sm:flex-row justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setAddingBarista(false)}
                  className="px-5 py-2.5 rounded-lg bg-white border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium transition-colors flex items-center justify-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  <span>Add Barista</span>
                </button>
              </div>
            </div>
          </motion.form>
        ) : (
          <div className="mb-6">
            <button
              onClick={() => setAddingBarista(true)}
              className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium transition-colors flex items-center gap-2"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add New Barista</span>
            </button>
          </div>
        )}

        {/* Barista List */}
        <motion.div
          className="bg-white rounded-xl border border-gray-200"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                  <ChefHat className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Staff Members</h2>
                  <p className="text-sm text-gray-500">{baristas.length} total</p>
                </div>
              </div>
            </div>
          </div>
          <div className="p-6">
            {baristas.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Users className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">
                  No staff members yet
                </h3>
                <p className="text-sm text-gray-600 mb-6">
                  Add your first barista to get started
                </p>
                <button
                  onClick={() => setAddingBarista(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Add First Barista</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {baristas.map((barista, index) => (
                  <motion.div
                    key={barista._id}
                    className="bg-gray-50 rounded-lg p-4 border border-gray-200 hover:border-blue-300 hover:shadow-md transition-all"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(index * 0.05, 0.3) }}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-lg">
                          {barista.username.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <h3 className="text-base font-bold text-gray-900">
                            {barista.username}
                          </h3>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-white border border-gray-200 text-xs font-medium rounded-md text-gray-600 mt-1">
                            <Shield className="w-3 h-3" />
                            {barista.role}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => openDeleteModal(barista._id)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete barista"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm">
                        <Mail className="w-4 h-4 text-gray-400 flex-shrink-0" />
                        <span className="text-gray-700 truncate">{barista.email}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="w-4 h-4 text-gray-400 flex-shrink-0" />
                        <span className="text-gray-700">{barista.phno}</span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Delete Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white w-full max-w-md rounded-xl shadow-xl border border-gray-200"
          >
            <div className="p-6">
              <div className="flex items-start gap-4 mb-6">
                <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-gray-900 mb-2">Delete Barista Account</h3>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    Are you sure you want to delete this barista account? This action cannot be undone.
                  </p>
                </div>
              </div>
              
              <div className="flex flex-col-reverse sm:flex-row gap-3">
                <button
                  onClick={() => {
                    setShowConfirmModal(false);
                    setBaristaToDelete(null);
                  }}
                  className="flex-1 px-4 py-2.5 bg-white border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteBarista}
                  className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
