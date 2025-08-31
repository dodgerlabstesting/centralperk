'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { LogOut } from 'lucide-react';

// Updated Order type to support quantity
interface OrderItem {
  name: string;
  quantity: number;
}
interface Order {
  id: string;
  customerName: string;
  items: (string | OrderItem)[];
  total: number;
  status: 'pending' | 'ready' | 'delivered';
  time: string;
  date?: string;
}

const mockOrders: Order[] = [
  {
    id: '001',
    customerName: 'Ross Geller',
    items: [
      { name: 'Central Perk Signature Blend', quantity: 1 },
      { name: "Monica's Perfect Croissant", quantity: 2 }
    ],
    total: 8.48,
    status: 'pending',
    time: '10:30 AM',
    date: '2023-10-01',
  },
  {
    id: '002',
    customerName: 'Rachel Green',
    items: [
      { name: "Rachel's Vanilla Latte", quantity: 1 },
      { name: 'The Cheesecake', quantity: 1 }
    ],
    total: 12.48,
    status: 'pending',
    time: '10:25 AM',
    date: '2023-10-01',
  },
  {
    id: '003',
    customerName: 'Joey Tribbiani',
    items: [
      { name: "Joey's Meatball Sub", quantity: 2 },
      { name: "Marcel's Banana Bread", quantity: 1 },
      { name: 'Central Perk Signature Blend', quantity: 1 }
    ],
    total: 17.97,
    status: 'ready',
    time: '10:15 AM',
    date: '2023-09-30',
  },
  {
    id: '004',
    customerName: 'Chandler Bing',
    items: [
      { name: "Chandler's Could-I-BE Grilled Cheese", quantity: 1 },
      { name: "Gunther's Special Espresso", quantity: 1 }
    ],
    total: 10.48,
    status: 'delivered',
    time: '10:00 AM',
    date: '2023-09-29'
  }
];

export default function BaristaDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [orders, setOrders] = useState<Order[]>(mockOrders);
  const [selectedTab, setSelectedTab] = useState<'pending' | 'delivered'>('pending');
  const router = useRouter();

  useEffect(() => {
    async function checkAuth() {
      const res = await fetch('/api/check-auth');
      const data = await res.json();
      if (data.success && data.role === 'barista') {
        setAuthorized(true);
      } else {
        router.replace('/login');
      }
      setLoading(false);
    }
    checkAuth();
  }, [router]);

  const updateOrderStatus = (orderId: string, newStatus: Order['status']) => {
    setOrders(prevOrders =>
      prevOrders.map(order =>
        order.id === orderId ? { ...order, status: newStatus } : order
      )
    );
  };

  async function handleLogout() {
    await fetch('/api/logout', { method: 'POST' });
    router.replace('/login');
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (!authorized) return null;

  // Helper to convert "10:30 AM" to a Date object for sorting
  function parseTime(ts: string) {
    const [time, modifier] = ts.split(' ');
    let [hours, minutes] = time.split(':').map(Number);
    if (modifier === 'PM' && hours !== 12) hours += 12;
    if (modifier === 'AM' && hours === 12) hours = 0;
    return new Date(2000, 0, 1, hours, minutes);
  }

  const pendingOrders = orders
    .filter(order => order.status !== 'delivered')
    .sort((a, b) => parseTime(a.time).getTime() - parseTime(b.time).getTime());

  const deliveredOrders = orders
    .filter(order => order.status === 'delivered')
    .sort((a, b) => parseTime(a.time).getTime() - parseTime(b.time).getTime());

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        {/* Logout Button */}
        <button
          onClick={handleLogout}
          className="absolute top-1 right-4 flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-xl font-semibold hover:bg-red-700 transition z-50"
        >
          <LogOut className="w-5 h-5" />
          Logout
        </button>
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-4xl md:text-6xl font-bold text-orange-800 mb-4 pt-14">
            Barista Dashboard
          </h1>
        </motion.div>
        {/* Tab Navigation */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex justify-center mb-8"
        >
          <div className="bg-white rounded-lg p-1 shadow-lg flex gap-2">
            <button
              onClick={() => setSelectedTab('pending')}
              className={`px-6 py-3 rounded-md font-semibold transition-all duration-300 ${
                selectedTab === 'pending'
                  ? 'bg-orange-500 text-white shadow-md'
                  : 'text-orange-500 hover:bg-orange-50'
              }`}
            >
              Pending Orders
            </button>
            <button
              onClick={() => setSelectedTab('delivered')}
              className={`px-6 py-3 rounded-md font-semibold transition-all duration-300 ${
                selectedTab === 'delivered'
                  ? 'bg-orange-500 text-white shadow-md'
                  : 'text-orange-500 hover:bg-orange-50'
              }`}
            >
              Delivered Orders
            </button>
          </div>
        </motion.div>
        {/* Orders List */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-lg overflow-hidden"
        >
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-2xl font-bold text-gray-800">
              {selectedTab === 'pending' ? 'Active Orders' : 'Delivered Orders'}
            </h2>
          </div>
          <div className="divide-y divide-gray-200">
            {(selectedTab === 'pending' ? pendingOrders : deliveredOrders).map((order, index) => (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="p-6 hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-end justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-4 mb-2">
                      <h3 className="text-lg font-semibold text-gray-800">
                        Order #{order.id}
                      </h3>
                    </div>
                    <p className="text-gray-600 mb-1">
                      <strong>Customer:</strong> {order.customerName}
                    </p>
                    <p className="text-gray-600 mb-1">
                      <strong>Time:</strong> {order.time}
                    </p>
                    {order.date && (
                      <p className="text-gray-600 mb-1">
                        <strong>Date:</strong> {order.date}
                      </p>
                    )}
                    <div className="mb-3">
                      <strong className="text-gray-600">Items:</strong>
                      <ul className="mt-1 ml-4 list-disc">
                        {order.items.map((item, idx) => {
                          if (typeof item === 'string') {
                            return (
                              <li key={idx} className="text-gray-700">
                                {item} <span className="text-xs text-gray-500">(x1)</span>
                              </li>
                            );
                          } else {
                            return (
                              <li key={idx} className="text-gray-700">
                                {item.name} <span className="text-xs text-gray-500">(x{item.quantity})</span>
                              </li>
                            );
                          }
                        })}
                      </ul>
                    </div>
                    <p className="text-lg font-bold text-orange-600">
                      Total: ${order.total.toFixed(2)}
                    </p>
                  </div>
                  {/* Status Action Buttons */}
                  {selectedTab === 'pending' && (
                    <div className="flex gap-2">
                      {order.status === 'pending' && (
                        <button
                          onClick={() => updateOrderStatus(order.id, 'ready')}
                          className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors"
                        >
                          Mark Ready
                        </button>
                      )}
                      {order.status === 'ready' && (
                        <button
                          onClick={() => updateOrderStatus(order.id, 'delivered')}
                          className="bg-purple-500 hover:bg-purple-600 text-white px-4 py-2 rounded-lg transition-colors"
                        >
                          Mark Delivered
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
        {/* Fun Quote for Staff */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="text-center mt-12 p-8 bg-white/50 rounded-2xl"
        >
          <p className="text-xl italic text-orange-800 mb-2">
            &ldquo;We were on a break... from serving amazing coffee!&rdquo;
          </p>
          <p className="text-orange-600 font-medium">Keep up the great work! ☕</p>
        </motion.div>
      </div>
    </div>
  );
}
