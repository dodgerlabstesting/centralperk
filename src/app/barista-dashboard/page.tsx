"use client";
import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  LogOut,
  Search,
  X,
  Clock,
  User,
  ShoppingBag,
  CheckCircle2,
  AlertCircle,
  Package,
  ChefHat,
  Coffee,
  ArrowRight,
  Filter,
  Trash2,
  Edit3
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface OrderItem {
  name: string;
  quantity: number;
  foodType?: 'veg' | 'non-veg' | 'egg';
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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  _id?: any;
}
interface MenuItem {
  id: string;
  name: string;
  image: string;
  price: number;
}

export default function BaristaDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [selectedTab, setSelectedTab] = useState<'pending' | 'delivered'>('pending');
  const [loadingOrderId, setLoadingOrderId] = useState<string | null>(null);
  const [_prevOrderIds, setPrevOrderIds] = useState<string[]>([]);
  const [currentSlides] = useState<Record<string, number>>({});

  // Search and filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [timeFilter, setTimeFilter] = useState<'all' | 'morning' | 'afternoon' | 'evening' | 'custom'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'payment_verification_pending' | 'pending' | 'ready' | 'delivered'>('all');
  const [customTimeRange, setCustomTimeRange] = useState({ start: '', end: '' });
  const [showFilters, setShowFilters] = useState(false);

  // Dialog states
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<Order['status'] | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const router = useRouter();

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    let mounted = true;
    let prevIds: string[] = [];
    let isPolling = false;

    async function checkAuthAndFetchOrders() {
      if (!mounted) return;

      try {
        const res = await fetch('/api/check-auth');
        const data = await res.json();
        
        if (!mounted) return;

        if (data.success && data.role === 'barista') {
          setAuthorized(true);
          
          // Initial fetch: load menu first so item images are available
          try {
            const menuRes = await fetch('/api/menu');
            const menuData = await menuRes.json();
            if (mounted) {
              setMenuItems(menuData.items || []);
            }
          } catch (err) {
            console.error('Failed to fetch menu for barista dashboard initial load', err);
          }

          if (!mounted) return;

          // Barista-specific orders endpoint
          const ordersRes = await fetch('/api/get-barista-orders');
          const ordersData = await ordersRes.json();
          const initialOrders = ordersData.orders || [];
          
          if (mounted) {
            setOrders(initialOrders);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const ids = initialOrders.map((o: any) => o.id);
            setPrevOrderIds(ids);
            prevIds = [...ids];

            // Start polling only after auth and only if component is still mounted
            interval = setInterval(async () => {
              // Skip if already polling or component unmounted or document hidden
              if (isPolling || !mounted || document.hidden) return;

              isPolling = true;
              try {
                const ordersRes = await fetch('/api/get-barista-orders');
                const ordersData = await ordersRes.json();
                
                if (!mounted) return;

                const newOrders = ordersData.orders || [];
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const newOrderIds = newOrders.map((o: any) => o.id);

                // Only trigger sound if there are strictly more new orders than before
                const prevIdsSet = new Set(prevIds);
                const newOnes = newOrderIds.filter((id: string) => !prevIdsSet.has(id));
                if (newOnes.length > 0 && newOrderIds.length > prevIds.length) {
                  const audio = new Audio('/notification.mp3');
                  audio.play().catch(() => {
                    // Ignore audio play errors (e.g., user interaction required)
                  });
                }
                
                if (mounted) {
                  setOrders(newOrders);
                  setPrevOrderIds(newOrderIds);
                  prevIds = [...newOrderIds];
                }
              } catch (error) {
                console.error('Error polling orders:', error);
              } finally {
                isPolling = false;
              }
            }, 60000);
          }
        } else {
          router.replace('/login');
        }
      } catch (error) {
        console.error('Auth check failed:', error);
        if (mounted) {
          router.replace('/login');
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    checkAuthAndFetchOrders();

    // Cleanup function
    return () => {
      mounted = false;
      if (interval) {
        clearInterval(interval);
        interval = null;
      }
    };
  }, [router]);

  useEffect(() => {
    const fetchMenuItems = async () => {
      try {
        const response = await fetch('/api/menu');
        const data = await response.json();
        setMenuItems(data.items || []);
      } catch (error) {
        console.error('Error fetching menu data:', error);
      }
    };
    fetchMenuItems();
  }, []);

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
    
    const timePartsA = timeStrA.split(':').map(Number);
    const timePartsB = timeStrB.split(':').map(Number);
    
    let hoursA = timePartsA[0];
    const minutesA = timePartsA[1];
    let hoursB = timePartsB[0];
    const minutesB = timePartsB[1];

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

  // Helper function to check if time is in range
  const isTimeInRange = (orderTime: string, rangeStart: string, rangeEnd: string) => {
    const parseTime = (timeStr: string) => {
      const [time, modifier] = timeStr.split(' ');
      const [hours, minutes] = time.split(':').map(Number);

      if (modifier === 'PM' && hours !== 12) return (hours + 12) * 60 + minutes;
      if (modifier === 'AM' && hours === 12) return minutes;

      return hours * 60 + minutes;
    };

    const orderMinutes = parseTime(orderTime);
    const startMinutes = parseTime(rangeStart);
    const endMinutes = parseTime(rangeEnd);

    return orderMinutes >= startMinutes && orderMinutes <= endMinutes;
  };

  // Apply search, time, and status filters to the selected tab's orders
  const filteredOrders = useMemo(() => {
    const baseOrders = selectedTab === 'pending' ? pendingOrders : deliveredOrders;

    let filtered = baseOrders;

    // Apply search filter (Order ID or Customer Name)
    if (searchTerm.trim()) {
      filtered = filtered.filter(order =>
        order.id.toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.customerName.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(order => order.status === statusFilter);
    }

    // Apply time filter
    if (timeFilter !== 'all') {
      filtered = filtered.filter(order => {
        switch (timeFilter) {
          case 'morning':
            return isTimeInRange(order.time, '6:00 AM', '11:59 AM');
          case 'afternoon':
            return isTimeInRange(order.time, '12:00 PM', '4:59 PM');
          case 'evening':
            return isTimeInRange(order.time, '5:00 PM', '11:59 PM');
          case 'custom':
            if (customTimeRange.start && customTimeRange.end) {
              return isTimeInRange(order.time, customTimeRange.start, customTimeRange.end);
            }
            return true;
          default:
            return true;
        }
      });
    }

    return filtered;
  }, [selectedTab, pendingOrders, deliveredOrders, searchTerm, statusFilter, timeFilter, customTimeRange]);

  const updateOrderStatus = async (orderId: string, newStatus: Order['status']) => {
    setLoadingOrderId(orderId);
    try {
      const response = await fetch('/api/update-order-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: orderId, status: newStatus }),
      });

      const data = await response.json();

      if (!data.success) {
        alert(data.error || 'Failed to update order status');
        return;
      }

      // Update in UI
      setOrders(prevOrders =>
        prevOrders.map(order =>
          order.id === orderId ? { ...order, status: newStatus } : order
        )
      );
    } catch (error) {
      console.error('Error updating order:', error);
      alert('Failed to update order status');
    } finally {
      setLoadingOrderId(null);
    }
  };

  const handleDeleteOrder = async () => {
    if (!selectedOrder) return;

    setIsDeleting(true);
    try {
      const response = await fetch('/api/delete-order', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selectedOrder.id }),
      });

      const data = await response.json();

      if (!data.success) {
        alert(data.error || 'Failed to delete order');
        return;
      }

      // Remove from UI
      setOrders(prevOrders => prevOrders.filter(order => order.id !== selectedOrder.id));
      setDeleteDialogOpen(false);
      setSelectedOrder(null);
    } catch (error) {
      console.error('Error deleting order:', error);
      alert('Failed to delete order');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleEditStatus = async () => {
    if (!selectedOrder || !selectedStatus) return;

    setIsUpdatingStatus(true);
    try {
      const response = await fetch('/api/update-order-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selectedOrder.id, status: selectedStatus }),
      });

      const data = await response.json();

      if (!data.success) {
        alert(data.error || 'Failed to update order status');
        return;
      }

      // Update in UI
      setOrders(prevOrders =>
        prevOrders.map(order =>
          order.id === selectedOrder.id ? { ...order, status: selectedStatus } : order
        )
      );

      setEditDialogOpen(false);
      setSelectedOrder(null);
      setSelectedStatus(null);
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Failed to update order status');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const openDeleteDialog = (order: Order) => {
    if (order.status === 'delivered') {
      alert('Cannot delete delivered orders');
      return;
    }
    setSelectedOrder(order);
    setDeleteDialogOpen(true);
  };

  const openEditDialog = (order: Order) => {
    if (order.status === 'delivered') {
      alert('Cannot edit delivered orders');
      return;
    }
    setSelectedOrder(order);
    setSelectedStatus(order.status);
    setEditDialogOpen(true);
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
    setSearchTerm('');
  };

  const clearFilters = () => {
    setSearchTerm('');
    setTimeFilter('all');
    setStatusFilter('all');
    setCustomTimeRange({ start: '', end: '' });
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (timeFilter !== 'all') count++;
    if (statusFilter !== 'all') count++;
    return count;
  };

  async function handleLogout() {
    await fetch('/api/logout', { method: 'POST' });
    router.replace('/login');
  }

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="relative w-16 h-16 mx-auto mb-4">
          <div className="absolute inset-0 border-4 border-gray-200 rounded-full"></div>
          <div className="absolute inset-0 border-4 border-blue-600 rounded-full border-t-transparent animate-spin"></div>
        </div>
        <p className="text-gray-700 font-medium">Loading dashboard...</p>
      </div>
    </div>
  );
  if (!authorized) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <ChefHat className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                  Barista Dashboard
                </h1>
                <p className="text-sm text-gray-500 hidden sm:block">Manage and track orders</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 bg-gray-900 hover:bg-gray-800 text-white px-4 py-2.5 rounded-lg font-medium transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Stats Overview */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6"
        >
          <div className="bg-white rounded-xl p-4 border border-gray-200">
            <div className="flex items-center justify-between mb-2">
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                <AlertCircle className="w-5 h-5 text-orange-600" />
              </div>
            </div>
            <p className="text-2xl font-bold text-gray-900">{pendingOrders.filter(o => o.status === 'payment_verification_pending').length}</p>
            <p className="text-sm text-gray-600">To Verify</p>
          </div>

          <div className="bg-white rounded-xl p-4 border border-gray-200">
            <div className="flex items-center justify-between mb-2">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Package className="w-5 h-5 text-blue-600" />
              </div>
            </div>
            <p className="text-2xl font-bold text-gray-900">{pendingOrders.filter(o => o.status === 'pending').length}</p>
            <p className="text-sm text-gray-600">Preparing</p>
          </div>

          <div className="bg-white rounded-xl p-4 border border-gray-200">
            <div className="flex items-center justify-between mb-2">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <Coffee className="w-5 h-5 text-purple-600" />
              </div>
            </div>
            <p className="text-2xl font-bold text-gray-900">{pendingOrders.filter(o => o.status === 'ready').length}</p>
            <p className="text-sm text-gray-600">Ready</p>
          </div>

          <div className="bg-white rounded-xl p-4 border border-gray-200">
            <div className="flex items-center justify-between mb-2">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
              </div>
            </div>
            <p className="text-2xl font-bold text-gray-900">{deliveredOrders.length}</p>
            <p className="text-sm text-gray-600">Delivered</p>
          </div>
        </motion.div>

        {/* Tab Navigation */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <div className="bg-white rounded-xl p-1 border border-gray-200 inline-flex">
            <button
              onClick={() => setSelectedTab('pending')}
              className={`px-6 py-2.5 rounded-lg font-medium text-sm transition-all ${selectedTab === 'pending'
                ? 'bg-blue-600 text-white'
                : 'text-gray-600 hover:text-gray-900'
                }`}
            >
              <span className="flex items-center gap-2">
                <Package className="w-4 h-4" />
                <span>Active</span>
                {pendingOrders.length > 0 && (
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${selectedTab === 'pending' ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-700'
                    }`}>
                    {pendingOrders.length}
                  </span>
                )}
              </span>
            </button>
            <button
              onClick={() => setSelectedTab('delivered')}
              className={`px-6 py-2.5 rounded-lg font-medium text-sm transition-all ${selectedTab === 'delivered'
                ? 'bg-blue-600 text-white'
                : 'text-gray-600 hover:text-gray-900'
                }`}
            >
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>Completed</span>
                {deliveredOrders.length > 0 && (
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${selectedTab === 'delivered' ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-700'
                    }`}>
                    {deliveredOrders.length}
                  </span>
                )}
              </span>
            </button>
          </div>
        </motion.div>

        {/* Search Bar and Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <div className="bg-white rounded-xl p-4 border border-gray-200">
            {/* Search Input */}
            <div className="flex items-center gap-3 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by Order ID or Customer Name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-12 py-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                />
                {searchTerm && (
                  <button
                    onClick={clearSearch}
                    className="absolute right-4 top-1/2 -translate-y-1/2"
                  >
                    <X className="h-5 w-5 text-gray-400 hover:text-gray-600 transition-colors" />
                  </button>
                )}
              </div>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center gap-2 px-4 py-3 rounded-lg font-medium text-sm transition-all ${getActiveFiltersCount() > 0 || showFilters
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
              >
                <Filter className="w-4 h-4" />
                <span className="hidden sm:inline">Filters</span>
                {getActiveFiltersCount() > 0 && (
                  <span className="bg-white/20 px-2 py-0.5 rounded-full text-xs">{getActiveFiltersCount()}</span>
                )}
              </button>
            </div>

            {/* Filter Options */}
            {showFilters && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="border-t border-gray-200 pt-4"
              >
                <div className="space-y-4">
                  {/* Status Filter */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-3">
                      <Package className="w-4 h-4 inline mr-2" />
                      Filter by Status
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      <button
                        onClick={() => setStatusFilter('all')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${statusFilter === 'all'
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                      >
                        All Status
                      </button>
                      {selectedTab === 'pending' && (
                        <>
                          <button
                            onClick={() => setStatusFilter('payment_verification_pending')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${statusFilter === 'payment_verification_pending'
                              ? 'bg-orange-600 text-white'
                              : 'bg-orange-100 text-orange-700 hover:bg-orange-200'
                              }`}
                          >
                            To Verify
                            <span className="block text-xs opacity-75">
                              {pendingOrders.filter(o => o.status === 'payment_verification_pending').length}
                            </span>
                          </button>
                          <button
                            onClick={() => setStatusFilter('pending')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${statusFilter === 'pending'
                              ? 'bg-blue-600 text-white'
                              : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                              }`}
                          >
                            Preparing
                            <span className="block text-xs opacity-75">
                              {pendingOrders.filter(o => o.status === 'pending').length}
                            </span>
                          </button>
                          <button
                            onClick={() => setStatusFilter('ready')}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${statusFilter === 'ready'
                              ? 'bg-purple-600 text-white'
                              : 'bg-purple-100 text-purple-700 hover:bg-purple-200'
                              }`}
                          >
                            Ready
                            <span className="block text-xs opacity-75">
                              {pendingOrders.filter(o => o.status === 'ready').length}
                            </span>
                          </button>
                        </>
                      )}
                      {selectedTab === 'delivered' && (
                        <button
                          onClick={() => setStatusFilter('delivered')}
                          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${statusFilter === 'delivered'
                            ? 'bg-green-600 text-white'
                            : 'bg-green-100 text-green-700 hover:bg-green-200'
                            }`}
                        >
                          Delivered
                          <span className="block text-xs opacity-75">
                            {deliveredOrders.length}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Time Filter */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-900 mb-3">
                      <Clock className="w-4 h-4 inline mr-2" />
                      Filter by Time
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <button
                        onClick={() => setTimeFilter('all')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${timeFilter === 'all'
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                      >
                        All Time
                      </button>
                      <button
                        onClick={() => setTimeFilter('morning')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${timeFilter === 'morning'
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                      >
                        Morning
                        <span className="block text-xs opacity-75">6AM-12PM</span>
                      </button>
                      <button
                        onClick={() => setTimeFilter('afternoon')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${timeFilter === 'afternoon'
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                      >
                        Afternoon
                        <span className="block text-xs opacity-75">12PM-5PM</span>
                      </button>
                      <button
                        onClick={() => setTimeFilter('evening')}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${timeFilter === 'evening'
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                      >
                        Evening
                        <span className="block text-xs opacity-75">5PM-12AM</span>
                      </button>
                    </div>
                  </div>

                  {/* Custom Time Range */}
                  <div>
                    <button
                      onClick={() => setTimeFilter('custom')}
                      className={`text-sm font-semibold mb-3 flex items-center gap-2 ${timeFilter === 'custom' ? 'text-blue-600' : 'text-gray-900'
                        }`}
                    >
                      Custom Time Range
                    </button>
                    {timeFilter === 'custom' && (
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">Start Time</label>
                          <input
                            type="time"
                            value={customTimeRange.start.split(' ')[0] || ''}
                            onChange={(e) => {
                              const time24 = e.target.value;
                              const [hours, minutes] = time24.split(':').map(Number);
                              const modifier = hours >= 12 ? 'PM' : 'AM';
                              const hours12 = hours % 12 || 12;
                              setCustomTimeRange({
                                ...customTimeRange,
                                start: `${hours12}:${minutes.toString().padStart(2, '0')} ${modifier}`
                              });
                            }}
                            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-600 mb-1">End Time</label>
                          <input
                            type="time"
                            value={customTimeRange.end.split(' ')[0] || ''}
                            onChange={(e) => {
                              const time24 = e.target.value;
                              const [hours, minutes] = time24.split(':').map(Number);
                              const modifier = hours >= 12 ? 'PM' : 'AM';
                              const hours12 = hours % 12 || 12;
                              setCustomTimeRange({
                                ...customTimeRange,
                                end: `${hours12}:${minutes.toString().padStart(2, '0')} ${modifier}`
                              });
                            }}
                            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Clear Filters Button */}
                  {(searchTerm || timeFilter !== 'all' || statusFilter !== 'all') && (
                    <button
                      onClick={clearFilters}
                      className="w-full px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2"
                    >
                      <X className="w-4 h-4" />
                      Clear All Filters
                    </button>
                  )}
                </div>
              </motion.div>
            )}

            {/* Results Summary */}
            {(searchTerm || timeFilter !== 'all' || statusFilter !== 'all') && (
              <div className="mt-3 flex items-center gap-2 text-sm">
                {filteredOrders.length === 0 ? (
                  <>
                    <AlertCircle className="w-4 h-4 text-red-500" />
                    <span className="text-red-600 font-medium">No orders found matching your criteria</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                    <span className="text-green-600 font-medium">
                      Found {filteredOrders.length} order{filteredOrders.length === 1 ? '' : 's'}
                    </span>
                  </>
                )}
              </div>
            )}
          </div>
        </motion.div>

        {/* Orders List */}
        <div className="pb-8">
          {filteredOrders.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-xl p-12 md:p-16 text-center border border-gray-200"
            >
              <div className="w-20 h-20 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center">
                {searchTerm ? (
                  <Search className="w-10 h-10 text-gray-400" />
                ) : (
                  <ShoppingBag className="w-10 h-10 text-gray-400" />
                )}
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">
                {(searchTerm || timeFilter !== 'all' || statusFilter !== 'all') ? 'No matching orders' : 'No orders'}
              </h3>
              <p className="text-gray-600 text-sm mb-6 max-w-md mx-auto">
                {(searchTerm || timeFilter !== 'all' || statusFilter !== 'all')
                  ? 'No orders found matching your search or filter criteria. Try adjusting your filters.'
                  : selectedTab === 'pending'
                    ? 'No active orders at the moment. New orders will appear here.'
                    : 'No completed orders yet. Delivered orders will appear here.'
                }
              </p>
              {(searchTerm || timeFilter !== 'all' || statusFilter !== 'all') && (
                <button
                  onClick={clearFilters}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
                >
                  <X className="w-4 h-4" />
                  Clear Filters
                </button>
              )}
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredOrders.map((order, index) => (
                <motion.div
                  key={order.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index * 0.05, 0.3) }}
                  className="bg-white rounded-xl border border-gray-200 hover:shadow-lg transition-shadow overflow-hidden"
                >
                  {/* Image Carousel */}
                  <div className="relative h-48 bg-gray-100 overflow-hidden">
                    <div className="relative w-full h-full">
                      <div className="flex snap-x snap-mandatory overflow-x-auto scrollbar-hide h-full">
                        {order.items.map((item, idx) => {
                          const menuItem = menuItems.find(m => m.name === item.name);

                          return (
                            <div
                              key={idx}
                              className="flex-none w-full h-full snap-center relative"
                            >
                              {menuItem?.image ? (
                                <>
                                  <div className="w-full h-full bg-gray-200 relative">
                                    <img
                                      src={menuItem.image}
                                      alt={item.name}
                                      className="w-full h-full object-cover"
                                    />
                                    {/* Food Type Icon */}
                                    {item.foodType && (
                                      <div className="absolute top-3 left-3 w-6 h-6 bg-white rounded-sm shadow-md p-1">
                                        <img
                                          src={`/${item.foodType === 'non-veg' ? 'nonveg' : item.foodType}.png`}
                                          alt={item.foodType}
                                          className="w-full h-full object-contain"
                                        />
                                      </div>
                                    )}
                                  </div>
                                  {/* Item Info Overlay */}
                                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent pt-12 pb-3 px-4">
                                    <div className="flex items-center justify-between">
                                      <div className="flex-1 min-w-0">
                                        <h3 className="text-base font-bold text-white truncate mb-0.5">
                                          {item.name}
                                        </h3>
                                        <p className="text-xs text-white/90">
                                          ₹{menuItem.price} × {item.quantity} = ₹{(menuItem.price * item.quantity).toFixed(2)}
                                        </p>
                                      </div>
                                      <span className="ml-3 bg-white text-gray-900 px-2.5 py-1 rounded-full text-xs font-bold shrink-0">
                                        ×{item.quantity}
                                      </span>
                                    </div>
                                  </div>
                                  {/* Item Counter Badge */}
                                  {order.items.length > 1 && (
                                    <div className="absolute top-3 right-3 bg-black/60 backdrop-blur-sm text-white px-2.5 py-1 rounded-full text-xs font-medium">
                                      {idx + 1} / {order.items.length}
                                    </div>
                                  )}
                                </>
                              ) : (
                                <div className="flex items-center justify-center h-full bg-gray-100">
                                  <div className="text-center">
                                    <ShoppingBag className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                                    <p className="text-sm text-gray-500">No image</p>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Progress Dots */}
                      {order.items.length > 1 && (
                        <div className="absolute bottom-16 inset-x-0 flex justify-center gap-1.5">
                          {order.items.map((_, idx) => (
                            <div
                              key={idx}
                              className={`h-1.5 rounded-full transition-all duration-300 ${idx === (currentSlides[order.id] || 0)
                                ? 'bg-white w-6'
                                : 'bg-white/40 w-1.5'
                                }`}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Order Details */}
                  <div className="p-5">
                    {/* Order Header */}
                    <div className="mb-4">
                      <div className="mb-3">
                        <h3 className="text-lg font-bold text-gray-900">Order #{order.id}</h3>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <div className={`px-2.5 py-1 rounded-md text-xs font-semibold ${order.status === 'payment_verification_pending' ? 'bg-orange-100 text-orange-700 border border-orange-200' :
                              order.status === 'pending' ? 'bg-blue-100 text-blue-700 border border-blue-200' :
                                order.status === 'ready' ? 'bg-purple-100 text-purple-700 border border-purple-200' :
                                  'bg-green-100 text-green-700 border border-green-200'
                              }`}>
                              {order.status === 'payment_verification_pending' ? 'TO VERIFY' :
                                order.status === 'pending' ? 'PREPARING' :
                                  order.status === 'ready' ? 'READY' : 'DELIVERED'}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-gray-600 mb-1">
                            <User className="w-4 h-4" />
                            <span className="font-medium">{order.customerName}</span>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-gray-500">
                            <Clock className="w-4 h-4" />
                            <span>{order.time}</span>
                          </div>
                        </div>

                        {/* Action Buttons - Only show if not delivered */}
                        {order.status !== 'delivered' && (
                          <div className="flex flex-col gap-2">
                            <button
                              onClick={() => openEditDialog(order)}
                              className="p-2 bg-blue-100 hover:bg-blue-200 text-blue-600 rounded-lg transition-colors"
                              title="Edit Status"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => openDeleteDialog(order)}
                              className="p-2 bg-red-100 hover:bg-red-200 text-red-600 rounded-lg transition-colors"
                              title="Delete Order"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Order Items */}
                    <div className="bg-gray-50 rounded-lg p-4 mb-4 border border-gray-100">
                      <h4 className="font-semibold text-gray-900 mb-3 text-sm flex items-center gap-2">
                        <ShoppingBag className="w-4 h-4" />
                        Order Items
                      </h4>
                      <div className="space-y-2">
                        {order.items.map((item, idx) => {
                          const menuItem = menuItems.find(m => m.name === item.name);
                          const itemTotal = (menuItem?.price || 0) * item.quantity;
                          return (
                            <div key={idx} className="flex items-center justify-between py-2 border-b border-gray-200 last:border-0">
                              <div className="flex-1 flex items-center gap-2">
                                {item.foodType && (
                                  <img
                                    src={`/${item.foodType === 'non-veg' ? 'nonveg' : item.foodType}.png`}
                                    alt={item.foodType}
                                    className="w-4 h-4 object-contain shrink-0"
                                  />
                                )}
                                <div>
                                  <p className="text-sm font-medium text-gray-900">{item.name}</p>
                                  <p className="text-xs text-gray-500">₹{menuItem?.price} × {item.quantity}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-sm font-bold text-gray-900">₹{itemTotal.toFixed(2)}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Total */}
                      <div className="mt-3 pt-3 border-t-2 border-gray-200 flex justify-between items-center">
                        <span className="font-bold text-gray-900">Total</span>
                        <span className="text-xl font-bold text-blue-600">
                          ₹{order.items.reduce((total, item) => {
                            const menuItem = menuItems.find(m => m.name === item.name);
                            return total + (menuItem?.price || 0) * item.quantity;
                          }, 0).toFixed(2)}
                        </span>
                      </div>
                    </div>

                    {/* Action Button */}
                    {selectedTab === 'pending' && order.status !== 'delivered' && (
                      <div>
                        {(() => {
                          const config = getButtonConfig(order.status);
                          if (!config) return null;

                          const buttonStyles = {
                            'payment_verification_pending': 'bg-green-600 hover:bg-green-700',
                            'pending': 'bg-blue-600 hover:bg-blue-700',
                            'ready': 'bg-purple-600 hover:bg-purple-700'
                          };

                          return (
                            <button
                              onClick={() => updateOrderStatus(order.id, config.nextStatus)}
                              className={`${buttonStyles[order.status]} w-full text-white py-3 rounded-lg transition-colors flex items-center justify-center gap-2 font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed`}
                              disabled={loadingOrderId === order.id}
                            >
                              {loadingOrderId === order.id ? (
                                <>
                                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                  <span>Processing...</span>
                                </>
                              ) : (
                                <>
                                  <span>{config.text}</span>
                                  <ArrowRight className="w-4 h-4" />
                                </>
                              )}
                            </button>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Message */}
        {filteredOrders.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-center mt-8"
          >
            <div className="bg-white rounded-xl p-6 border border-gray-200">
              <div className="flex items-center justify-center gap-3 mb-2">
                <Coffee className="w-5 h-5 text-blue-600" />
                <p className="text-gray-900 font-medium">Keep up the great work!</p>
              </div>
              <p className="text-sm text-gray-500">Total orders: {orders.length}</p>
            </div>
          </motion.div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Order</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete order #{selectedOrder?.id}?
              <br />
              <span className="text-red-600 font-semibold mt-2 block">
                This action cannot be undone.
              </span>
            </DialogDescription>
          </DialogHeader>
          {selectedOrder && (
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 my-4">
              <p className="text-sm text-gray-600 mb-2">
                <span className="font-semibold text-gray-900">Customer:</span> {selectedOrder.customerName}
              </p>
              <p className="text-sm text-gray-600 mb-2">
                <span className="font-semibold text-gray-900">Status:</span>{' '}
                <span className={`px-2 py-0.5 rounded text-xs font-semibold ${selectedOrder.status === 'payment_verification_pending' ? 'bg-orange-100 text-orange-700' :
                  selectedOrder.status === 'pending' ? 'bg-blue-100 text-blue-700' :
                    'bg-purple-100 text-purple-700'
                  }`}>
                  {selectedOrder.status.replace(/_/g, ' ').toUpperCase()}
                </span>
              </p>
              <p className="text-sm text-gray-600">
                <span className="font-semibold text-gray-900">Total:</span> ₹{selectedOrder.total.toFixed(2)}
              </p>
            </div>
          )}
          <DialogFooter>
            <div className="flex flex-col gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setDeleteDialogOpen(false);
                  setSelectedOrder(null);
                }}
                disabled={isDeleting}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteOrder}
                disabled={isDeleting}
                className="bg-red-600 hover:bg-red-700"
              >
                {isDeleting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete Order
                  </>
                )}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Status Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Order Status</DialogTitle>
            <DialogDescription>
              Change the status of order #{selectedOrder?.id}
            </DialogDescription>
          </DialogHeader>
          {selectedOrder && (
            <div className="space-y-4 my-4">
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <p className="text-sm text-gray-600 mb-2">
                  <span className="font-semibold text-gray-900">Customer:</span> {selectedOrder.customerName}
                </p>
                <p className="text-sm text-gray-600">
                  <span className="font-semibold text-gray-900">Current Status:</span>{' '}
                  <span className={`px-2 py-0.5 rounded text-xs font-semibold ${selectedOrder.status === 'payment_verification_pending' ? 'bg-orange-100 text-orange-700' :
                    selectedOrder.status === 'pending' ? 'bg-blue-100 text-blue-700' :
                      'bg-purple-100 text-purple-700'
                    }`}>
                    {selectedOrder.status.replace(/_/g, ' ').toUpperCase()}
                  </span>
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-3">
                  Select New Status
                </label>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    onClick={() => setSelectedStatus('payment_verification_pending')}
                    className={`p-3 rounded-lg text-left transition-all border-2 ${selectedStatus === 'payment_verification_pending'
                      ? 'border-orange-600 bg-orange-50'
                      : 'border-gray-200 bg-white hover:border-orange-300'
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-gray-900">Payment Verification Pending</span>
                      <span className="px-2 py-1 bg-orange-100 text-orange-700 rounded text-xs font-semibold">
                        TO VERIFY
                      </span>
                    </div>
                  </button>

                  <button
                    onClick={() => setSelectedStatus('pending')}
                    className={`p-3 rounded-lg text-left transition-all border-2 ${selectedStatus === 'pending'
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-gray-200 bg-white hover:border-blue-300'
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-gray-900">Pending</span>
                      <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-semibold">
                        PREPARING
                      </span>
                    </div>
                  </button>

                  <button
                    onClick={() => setSelectedStatus('ready')}
                    className={`p-3 rounded-lg text-left transition-all border-2 ${selectedStatus === 'ready'
                      ? 'border-purple-600 bg-purple-50'
                      : 'border-gray-200 bg-white hover:border-purple-300'
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-gray-900">Ready</span>
                      <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded text-xs font-semibold">
                        READY
                      </span>
                    </div>
                  </button>

                  <button
                    onClick={() => setSelectedStatus('delivered')}
                    className={`p-3 rounded-lg text-left transition-all border-2 ${selectedStatus === 'delivered'
                      ? 'border-green-600 bg-green-50'
                      : 'border-gray-200 bg-white hover:border-green-300'
                      }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-gray-900">Delivered</span>
                      <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs font-semibold">
                        DELIVERED
                      </span>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <div className="flex flex-col gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setEditDialogOpen(false);
                  setSelectedOrder(null);
                  setSelectedStatus(null);
                }}
                disabled={isUpdatingStatus}
              >
                Cancel
              </Button>
              <Button
                onClick={handleEditStatus}
                disabled={isUpdatingStatus || !selectedStatus || selectedStatus === selectedOrder?.status}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {isUpdatingStatus ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Updating...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Update Status
                  </>
                )}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
