'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, Filter, ArrowLeft, Loader } from 'lucide-react';
import Navbar from '../../components/Navbar';

interface OrderItem {
  name: string;
  quantity: number;
}

interface Order {
  _id: string;
  customerName: string;
  phno: string;
  email: string;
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
      const userEmail = localStorage.getItem('userEmail');
      
      if (!userEmail) {
        router.replace('/verify');
        return;
      }

      try {
        const response = await fetch('/api/get-orders');
        if (!response.ok) throw new Error('Failed to fetch orders');
        const data = await response.json();
        // Filter orders for current user
        const userOrders = data.orders.filter((order: Order) => order.email === userEmail);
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
    <>
      <Navbar />
      <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 p-4">
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => router.back()}
            className="mb-4 flex items-center gap-2 text-orange-600"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Menu
          </button>

          <h1 className="text-2xl font-bold text-gray-800 mb-6">My Orders</h1>

          {isLoading ? (
            <div className="flex justify-center items-center h-64">
              <Loader className="w-8 h-8 animate-spin text-orange-500" />
            </div>
          ) : error ? (
            <div className="text-center py-8 text-red-500">
              {error}
            </div>
          ) : (
            <>
              <div className="mb-6 flex gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder={`Search by ${filterType}...`}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-12 pr-12 py-3 rounded-xl border-0 focus:outline-none text-gray-700 bg-white shadow-md"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm('')}
                      className="absolute right-4 top-1/2 transform -translate-y-1/2"
                    >
                      <X className="w-5 h-5 text-gray-400" />
                    </button>
                  )}
                </div>

                <div className="relative">
                  <select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value as any)}
                    className="appearance-none bg-white px-4 py-3 pr-10 rounded-xl shadow-md text-gray-700"
                  >
                    <option value="id">Order ID</option>
                    <option value="date">Date</option>
                    <option value="status">Status</option>
                  </select>
                  <Filter className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                </div>
              </div>

              <div className="space-y-4">
                {filteredOrders.map((order) => (
                  <div key={order._id} className="bg-white rounded-xl p-4 shadow-md hover:shadow-lg transition-all">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="text-sm font-medium text-gray-700">Order #{order.id}</p>
                        <p className="text-sm font-medium text-gray-700">{order.date} at {order.time}</p>
                        <p className="text-base font-semibold text-gray-900">{order.customerName}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                        order.status === 'delivered' ? 'bg-green-100 text-green-700' :
                        order.status === 'ready' ? 'bg-yellow-100 text-yellow-700' :
                        order.status === 'pending' ? 'bg-red-100 text-red-700' :
                        order.status === 'payment_verification_pending' ? 'bg-blue-100 text-blue-700' :
                        'bg-orange-100 text-orange-700'
                      }`}>
                        {formatStatus(order.status)}
                      </span>
                    </div>
                    <div className="border-t border-orange-100 pt-2">
                      <div className="space-y-1 mb-2">
                        {order.items.map((item, idx) => (
                          <p key={idx} className="text-sm font-medium text-gray-700">
                            {item.quantity}x {item.name}
                          </p>
                        ))}
                      </div>
                      <p className="font-bold text-orange-600 text-lg">₹{order.total.toFixed(2)}</p>
                    </div>
                  </div>
                ))}

                {filteredOrders.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    No orders found
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
