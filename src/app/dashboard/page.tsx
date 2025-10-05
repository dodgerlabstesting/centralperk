'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { 
  Menu as MenuIcon, 
  UserPlus, 
  Package, 
  Clock, 
  CheckCircle2, 
  DollarSign,
  Coffee,
  TrendingUp,
  BarChart3,
  UserStar,
  User2
} from 'lucide-react';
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
      case 'pending': return 'bg-yellow-50 text-yellow-700 border-yellow-200';
      case 'delivered': return 'bg-green-50 text-green-700 border-green-200';
      case 'ready': return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'payment_verification_pending': 
        return 'bg-red-50 text-red-700 border-red-200';
      default: 
        return 'bg-gray-50 text-gray-700 border-gray-200';
  }
};

  const getStatusIcon = (status: Order['status']) => {
    switch (status) {
      case 'pending': return <Clock className="w-3.5 h-3.5" />;
      case 'ready': return <CheckCircle2 className="w-3.5 h-3.5" />;
      case 'delivered': return <Package className="w-3.5 h-3.5" />;
      case 'payment_verification_pending': return <DollarSign className="w-3.5 h-3.5" />;
      default: return <Package className="w-3.5 h-3.5" />;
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
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 sticky top-0 z-50">
          <div className="px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                  <User2 className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h1 className="text-xl md:text-2xl font-bold text-gray-900">Admin Dashboard</h1>
                  <p className="text-sm text-gray-600 hidden sm:block">Manage orders and analytics</p>
                </div>
                </div>
              <button
                type="button"
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
                aria-label="Menu"
              >
                <MenuIcon className="w-5 h-5 text-gray-700" />
              </button>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="px-4 sm:px-6 lg:px-8">
            <div className="flex gap-1 border-b border-gray-200">
              <button
                onClick={() => setSelectedTab('orders')}
                className={`px-4 py-3 font-medium text-sm transition-all relative flex items-center gap-2 ${
                  selectedTab === 'orders'
                    ? 'text-blue-600'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Package className="w-4 h-4" />
                Orders
                {selectedTab === 'orders' && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />
                )}
              </button>
              <button
                onClick={() => setSelectedTab('analytics')}
                className={`px-4 py-3 font-medium text-sm transition-all relative flex items-center gap-2 ${
                  selectedTab === 'analytics'
                    ? 'text-blue-600'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                Analytics
                {selectedTab === 'analytics' && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />
                )}
              </button>
            </div>
          </div>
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
          isAdmin={true}
        />

        <div className="px-4 sm:px-6 lg:px-8 py-6">

          {selectedTab === 'orders' ? (
            <>
              {/* Quick Stats */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6"
              >
                {[
                  { label: 'Total Orders', value: todayOrders, icon: Package, color: 'bg-blue-600' },
                  { label: 'Pending', value: pendingOrders, icon: Clock, color: 'bg-yellow-500' },
                  { label: 'Completed', value: completedOrders, icon: CheckCircle2, color: 'bg-green-600' },
                  { label: 'Revenue', value: `₹${totalRevenue.toFixed(0)}`, icon: DollarSign, color: 'bg-purple-600' }
                ].map((stat, index) => {
                  const IconComponent = stat.icon;
                  return (
                    <motion.div
                      key={stat.label}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`${stat.color} w-10 h-10 rounded-lg flex items-center justify-center text-white flex-shrink-0`}>
                          <IconComponent className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-xl md:text-2xl font-bold text-gray-900">{stat.value}</div>
                          <div className="text-gray-600 text-xs md:text-sm">{stat.label}</div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </motion.div>

              {/* Orders List */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white border border-gray-200 rounded-lg overflow-hidden"
              >
                <div className="p-4 md:p-6 border-b border-gray-200 bg-gray-50">
                  <h2 className="text-lg md:text-xl font-bold text-gray-900">Orders History</h2>
                  <p className="text-sm text-gray-600 mt-1">View and manage all orders</p>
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
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: Math.min(index * 0.03, 0.3) }}
                      className="p-4 md:p-6 hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex flex-col gap-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <h3 className="text-base md:text-lg font-bold text-gray-900 mb-2">
                              Order #{order.id}
                            </h3>
                            <div className="space-y-1">
                              <p className="text-sm text-gray-600">
                                <span className="font-medium text-gray-900">Customer:</span> {order.customerName}
                              </p>
                              <p className="text-sm text-gray-600">
                                <span className="font-medium text-gray-900">Time:</span> {order.time}
                              </p>
                              {order.date && (
                                <p className="text-sm text-gray-600">
                                  <span className="font-medium text-gray-900">Date:</span> {order.date}
                                </p>
                              )}
                            </div>
                          </div>
                          <span className={`px-2.5 py-1 rounded-md text-xs font-medium border whitespace-nowrap flex items-center gap-1 ${getStatusColor(order.status)}`}>
                            {getStatusIcon(order.status)}
                            <span>{getStatusLabel(order.status)}</span>
                          </span>
                        </div>
                        
                        <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                          <p className="text-sm font-medium text-gray-900 mb-2">Order Items:</p>
                          <ul className="space-y-1">
                            {order.items.map((item, idx) => {
                              if (typeof item === 'string') {
                                return (
                                  <li key={idx} className="text-sm text-gray-700 flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 bg-blue-600 rounded-full"></span>
                                    {item} <span className="text-xs text-gray-500">(×1)</span>
                                  </li>
                                );
                              } else {
                                return (
                                  <li key={idx} className="text-sm text-gray-700 flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 bg-blue-600 rounded-full"></span>
                                    {item.name} <span className="text-xs text-gray-500">(×{item.quantity})</span>
                                  </li>
                                );
                              }
                            })}
                          </ul>
                        </div>
                        
                        <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                          <p className="text-base md:text-lg font-bold text-blue-600">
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
              className="grid md:grid-cols-2 gap-6"
            >
              {/* Popular Items */}
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="w-5 h-5 text-blue-600" />
                  <h3 className="text-lg md:text-xl font-bold text-gray-900">Popular Items Today</h3>
                </div>
                <div className="space-y-3">
                  {[
                    { name: 'Central Perk Signature Blend', orders: 15 },
                    { name: 'Joey\'s Meatball Sub', orders: 8 },
                    { name: 'Rachel\'s Vanilla Latte', orders: 12 },
                    { name: 'The Cheesecake', orders: 6 }
                  ].map((item, index) => (
                    <div key={item.name} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100 hover:border-blue-200 transition-colors">
                      <div className="flex items-center gap-3 min-w-0">
                        <Coffee className="w-4 h-4 text-gray-600 flex-shrink-0" />
                        <span className="font-medium text-gray-900 text-sm truncate">{item.name}</span>
                      </div>
                      <span className="bg-blue-100 text-blue-700 px-2.5 py-1 rounded-md text-xs font-bold whitespace-nowrap ml-2 flex items-center gap-1">
                        <Package className="w-3 h-3" />
                        {item.orders}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Performance Metrics */}
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <div className="flex items-center gap-2 mb-4">
                  <BarChart3 className="w-5 h-5 text-blue-600" />
                  <h3 className="text-lg md:text-xl font-bold text-gray-900">Today&apos;s Performance</h3>
                </div>
                <div className="space-y-5">
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm text-gray-600">Order Completion Rate</span>
                      <span className="font-bold text-green-600 text-sm">87%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2.5">
                      <div className="bg-green-600 h-2.5 rounded-full transition-all" style={{ width: '87%' }}></div>
                    </div>
                  </div>
                  
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm text-gray-600">Average Preparation Time</span>
                      <span className="font-bold text-blue-600 text-sm">12 min</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2.5">
                      <div className="bg-blue-600 h-2.5 rounded-full transition-all" style={{ width: '75%' }}></div>
                    </div>
                  </div>
                  
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm text-gray-600">Customer Satisfaction</span>
                      <span className="font-bold text-purple-600 text-sm">4.8/5</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2.5">
                      <div className="bg-purple-600 h-2.5 rounded-full transition-all" style={{ width: '96%' }}></div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Footer Message */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-center mt-8 p-6 bg-white border border-gray-200 rounded-lg"
          >
            <div className="flex items-center justify-center gap-2 mb-2">
              <Coffee className="w-5 h-5 text-blue-600" />
              <p className="text-base md:text-lg text-gray-700">
                &ldquo;We were on a break... from serving amazing coffee!&rdquo;
              </p>
            </div>
            <p className="text-blue-600 font-medium text-sm">Keep up the great work!</p>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
