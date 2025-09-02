'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { UserPlus, Trash2, ArrowLeft } from 'lucide-react';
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
  const [isLoading, setIsLoading] = useState(true);
  const [baristas, setBaristas] = useState<Barista[]>([]);
  const [addingBarista, setAddingBarista] = useState(false);
  const [newBarista, setNewBarista] = useState({ 
    username: '', 
    password: '', 
    email: '', 
    phno: '' 
  });
  const router = useRouter();

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch('/api/baristas');
        const data = await res.json();
        setBaristas(data.users || []);
      } catch (error) {
        console.error('Failed to fetch baristas:', error);
        router.push('/dashboard');
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();
  }, [router]);

  const handleAddBarista = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/baristas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newBarista),
      });
      
      if (!res.ok) throw new Error('Failed to add barista');
      
      const data = await res.json();
      if (data.success) {
        setBaristas(prev => [
          ...prev,
          {
            _id: data.userId,
            username: newBarista.username,
            email: newBarista.email,
            phno: newBarista.phno,
            role: 'barista'
          }
        ]);
        setNewBarista({ username: '', password: '', email: '', phno: '' });
        setAddingBarista(false);
      }
    } catch (error) {
      console.error('Failed to add barista:', error);
    }
  };

  if (isLoading) {
    return <LoadingSpinner message="Loading baristas..." />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 pb-20">
      {/* Header */}
      <div className="px-4 py-6">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2">
            <button
              onClick={() => router.back()}
              className="p-2 rounded-full bg-white shadow-md hover:shadow-lg transition"
              aria-label="Go back"
            >
              <ArrowLeft className="w-5 h-5 text-orange-500" />
            </button>
            <h1 className="text-3xl font-bold text-orange-800">
              Barista Management
            </h1>
          </div>
        </div>

        {/* Add Barista Form */}
        {addingBarista ? (
          <motion.form
            onSubmit={handleAddBarista}
            className="bg-white p-6 rounded-3xl shadow-md mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              Add New Barista
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Username
                </label>
                <input
                  type="text"
                  value={newBarista.username}
                  onChange={(e) => setNewBarista({ ...newBarista, username: e.target.value })}
                  className="w-full p-3 rounded-2xl border-2 border-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-500 transition"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={newBarista.email}
                  onChange={(e) => setNewBarista({ ...newBarista, email: e.target.value })}
                  className="w-full p-3 rounded-2xl border-2 border-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-500 transition"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={newBarista.phno}
                  onChange={(e) => setNewBarista({ ...newBarista, phno: e.target.value })}
                  className="w-full p-3 rounded-2xl border-2 border-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-500 transition"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  value={newBarista.password}
                  onChange={(e) => setNewBarista({ ...newBarista, password: e.target.value })}
                  className="w-full p-3 rounded-2xl border-2 border-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-500 transition"
                  required
                />
              </div>
            </div>
            <div className="flex justify-end gap-4">
              <button
                type="button"
                onClick={() => setAddingBarista(false)}
                className="px-4 py-2 rounded-2xl bg-gray-200 text-gray-700 font-semibold transition-all duration-300 hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-2xl bg-orange-500 text-white font-semibold transition-all duration-300 hover:bg-orange-600 flex items-center gap-2"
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
              className="px-4 py-2 rounded-2xl bg-orange-500 text-white font-semibold transition-all duration-300 hover:bg-orange-600 flex items-center gap-2"
            >
              <UserPlus className="w-5 h-5" />
              Add New Barista
            </button>
          </div>
        )}

        {/* Barista List - Table */}
        <motion.div
          className="bg-white rounded-3xl shadow-md overflow-hidden"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="px-6 py-4 border-b border-gray-100">
            <h2 className="text-lg font-semibold text-gray-800">
              Current Baristas
            </h2>
          </div>
          <div className="p-6">
            {baristas.length === 0 ? (
              <div className="text-center py-16">
                <h3 className="text-xl font-bold text-gray-700 mb-2">
                  No baristas found
                </h3>
                <p className="text-gray-500 text-sm">
                  Add new baristas using the form above
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-100">
                      <th className="pb-3 text-left text-sm font-semibold text-gray-600">
                        Username
                      </th>
                      <th className="pb-3 text-left text-sm font-semibold text-gray-600">
                        Email
                      </th>
                      <th className="pb-3 text-left text-sm font-semibold text-gray-600">
                        Phone
                      </th>
                      <th className="pb-3 text-left text-sm font-semibold text-gray-600">
                        Role
                      </th>
                      <th className="pb-3 text-right text-sm font-semibold text-gray-600">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {baristas.map((barista) => (
                      <tr 
                        key={barista._id}
                        className="hover:bg-orange-50/50 transition-colors"
                      >
                        <td className="py-3 text-sm font-medium text-gray-800">
                          {barista.username}
                        </td>
                        <td className="py-3 text-sm text-gray-600">
                          {barista.email}
                        </td>
                        <td className="py-3 text-sm text-gray-600">
                          {barista.phno}
                        </td>
                        <td className="py-3">
                          <span className="text-xs font-medium px-2 py-1 bg-orange-100 text-orange-600 rounded-full">
                            {barista.role}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <button
                            onClick={async () => {
                              if (confirm('Are you sure you want to delete this barista?')) {
                                try {
                                  const res = await fetch(`/api/baristas/${barista._id}`, {
                                    method: 'DELETE',
                                  });
                                  
                                  if (!res.ok) throw new Error('Failed to delete barista');
                                  
                                  setBaristas(prev => prev.filter(b => b._id !== barista._id));
                                } catch (error) {
                                  console.error('Failed to delete barista:', error);
                                }
                              }
                            }}
                            className="p-1 text-gray-400 hover:text-red-500 transition-colors rounded-lg hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}