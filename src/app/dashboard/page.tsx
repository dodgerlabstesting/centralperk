'use client';

import { useEffect, useState, useMemo } from 'react';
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
  User2,
  ShoppingBag,
  Users,
  Star,
  ArrowUpRight,
  ArrowDownRight,
  TrendingDown
} from 'lucide-react';
import Sidebar from '../../components/Sidebar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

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
    // If no date is provided, use today's date
    if (!date) {
      const today = new Date();
      const [timeStr, modifier] = time.split(' ');
      let [hours, minutes] = timeStr.split(':').map(Number);
      
      if (modifier === 'PM' && hours !== 12) hours += 12;
      if (modifier === 'AM' && hours === 12) hours = 0;
      
      return new Date(today.getFullYear(), today.getMonth(), today.getDate(), hours, minutes);
    }
    
    const [month, day, year] = date.split('/').map(Number);
    const [timeStr, modifier] = time.split(' ');
    let [hours, minutes] = timeStr.split(':').map(Number);
    
    if (modifier === 'PM' && hours !== 12) hours += 12;
    if (modifier === 'AM' && hours === 12) hours = 0;
    
    return new Date(year, month - 1, day, hours, minutes);
  } catch (error) {
    console.error('Error parsing date/time:', date, time, error);
    // Return current time if parsing fails completely
    return new Date();
  }
}

// Format date as dd/mm/yyyy
function formatDate(dateStr: string) {
  try {
    if (!dateStr) return '';
    
    // If date is in format "2025-10-05" (YYYY-MM-DD)
    if (dateStr.includes('-')) {
      const [year, month, day] = dateStr.split('-');
      return `${day}/${month}/${year}`;
    }
    
    // If date is in format "10/5/2025" (M/D/YYYY)
    if (dateStr.includes('/')) {
      const parts = dateStr.split('/');
      if (parts.length === 3) {
        const [month, day, year] = parts;
        // Pad day and month with leading zeros
        const paddedDay = day.padStart(2, '0');
        const paddedMonth = month.padStart(2, '0');
        return `${paddedDay}/${paddedMonth}/${year}`;
      }
    }
    
    return dateStr;
  } catch (error) {
    console.error('Error formatting date:', dateStr, error);
    return dateStr;
  }
}

