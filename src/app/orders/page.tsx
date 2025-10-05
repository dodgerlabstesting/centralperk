'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, Filter, ArrowLeft, Loader, Clock, Package } from 'lucide-react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';

interface OrderItem {
  name: string;
  quantity: number;
  foodType?: 'veg' | 'non-veg' | 'egg';
}

interface Order {
  _id: string;
  customerName: string;
  phno: string;
  email?: string;
  items: OrderItem[];
  total: number;
  id: string;
  status: string;
  time: string;
  date: string;
}

const formatStatus = (status: string): string => {
  if (status === 'payment_verification_pending') {
    return 'Verification Pending';
  }
  // Capitalize first letter for other statuses
  return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
};

function parseDateTime(date: string, time: string) {
  try {
    // Handle case when date might be missing
    if (!date) return new Date(0);
    
    // Parse date in format "MM/DD/YYYY"
    const [month, day, year] = date.split('/').map(Number);
    
    // Parse time in format "HH:MM AM/PM"
    const [timeStr, modifier] = time.split(' ');
    let [hours, minutes] = timeStr.split(':').map(Number);
    
    // Convert to 24-hour format
    if (modifier === 'PM' && hours !== 12) hours += 12;
    if (modifier === 'AM' && hours === 12) hours = 0;
    
    // Create Date object (months are 0-based in JS Date)
    return new Date(year, month - 1, day, hours, minutes);
  } catch (error) {
    console.error('Error parsing date/time:', error);
    return new Date(0); // Return epoch date for invalid dates
  }
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'id' | 'date' | 'status'>('id');
  const router = useRouter();

  useEffect(() => {
    const fetchOrders = async () => {
      setIsLoading(true);
      setError(null);
      const userPhone = localStorage.getItem('userPhno');
      
      if (!userPhone) {
        router.replace('/phone-login');
        return;
      }

      try {
        const response = await fetch('/api/get-orders');
        if (!response.ok) throw new Error('Failed to fetch orders');
        const data = await response.json();
        // Filter orders for current user by phone number
        const userOrders = data.orders.filter((order: Order) => order.phno === userPhone);
        setOrders(userOrders);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load orders');
      } finally {
        setIsLoading(false);
      }
    };

    fetchOrders();
  }, [router]);

  const filteredOrders = orders
    .filter(order => {
      if (!searchTerm) return true;
      
      switch (filterType) {
        case 'id':
          return String(order.id).toLowerCase().includes(searchTerm.toLowerCase());
        case 'date':
          return String(order.date).includes(searchTerm);
        case 'status':
          return String(order.status).toLowerCase().includes(searchTerm.toLowerCase());
        default:
          return true;
      }
    })
    .sort((a, b) => {
      // First compare dates
      const dateTimeA = parseDateTime(a.date || '', a.time);
      const dateTimeB = parseDateTime(b.date || '', b.time);
      return dateTimeB.getTime() - dateTimeA.getTime(); // Latest first
    });

  return (
    <div className="min-h-screen bg-white">
      <div className="px-4 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <Link href="/menu">
            <button className="p-2" title="Back to menu">
              <ArrowLeft className="w-6 h-6 text-gray-600" />
            </button>
          </Link>
          <h1 className="text-lg font-bold text-gray-900">My Orders</h1>
          <div className="w-10"></div> {/* Spacer for center alignment */}
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-500 mx-auto mb-4"></div>
              <p className="text-gray-600 text-sm">Loading orders...</p>
            </div>
          </div>
        ) : error ? (
          <div className="text-center py-8">
            <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-700 mb-2">Oops! Something went wrong</h3>
            <p className="text-gray-500 text-sm mb-4">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="bg-pink-500 text-white px-6 py-3 rounded-xl hover:bg-pink-600 transition-colors font-semibold"
            >
              Try Again
            </button>
          </div>
        ) : (
          <>
            {/* Search and Filter */}
            <div className="mb-6 space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder={`Search by ${filterType}...`}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-10 py-3 bg-gray-100 rounded-xl border-0 focus:outline-none focus:ring-2 focus:ring-pink-500 text-gray-700"
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm('')}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2"
                  >
                    <X className="w-5 h-5 text-gray-400" />
                  </button>
                )}
              </div>

              <div className="relative">
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value as any)}
                  className="w-full appearance-none bg-gray-100 px-4 py-3 pr-10 rounded-xl text-gray-700 focus:outline-none focus:ring-2 focus:ring-pink-500"
                >
                  <option value="id">Filter by Order ID</option>
                  <option value="date">Filter by Date</option>
                  <option value="status">Filter by Status</option>
                </select>
                <Filter className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none" />
              </div>
            </div>

            {/* Orders List */}
            <div className="space-y-4">
              {filteredOrders.map((order) => (
                <div key={order._id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                  <div className="p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-1">
                          <span className="text-sm font-semibold text-gray-900">#{order.id}</span>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            order.status === 'delivered' ? 'bg-green-100 text-green-700' :
                            order.status === 'ready' ? 'bg-amber-100 text-amber-700' :
                            order.status === 'pending' ? 'bg-pink-100 text-pink-700' :
                            order.status === 'payment_verification_pending' ? 'bg-blue-100 text-blue-700' :
                            'bg-gray-100 text-gray-700'
                          }`}>
                            {formatStatus(order.status)}
                          </span>
                        </div>
                        <p className="font-medium text-gray-900 mb-1">{order.customerName}</p>
                        <div className="flex items-center space-x-1 text-xs text-gray-500">
                          <Clock className="w-3 h-3" />
                          <span>{order.date} at {order.time}</span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gray-50 rounded-xl p-3 mb-3">
                      <h4 className="text-sm font-medium text-gray-900 mb-2">Order Items</h4>
                      <div className="space-y-1">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="flex justify-between items-center text-sm">
                            <div className="flex items-center gap-2">
                              {item.foodType && (
                                <img
                                  src={`/${item.foodType === 'non-veg' ? 'nonveg' : item.foodType}.png`}
                                  alt={item.foodType}
                                  className="w-4 h-4 object-contain"
                                />
                              )}
                              <span className="text-gray-700">{item.name}</span>
                            </div>
                            <span className="bg-pink-100 text-pink-700 px-2 py-0.5 rounded-full text-xs font-medium">
                              x{item.quantity}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-gray-600">Total Amount</span>
                      <span className="text-xl font-bold text-pink-600">₹{order.total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              ))}

              {filteredOrders.length === 0 && (
                <div className="text-center py-12">
                  <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-700 mb-2">No orders found</h3>
                  <p className="text-gray-500 text-sm mb-6">
                    {searchTerm ? 'Try adjusting your search criteria' : "You haven't placed any orders yet"}
                  </p>
                  {!searchTerm && (
                    <Link href="/menu">
                      <button className="bg-pink-500 hover:bg-pink-600 text-white px-6 py-3 rounded-xl font-semibold transition-all duration-300 active:scale-95">
                        Start Ordering
                      </button>
                    </Link>
                  )}
                </div>
              )}
            </div>
          </>
        )}

        {/* Bottom spacing */}
        <div className="pb-6"></div>
      </div>
    </div>
  );
}
