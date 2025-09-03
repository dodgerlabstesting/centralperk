"use client";
import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { LogOut, Loader2, Search, X } from "lucide-react";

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
  status: 'payment_verification_pending' | 'pending' | 'ready' | 'delivered';
  time: string;
  date?: string;
  _id?: any;
}

export default function BaristaDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedTab, setSelectedTab] = useState<'pending' | 'delivered'>('pending');
  const [loadingOrderId, setLoadingOrderId] = useState<string | null>(null);
  const [prevOrderIds, setPrevOrderIds] = useState<string[]>([]);
  
  // Search state
  const [searchId, setSearchId] = useState('');
  
  const router = useRouter();

  useEffect(() => {
    let interval: NodeJS.Timeout;
    let mounted = true;
    let prevIds: string[] = [];

    async function checkAuthAndFetchOrders() {
      const res = await fetch('/api/check-auth');
      const data = await res.json();
      if (data.success && data.role === 'barista') {
        setAuthorized(true);
        // Initial fetch
        const ordersRes = await fetch('/api/get-orders');
        const ordersData = await ordersRes.json();
        const initialOrders = ordersData.orders || [];
        if (mounted) {
          setOrders(initialOrders);
          const ids = initialOrders.map((o: any) => o.id);
          setPrevOrderIds(ids);
          prevIds = [...ids];
        }
        // Start polling only after auth
        interval = setInterval(async () => {
          const ordersRes = await fetch('/api/get-barista-orders');
          const ordersData = await ordersRes.json();
          const newOrders = ordersData.orders || [];
          const newOrderIds = newOrders.map((o: any) => o.id);

          // Only trigger sound if there are strictly more new orders than before
          const prevIdsSet = new Set(prevIds);
          const newOnes = newOrderIds.filter((id: string) => !prevIdsSet.has(id));
          if (newOnes.length > 0 && newOrderIds.length > prevIds.length) {
            const audio = new Audio('/notification.mp3');
            audio.play();
          }
          setOrders(newOrders);
          setPrevOrderIds(newOrderIds);
          prevIds = [...newOrderIds];
        }, 60000);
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
  }, [router]);

  function compareDateTime(a: Order, b: Order) {
    // Compare dates first
    const [monthA, dayA, yearA] = (a.date || '').split('/').map(Number);
    const [monthB, dayB, yearB] = (b.date || '').split('/').map(Number);
    
    // Compare years
    if (yearA !== yearB) return yearA - yearB;
    // Compare months
    if (monthA !== monthB) return monthA - monthB;
    // Compare days
    if (dayA !== dayB) return dayA - dayB;
    
    // If dates are equal, compare times
    const [timeStrA, modifierA] = a.time.split(' ');
    const [timeStrB, modifierB] = b.time.split(' ');
    let [hoursA, minutesA] = timeStrA.split(':').map(Number);
    let [hoursB, minutesB] = timeStrB.split(':').map(Number);
    
    // AM comes before PM
    if (modifierA !== modifierB) {
      return modifierA === 'AM' ? -1 : 1;
    }
    
    // Convert to 24-hour format within the same period (AM or PM)
    if (modifierA === 'PM' && hoursA !== 12) hoursA += 12;
    if (modifierA === 'AM' && hoursA === 12) hoursA = 0;
    if (modifierB === 'PM' && hoursB !== 12) hoursB += 12;
    if (modifierB === 'AM' && hoursB === 12) hoursB = 0;
    
    // Compare hours
    if (hoursA !== hoursB) return hoursA - hoursB;
    // Compare minutes
    return minutesA - minutesB;
  }

  // Filter orders by tab (pending/delivered)
  const pendingOrders = orders
    .filter(order => order.status !== 'delivered')
    .sort((a, b) => compareDateTime(b, a));

  const deliveredOrders = orders
    .filter(order => order.status === 'delivered')
    .sort(compareDateTime);

  // Apply search filter to the selected tab's orders
  // Apply search filter to the selected tab's orders
  const filteredOrders = useMemo(() => {
    const baseOrders = selectedTab === 'pending' ? pendingOrders : deliveredOrders;
    
    if (!searchId.trim()) {
      return baseOrders;
    }
    
    return baseOrders.filter(order => 
      // Convert order.id to string for comparison with search term
      order.id.toString().includes(searchId.trim())
    );
  }, [selectedTab, pendingOrders, deliveredOrders, searchId]);

  const updateOrderStatus = async (orderId: string, newStatus: Order['status']) => {
    setLoadingOrderId(orderId);
    // Update in DB
    await fetch('/api/update-order-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: orderId, status: newStatus }),
    });
    // Update in UI
    setOrders(prevOrders =>
      prevOrders.map(order =>
        order.id === orderId ? { ...order, status: newStatus } : order
      )
    );
    setLoadingOrderId(null);
  };

  const getButtonConfig = (status: Order['status']) => {
    switch (status) {
      case 'payment_verification_pending':
        return {
          text: 'Verify Payment',
          nextStatus: 'pending' as const,
          className: 'bg-green-500 hover:bg-green-600'
        };
      case 'pending':
        return {
          text: 'Mark Ready',
          nextStatus: 'ready' as const,
          className: 'bg-blue-500 hover:bg-blue-600'
        };
      case 'ready':
        return {
          text: 'Mark Delivered',
          nextStatus: 'delivered' as const,
          className: 'bg-purple-500 hover:bg-purple-600'
        };
      default:
        return null;
    }
  };

  const clearSearch = () => {
    setSearchId('');
  };

  async function handleLogout() {
    await fetch('/api/logout', { method: 'POST' });
    router.replace('/login');
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  if (!authorized) return null;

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
              Pending Orders ({pendingOrders.length})
            </button>
            <button
              onClick={() => setSelectedTab('delivered')}
              className={`px-6 py-3 rounded-md font-semibold transition-all duration-300 ${
                selectedTab === 'delivered'
                  ? 'bg-orange-500 text-white shadow-md'
                  : 'text-orange-500 hover:bg-orange-50'
              }`}
            >
              Delivered Orders ({deliveredOrders.length})
            </button>
          </div>
        </motion.div>

        {/* Search Bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <div className="bg-white rounded-2xl shadow-lg p-4">
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Search by Order ID (numbers only)..."
                  value={searchId}
                  onChange={(e) => {
                    // Only allow numbers
                    const value = e.target.value.replace(/[^0-9]/g, '');
                    setSearchId(value);
                  }}
                  className="block w-full pl-10 pr-12 py-3 border border-gray-300 rounded-xl text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                />
                {searchId && (
                  <button
                    onClick={clearSearch}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center hover:text-gray-600 transition-colors"
                  >
                    <X className="h-5 w-5 text-gray-400" />
                  </button>
                )}
              </div>
              {searchId && (
                <button
                  onClick={clearSearch}
                  className="px-4 py-3 bg-gray-100 text-gray-600 rounded-xl hover:bg-gray-200 transition-colors font-medium"
                >
                  Clear Search
                </button>
              )}
            </div>
            {searchId && (
              <div className="mt-2 text-sm text-gray-600">
                {filteredOrders.length === 0 
                  ? `No orders found with ID containing "${searchId}"` 
                  : `Found ${filteredOrders.length} order${filteredOrders.length === 1 ? '' : 's'} with ID containing "${searchId}"`
                }
              </div>
            )}
          </div>
        </motion.div>

        {/* Orders List */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-lg overflow-hidden"
        >
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-800">
                {selectedTab === 'pending' ? 'Active Orders' : 'Delivered Orders'}
              </h2>
              <div className="text-sm text-gray-500">
                Showing {filteredOrders.length} orders
              </div>
            </div>
          </div>
          
          <div className="divide-y divide-gray-200">
            {filteredOrders.length === 0 ? (
              <div className="p-12 text-center">
                <div className="text-6xl mb-4">🔍</div>
                <h3 className="text-xl font-semibold text-gray-700 mb-2">
                  {searchId ? 'No matching orders found' : 'No orders found'}
                </h3>
                <p className="text-gray-500">
                  {searchId 
                    ? `No orders found matching "${searchId}". Try a different search term.`
                    : selectedTab === 'pending' 
                      ? 'No pending orders at the moment.' 
                      : 'No delivered orders yet.'
                  }
                </p>
                {searchId && (
                  <button
                    onClick={clearSearch}
                    className="mt-4 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors"
                  >
                    Clear Search
                  </button>
                )}
              </div>
            ) : (
              filteredOrders.map((order, index) => (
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
                        Total: ₹{order.total.toFixed(2)}
                      </p>
                    </div>
                    
                    {/* Status Action Buttons */}
                    {selectedTab === 'pending' && (
                      <div className="flex gap-2">
                        {order.status !== 'delivered' && (
                          <>
                            {(() => {
                              const config = getButtonConfig(order.status);
                              if (!config) return null;
                              
                              return (
                                <button
                                  onClick={() => updateOrderStatus(order.id, config.nextStatus)}
                                  className={`${config.className} text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2`}
                                  disabled={loadingOrderId === order.id}
                                >
                                  {loadingOrderId === order.id ? (
                                    <Loader2 className="animate-spin w-4 h-4" />
                                  ) : null}
                                  {config.text}
                                </button>
                              );
                            })()}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </motion.div>
              ))
            )}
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
