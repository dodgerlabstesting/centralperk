'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, Filter, ArrowLeft, Loader, Clock, Package, Pizza, ChevronDown } from 'lucide-react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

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
    const timeParts = timeStr.split(':').map(Number);
    let hours = timeParts[0];
    const minutes = timeParts[1];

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
      
      // Check authentication first
      try {
        const authResponse = await fetch('/api/check-auth-customer');
        const authData = await authResponse.json();

        if (!authData.success || !authData.user) {
          router.replace('/phone-login');
          return;
        }

        // Store user info in localStorage for UI
        localStorage.setItem('userName', authData.user.userName);
        localStorage.setItem('userPhno', authData.user.userPhno);
        
        const userPhone = authData.user.userPhno;

      if (!userPhone) {
        router.replace('/phone-login');
        return;
      }

      try {
        // Use the customer-specific endpoint with phone number
        const response = await fetch(`/api/get-customer-orders?phone=${encodeURIComponent(userPhone)}`);
        if (!response.ok) throw new Error('Failed to fetch orders');
        const data = await response.json();

        if (data.success) {
          setOrders(data.orders || []);
        } else {
          throw new Error(data.message || 'Failed to load orders');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load orders');
      } finally {
        setIsLoading(false);
      }
      } catch (authError) {
        console.error('Authentication error:', authError);
        router.replace('/phone-login');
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50">
      <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <Link href="/menu">
            <Button variant="ghost" size="icon" className="hover:bg-slate-100">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div className="flex-1 text-center">
            <h1 className="text-2xl font-bold text-slate-900">Order History</h1>
            <p className="text-sm text-slate-500 mt-1">Track and manage your orders</p>
          </div>
          <div className="w-10"></div> {/* Spacer for center alignment */}
        </div>

        {isLoading ? (
          <div className="flex flex-col justify-center items-center h-64 py-12">
            <div className="relative w-20 h-20 mx-auto mb-6">
              <div className="absolute inset-0 border-4 border-slate-200 rounded-full"></div>
              <div className="absolute inset-0 border-4 border-slate-700 rounded-full border-t-transparent animate-spin"></div>
              <Pizza className="absolute inset-0 m-auto w-8 h-8 text-slate-700" />
            </div>
            <p className="text-slate-900 font-semibold text-lg">Loading your orders...</p>
            <p className="text-slate-500 text-sm mt-1">Please wait</p>
          </div>
        ) : error ? (
          <Card className="border-red-200 bg-red-50/50">
            <CardContent className="text-center py-12">
              <Package className="w-16 h-16 text-red-400 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-slate-900 mb-2">Oops! Something went wrong</h3>
              <p className="text-slate-600 text-sm mb-6">{error}</p>
              <Button
                onClick={() => window.location.reload()}
                className="bg-slate-900 hover:bg-slate-800 text-white"
              >
                Try Again
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Search and Filter */}
            <Card className="mb-6 border-slate-200 shadow-sm">
              <CardContent className="p-4 space-y-4">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <Input
                      type="text"
                      placeholder={`Search by ${filterType}...`}
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 pr-10 h-11 border-slate-200 focus-visible:ring-slate-400"
                    />
                    {searchTerm && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setSearchTerm('')}
                        className="absolute right-1 top-1/2 transform -translate-y-1/2 h-8 w-8 hover:bg-slate-100"
                      >
                        <X className="w-4 h-4 text-slate-400" />
                      </Button>
                    )}
                  </div>

                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  <Select value={filterType} onValueChange={(value) => setFilterType(value as any)}>
                    <SelectTrigger className="w-full sm:w-[200px] h-11 border-slate-200">
                      <SelectValue placeholder="Filter by..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="id">Order ID</SelectItem>
                      <SelectItem value="date">Date</SelectItem>
                      <SelectItem value="status">Status</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {filteredOrders.length > 0 && (
                  <div className="flex items-center justify-between text-sm">
                    <p className="text-slate-600">
                      Showing <span className="font-semibold text-slate-900">{filteredOrders.length}</span> {filteredOrders.length === 1 ? 'order' : 'orders'}
                    </p>
                    {searchTerm && (
                      <Badge variant="secondary" className="bg-slate-100 text-slate-700">
                        Filtered results
                      </Badge>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Orders List */}
            <div className="space-y-4">
              {filteredOrders.map((order) => (
                <Card key={order._id} className="border-slate-200 hover:shadow-md transition-shadow duration-200 overflow-hidden">
                  <CardHeader className="pb-3 bg-gradient-to-r from-slate-50 to-white">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <CardTitle className="text-base font-bold text-slate-900">
                            Order #{order.id}
                          </CardTitle>
                          <Badge
                            variant={
                              order.status === 'delivered' ? 'default' :
                                order.status === 'ready' ? 'secondary' :
                                  'outline'
                            }
                            className={`
                              ${order.status === 'delivered' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
                                order.status === 'ready' ? 'bg-amber-100 text-amber-700 border-amber-200' :
                                  order.status === 'pending' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                                    order.status === 'payment_verification_pending' ? 'bg-purple-100 text-purple-700 border-purple-200' :
                                      'bg-slate-100 text-slate-700 border-slate-200'}
                            `}
                          >
                            {formatStatus(order.status)}
                          </Badge>
                        </div>
                        <CardDescription className="text-slate-600 font-medium mb-1">
                          {order.customerName}
                        </CardDescription>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{order.date} • {order.time}</span>
                        </div>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                      <h4 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                        <Package className="w-4 h-4" />
                        Order Items
                      </h4>
                      <div className="space-y-2">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="flex justify-between items-center text-sm py-1">
                            <div className="flex items-center gap-2 flex-1">
                              {item.foodType && (
                                <img
                                  src={`/${item.foodType === 'non-veg' ? 'nonveg' : item.foodType}.png`}
                                  alt={item.foodType}
                                  className="w-4 h-4 object-contain flex-shrink-0"
                                />
                              )}
                              <span className="text-slate-700 font-medium">{item.name}</span>
                            </div>
                            <Badge variant="secondary" className="bg-slate-200 text-slate-700 ml-2">
                              ×{item.quantity}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex justify-between items-center pt-3 border-t border-slate-100">
                      <span className="text-sm font-semibold text-slate-600">Total Amount</span>
                      <span className="text-2xl font-bold text-slate-900">₹{order.total.toFixed(2)}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}

              {filteredOrders.length === 0 && (
                <Card className="border-slate-200">
                  <CardContent className="text-center py-16">
                    <div className="w-20 h-20 mx-auto mb-6 bg-slate-100 rounded-full flex items-center justify-center">
                      <Package className="w-10 h-10 text-slate-400" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2">No orders found</h3>
                    <p className="text-slate-500 text-sm mb-8 max-w-sm mx-auto">
                      {searchTerm
                        ? 'Try adjusting your search criteria or filters to find what you\'re looking for'
                        : "You haven't placed any orders yet. Start browsing our menu and place your first order!"}
                    </p>
                    {!searchTerm && (
                      <Link href="/menu">
                        <Button className="bg-slate-900 hover:bg-slate-800 text-white px-8 py-6 text-base font-semibold">
                          Browse Menu
                        </Button>
                      </Link>
                    )}
                    {searchTerm && (
                      <Button
                        variant="outline"
                        onClick={() => setSearchTerm('')}
                        className="border-slate-300 text-slate-700 hover:bg-slate-50"
                      >
                        Clear Search
                      </Button>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          </>
        )}

        {/* Bottom spacing */}
        <div className="pb-8"></div>
      </div>
    </div>
  );
}