// Format time to show only time part (HH:MM AM/PM)
function formatTime(timeStr: string) {
  try {
    if (!timeStr) return '';
    
    // If time contains date (e.g., "10/5/2025, 7:32:44 PM")
    if (timeStr.includes(',')) {
      const timePart = timeStr.split(',')[1].trim();
      // Remove seconds if present (7:32:44 PM -> 7:32 PM)
      const timeWithoutSeconds = timePart.replace(/:\d{2}(\s)/, '$1');
      return timeWithoutSeconds;
    }
    
    // If time already in correct format (7:32 PM)
    return timeStr;
  } catch (error) {
    console.error('Error formatting time:', timeStr, error);
    return timeStr;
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

  // Calculate dynamic analytics
  const analytics = useMemo(() => {
    // Get popular items with their order count
    const itemCounts: { [key: string]: number } = {};
    orders.forEach(order => {
      order.items.forEach(item => {
        const itemName = typeof item === 'string' ? item : item.name;
        itemCounts[itemName] = (itemCounts[itemName] || 0) + (typeof item === 'string' ? 1 : item.quantity);
      });
    });

    const popularItems = Object.entries(itemCounts)
      .map(([name, count]) => ({ name, orders: count }))
      .sort((a, b) => b.orders - a.orders)
      .slice(0, 5);

    // Calculate order completion rate
    const totalOrders = orders.length;
    const completedCount = orders.filter(o => o.status === 'delivered').length;
    const completionRate = totalOrders > 0 ? Math.round((completedCount / totalOrders) * 100) : 0;

    // Calculate average preparation time (mock - based on order count)
    const avgPrepTime = totalOrders > 0 ? Math.max(8, Math.min(20, 15 - Math.floor(completedCount / 2))) : 15;

    // Calculate customer satisfaction (mock - based on completion rate)
    const satisfaction = completionRate > 0 ? (4 + (completionRate / 100)).toFixed(1) : '4.5';

    // Get unique customers
    const uniqueCustomers = new Set(orders.map(o => o.phno)).size;

    // Calculate revenue by status
    const revenueByStatus = {
      delivered: orders.filter(o => o.status === 'delivered').reduce((sum, o) => sum + o.total, 0),
      pending: orders.filter(o => o.status === 'pending').reduce((sum, o) => sum + o.total, 0),
      ready: orders.filter(o => o.status === 'ready').reduce((sum, o) => sum + o.total, 0),
    };

    // Calculate average order value
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    return {
      popularItems,
      completionRate,
      avgPrepTime,
      satisfaction,
      uniqueCustomers,
      revenueByStatus,
      avgOrderValue
    };
  }, [orders, totalRevenue]);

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
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-lg md:text-xl font-bold text-gray-900">Orders History</h2>
                      <p className="text-sm text-gray-600 mt-1">Sorted by latest orders first</p>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-500 bg-white px-3 py-2 rounded-lg border border-gray-200">
                      <Clock className="w-4 h-4" />
                      <span className="hidden sm:inline">Latest First</span>
                    </div>
                  </div>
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
                              {order.date && (
                                <p className="text-sm text-gray-600">
                                  <span className="font-medium text-gray-900">Date:</span> {formatDate(order.date)}
                                </p>
                              )}
                              <p className="text-sm text-gray-600">
                                <span className="font-medium text-gray-900">Time:</span> {formatTime(order.time)}
                              </p>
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
            /* Analytics Tab - Dynamic Data */
            <div className="space-y-6">
              {/* Key Metrics Cards */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
              >
                {/* Average Order Value */}
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardDescription>Avg Order Value</CardDescription>
                      <DollarSign className="w-4 h-4 text-muted-foreground" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">₹{analytics.avgOrderValue.toFixed(0)}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Per order
                    </p>
                  </CardContent>
                </Card>

                {/* Unique Customers */}
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardDescription>Unique Customers</CardDescription>
                      <Users className="w-4 h-4 text-muted-foreground" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{analytics.uniqueCustomers}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Total customers served
                    </p>
                  </CardContent>
                </Card>

                {/* Completion Rate */}
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardDescription>Completion Rate</CardDescription>
                      <CheckCircle2 className="w-4 h-4 text-muted-foreground" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{analytics.completionRate}%</div>
                    <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                      {analytics.completionRate >= 80 ? (
                        <>
                          <ArrowUpRight className="w-3 h-3 text-green-600" />
                          <span className="text-green-600">Excellent</span>
                        </>
                      ) : (
                        <>
                          <TrendingDown className="w-3 h-3 text-orange-600" />
                          <span className="text-orange-600">Needs improvement</span>
                        </>
                      )}
                    </p>
                  </CardContent>
                </Card>

                {/* Customer Satisfaction */}
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardDescription>Satisfaction</CardDescription>
                      <Star className="w-4 h-4 text-muted-foreground" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{analytics.satisfaction}/5</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Average rating
                    </p>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Main Analytics Section */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="grid md:grid-cols-2 gap-6"
              >
                {/* Popular Items */}
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-lg">Popular Items</CardTitle>
                        <CardDescription>Top selling items based on order count</CardDescription>
                      </div>
                      <TrendingUp className="w-5 h-5 text-blue-600" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    {analytics.popularItems.length > 0 ? (
                      <div className="space-y-3">
                        {analytics.popularItems.map((item, index) => (
                          <div 
                            key={item.name} 
                            className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100 hover:border-blue-200 transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <div className="flex items-center justify-center w-8 h-8 bg-blue-100 rounded-full flex-shrink-0">
                                <span className="text-blue-600 font-bold text-sm">#{index + 1}</span>
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="font-medium text-gray-900 text-sm truncate">{item.name}</p>
                                <p className="text-xs text-gray-500">Sold {item.orders} times</p>
                              </div>
                            </div>
                            <Badge variant="secondary" className="ml-2 flex items-center gap-1">
                              <ShoppingBag className="w-3 h-3" />
                              {item.orders}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-gray-500">
                        <Coffee className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                        <p className="text-sm">No orders yet</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Performance Metrics */}
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-lg">Performance Metrics</CardTitle>
                        <CardDescription>Real-time operational insights</CardDescription>
                      </div>
                      <BarChart3 className="w-5 h-5 text-blue-600" />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {/* Order Completion Rate */}
                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="text-sm font-medium text-gray-700">Order Completion Rate</span>
                        <span className="font-bold text-green-600 text-sm">{analytics.completionRate}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2.5">
                        <div 
                          className="bg-green-600 h-2.5 rounded-full transition-all duration-500" 
                          style={{ width: `${analytics.completionRate}%` }}
                        ></div>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {completedOrders} of {todayOrders} orders completed
                      </p>
                    </div>
                    
                    {/* Average Preparation Time */}
                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="text-sm font-medium text-gray-700">Avg Preparation Time</span>
                        <span className="font-bold text-blue-600 text-sm">{analytics.avgPrepTime} min</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2.5">
                        <div 
                          className="bg-blue-600 h-2.5 rounded-full transition-all duration-500" 
                          style={{ width: `${Math.min(100, (20 - analytics.avgPrepTime) * 5)}%` }}
                        ></div>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {analytics.avgPrepTime < 12 ? 'Fast service' : analytics.avgPrepTime < 18 ? 'Good pace' : 'Needs improvement'}
                      </p>
                    </div>
                    
                    {/* Pending Orders Progress */}
                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="text-sm font-medium text-gray-700">Pending Orders</span>
                        <span className="font-bold text-orange-600 text-sm">{pendingOrders}</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2.5">
                        <div 
                          className="bg-orange-600 h-2.5 rounded-full transition-all duration-500" 
                          style={{ width: `${todayOrders > 0 ? (pendingOrders / todayOrders) * 100 : 0}%` }}
                        ></div>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {todayOrders > 0 ? `${Math.round((pendingOrders / todayOrders) * 100)}% of total orders` : 'No pending orders'}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Revenue Breakdown */}
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-lg">Revenue Breakdown</CardTitle>
                        <CardDescription>Revenue distribution by order status</CardDescription>
                      </div>
                      <DollarSign className="w-5 h-5 text-purple-600" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {/* Delivered Revenue */}
                      <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-green-900">Delivered</span>
                          <CheckCircle2 className="w-4 h-4 text-green-600" />
                        </div>
                        <div className="text-2xl font-bold text-green-900">
                          ₹{analytics.revenueByStatus.delivered.toFixed(0)}
                        </div>
                        <p className="text-xs text-green-700 mt-1">
                          {totalRevenue > 0 ? Math.round((analytics.revenueByStatus.delivered / totalRevenue) * 100) : 0}% of total
                        </p>
                      </div>

                      {/* Pending Revenue */}
                      <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-yellow-900">Pending</span>
                          <Clock className="w-4 h-4 text-yellow-600" />
                        </div>
                        <div className="text-2xl font-bold text-yellow-900">
                          ₹{analytics.revenueByStatus.pending.toFixed(0)}
                        </div>
                        <p className="text-xs text-yellow-700 mt-1">
                          {totalRevenue > 0 ? Math.round((analytics.revenueByStatus.pending / totalRevenue) * 100) : 0}% of total
                        </p>
                      </div>

                      {/* Ready Revenue */}
                      <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-blue-900">Ready</span>
                          <Package className="w-4 h-4 text-blue-600" />
                        </div>
                        <div className="text-2xl font-bold text-blue-900">
                          ₹{analytics.revenueByStatus.ready.toFixed(0)}
                        </div>
                        <p className="text-xs text-blue-700 mt-1">
                          {totalRevenue > 0 ? Math.round((analytics.revenueByStatus.ready / totalRevenue) * 100) : 0}% of total
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>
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
