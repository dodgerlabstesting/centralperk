'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { LogOut, UserPlus, Trash2, Menu as MenuIcon } from 'lucide-react';
import Sidebar from '../../components/Sidebar';

interface OrderItem {
  name: string;
  quantity: number;
}
interface Order {
  id: string;
  customerName: string;
  phno: string;
  items: OrderItem[];
  total: number;
  status: 'pending' | 'ready' | 'delivered' | 'payment_verification_pending';
  time: string;
  date?: string;
  _id?: any;
}

// Helper to convert "10:30 AM" to a Date object for sorting
function parseTime(ts: string) {
  const [time, modifier] = ts.split(' ');
  let [hours, minutes] = time.split(':').map(Number);
  if (modifier === 'PM' && hours !== 12) hours += 12;
  if (modifier === 'AM' && hours === 12) hours = 0;
  return new Date(2000, 0, 1, hours, minutes);
}

// Add the parseDateTime function at the top
function parseDateTime(date: string, time: string) {
  try {
    if (!date) return new Date(0);
    
    const [month, day, year] = date.split('/').map(Number);
    const [timeStr, modifier] = time.split(' ');
    let [hours, minutes] = timeStr.split(':').map(Number);
    
    if (modifier === 'PM' && hours !== 12) hours += 12;
    if (modifier === 'AM' && hours === 12) hours = 0;
    
    return new Date(year, month - 1, day, hours, minutes);
  } catch (error) {
    console.error('Error parsing date/time:', error);
    return new Date(0);
  }
}

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [role, setRole] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedTab, setSelectedTab] = useState<'orders' | 'analytics'>('orders');
  const [prevOrderIds, setPrevOrderIds] = useState<string[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let interval: NodeJS.Timeout;
    let mounted = true;

    async function checkAuthAndFetchOrders() {
      const res = await fetch('/api/check-auth');
      const data = await res.json();
      if (data.success) {
        setAuthorized(true);
        setRole(data.role);
        if (data.role === 'barista') {
          router.replace('/barista-dashboard');
        } else {
          // Only fetch orders if admin (initial fetch)
          const ordersRes = await fetch('/api/get-orders');
          const ordersData = await ordersRes.json();
          if (mounted) {
            setOrders(ordersData.orders || []);
            setPrevOrderIds((ordersData.orders || []).map((o: any) => o.id));
          }
          // Start polling only after auth
          interval = setInterval(async () => {
            const ordersRes = await fetch('/api/get-orders');
            const ordersData = await ordersRes.json();
            setOrders((prevOrders) => {
              const newOrderIds = (ordersData.orders || []).map((o: any) => o.id);
              setPrevOrderIds(newOrderIds);
              return ordersData.orders || [];
            });
          }, 60000);
        }
      } else {
        router.replace('/login');
      }
      setLoading(false);
    }
    checkAuthAndFetchOrders();

    return () => {
      mounted = false;
      if (interval) clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  const updateOrderStatus = (orderId: string, newStatus: Order['status']) => {
    setOrders(prevOrders =>
      prevOrders.map(order =>
        order.id === orderId ? { ...order, status: newStatus } : order
      )
    );
  };

  const getStatusColor = (status: Order['status']) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'delivered': return 'bg-green-100 text-green-800 border-green-200';
      case 'ready': return 'bg-gray-100 text-gray-800 border-gray-200';
      case 'payment_verification_pending': 
        return 'bg-red-100 text-red-800 border-red-200 hover:bg-red-200 transition-colors animate-pulse';
      default: 
        return 'bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-200 transition-colors';
  }
};

  const getStatusIcon = (status: Order['status']) => {
    switch (status) {
      case 'pending': return '⏳';
      case 'ready': return '✅';
      case 'delivered': return '🎉';
      case 'payment_verification_pending': return '💳';
    default: return '📋';
    }
  };
  const getStatusLabel = (status: Order['status']) => {
  switch (status) {
    case 'payment_verification_pending': 
      return 'Verification Pending';
    case 'pending': 
      return 'Pending';
    case 'ready': 
      return 'Ready';
    case 'delivered': 
      return 'Delivered';
    default: 
      return (status as string).replace(/_/g, ' ').replace(/\b\w/g, c=> c.toUpperCase());
  }
};

  const totalRevenue = orders.reduce((sum, order) => sum + order.total, 0);
  const todayOrders = orders.length;
  const pendingOrders = orders.filter(order => order.status === 'pending').length;
  const completedOrders = orders.filter(order => order.status === 'delivered').length;

  async function handleLogout() {
    await fetch('/api/logout', { method: 'POST' });
    router.replace('/login');
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (!authorized || role === 'barista') return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        {/* Sidebar Toggle */}
        <div className="flex justify-end px-4 pt-4 absolute top-0 right-0 left-0 z-50 pointer-events-none">
          <button
            type="button"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="bg-orange-500 text-white p-2 rounded-xl hover:bg-orange-600 transition flex items-center pointer-events-auto"
            aria-label="Menu"
          >
            <MenuIcon className="w-5 h-5" />
          </button>
        </div>

        <Sidebar 
          isOpen={isSidebarOpen} 
          onClose={() => setIsSidebarOpen(false)}
          items={[
            { 
              label: 'Manage Baristas', 
              icon: <UserPlus className="w-5 h-5" />, 
              onClick: () => router.push('/barista-management') 
            }
          ]}
          onLogout={handleLogout}
          isAdmin={true} // Add this line to enable admin features in sidebar
        />

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-4xl md:text-6xl font-bold text-orange-800 mb-4 pt-14">
            Admin Dashboard
          </h1>
          <p className="text-xl text-gray-600">
            Managing Central Perk, one order at a time
          </p>
        </motion.div>

        {/* Tab Navigation */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex justify-center mb-8"
        >
          <div className="bg-white rounded-lg p-1 shadow-lg">
            <button
              onClick={() => setSelectedTab('orders')}
              className={`px-6 py-3 rounded-md font-semibold transition-all duration-300 ${
                selectedTab === 'orders'
                  ? 'bg-orange-500 text-white shadow-md'
                  : 'text-orange-500 hover:bg-orange-50'
              }`}
            >
              📋 Orders
            </button>
            <button
              onClick={() => setSelectedTab('analytics')}
              className={`px-6 py-3 rounded-md font-semibold transition-all duration-300 ${
                selectedTab === 'analytics'
                  ? 'bg-orange-500 text-white shadow-md'
                  : 'text-orange-500 hover:bg-orange-50'
              }`}
            >
              📊 Analytics
            </button>
          </div>
        </motion.div>

        {selectedTab === 'orders' ? (
          <>
            {/* Quick Stats */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8"
            >
              {[
                { label: 'Total Orders', value: todayOrders, icon: '📦', color: 'bg-blue-500' },
                { label: 'Pending', value: pendingOrders, icon: '⏳', color: 'bg-yellow-500' },
                { label: 'Completed', value: completedOrders, icon: '✅', color: 'bg-green-500' },
                { label: 'Revenue', value: `₹${totalRevenue.toFixed(2)}`, icon: '💰', color: 'bg-purple-500' }
              ].map((stat, index) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-white rounded-xl p-6 shadow-lg text-center"
                >
                  <div className={`${stat.color} w-12 h-12 rounded-full flex items-center justify-center text-white text-xl mx-auto mb-3`}>
                    {stat.icon}
                  </div>
                  <div className="text-2xl font-bold text-gray-800 mb-1">{stat.value}</div>
                  <div className="text-gray-600 text-sm">{stat.label}</div>
                </motion.div>
              ))}
            </motion.div>

            {/* Orders List */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl shadow-lg overflow-hidden"
            >
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-2xl font-bold text-gray-800">Orders History</h2>
              </div>
              
              <div className="divide-y divide-gray-200">
                {[...orders]
                  .sort((a, b) => {
                    const dateTimeA = parseDateTime(a.date || '', a.time);
                    const dateTimeB = parseDateTime(b.date || '', b.time);
                    return dateTimeB.getTime() - dateTimeA.getTime();
                  })
                  .map((order, index) => (
                  <motion.div
                    key={order.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="p-6 hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-4 mb-2">
                          <h3 className="text-lg font-semibold text-gray-800">
                            Order #{order.id}
                          </h3>
                          <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(order.status)}`}>
                            {getStatusIcon(order.status)} {getStatusLabel(order.status)}
                          </span>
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
                          Total: ₹{order.total.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </>
        ) : (
          /* Analytics Tab */
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid md:grid-cols-2 gap-8"
          >
            {/* Popular Items */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="text-2xl font-bold text-gray-800 mb-6">Popular Items Today</h3>
              <div className="space-y-4">
                {[
                  { name: 'Central Perk Signature Blend', orders: 15, icon: '☕' },
                  { name: 'Joey\'s Meatball Sub', orders: 8, icon: '🥪' },
                  { name: 'Rachel\'s Vanilla Latte', orders: 12, icon: '☕' },
                  { name: 'The Cheesecake', orders: 6, icon: '🍰' }
                ].map((item, index) => (
                  <div key={item.name} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{item.icon}</span>
                      <span className="font-medium text-gray-800">{item.name}</span>
                    </div>
                    <span className="bg-orange-100 text-orange-600 px-3 py-1 rounded-full text-sm font-bold">
                      {item.orders} orders
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Performance Metrics */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="text-2xl font-bold text-gray-800 mb-6">Today&apos;s Performance</h3>
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-gray-600">Order Completion Rate</span>
                    <span className="font-bold text-green-600">87%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div className="bg-green-500 h-3 rounded-full" style={{ width: '87%' }}></div>
                  </div>
                </div>
                
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-gray-600">Average Preparation Time</span>
                    <span className="font-bold text-blue-600">12 min</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div className="bg-blue-500 h-3 rounded-full" style={{ width: '75%' }}></div>
                  </div>
                </div>
                
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-gray-600">Customer Satisfaction</span>
                    <span className="font-bold text-purple-600">4.8/5</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div className="bg-purple-500 h-3 rounded-full" style={{ width: '96%' }}></div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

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
