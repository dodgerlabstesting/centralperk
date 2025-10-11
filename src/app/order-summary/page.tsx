'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle, Clock, ArrowLeft, Coffee, MapPin, Phone, User, Download, ChevronRight, Receipt, Package, Sparkles, CreditCard, FileText, Printer } from 'lucide-react';
import Link from 'next/link';

export default function OrderSummaryPage() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [order, setOrder] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const handlePrintReceipt = () => {
    window.print();
  };

  useEffect(() => {
    const checkAuthAndLoadOrder = async () => {
      if (typeof window === 'undefined') return;
      
      try {
        // Check authentication first
        const authResponse = await fetch('/api/check-auth-customer');
        const authData = await authResponse.json();

        if (!authData.success || !authData.user) {
          router.replace('/phone-login');
          return;
        }

        // Store user info in localStorage for UI
        localStorage.setItem('userName', authData.user.userName);
        localStorage.setItem('userPhno', authData.user.userPhno);

        // Load order summary
        const summary = localStorage.getItem('orderSummary');
        if (summary) {
          setOrder(JSON.parse(summary));
        }
        
        // Simulate loading for smooth transition
        setTimeout(() => setIsLoading(false), 800);
      } catch (error) {
        console.error('Error checking auth:', error);
        router.replace('/phone-login');
      }
    };

    checkAuthAndLoadOrder();
  }, [router]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="relative w-20 h-20 mx-auto mb-4">
            <div className="absolute inset-0 border-4 border-gray-200 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-gray-900 rounded-full border-t-transparent animate-spin"></div>
            <Coffee className="absolute inset-0 m-auto w-8 h-8 text-gray-900" />
          </div>
          <p className="text-gray-900 font-semibold">Loading your order...</p>
          <p className="text-gray-500 text-sm mt-1">Please wait</p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-4">
        <div className="text-center bg-white rounded-3xl p-10 shadow-lg max-w-md w-full border border-gray-200">
          <div className="mb-6 flex justify-center">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center">
              <Coffee className="w-12 h-12 text-gray-600" />
            </div>
          </div>
          <h2 className="text-3xl font-bold text-gray-900 mb-3">No Order Found</h2>
          <p className="text-gray-600 mb-8 leading-relaxed">
            It looks like you haven&apos;t placed an order yet. Start exploring our delicious menu!
          </p>
          <Link href="/menu">
            <button className="w-full bg-gray-900 hover:bg-gray-800 text-white py-4 rounded-2xl font-semibold transition-all duration-200 active:scale-[0.98]">
              Browse Menu
            </button>
          </Link>
        </div>
      </div>
    );
  }

  const calculateOriginalTotal = () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return order.items.reduce((sum: number, item: any) => {
      const originalPrice = Math.floor(Number(item.price) * 2.5);
      return sum + (originalPrice * item.quantity);
    }, 0);
  };

  const originalTotal = calculateOriginalTotal();
  const savings = originalTotal - order.total;

  return (
    <>
      <style jsx global>{`
        @media print {
          body {
            background: white !important;
          }
          .no-print {
            display: none !important;
          }
          .print-only {
            display: block !important;
          }
          .rounded-3xl, .rounded-2xl, .rounded-xl {
            border-radius: 8px !important;
          }
          .shadow-sm, .shadow-lg, .shadow-xl {
            box-shadow: none !important;
          }
          .border-2 {
            border-width: 1px !important;
          }
          @page {
            margin: 1cm;
          }
        }
        .print-only {
          display: none;
        }
      `}</style>
      
      <div className="min-h-screen bg-white">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 sticky top-0 z-10 no-print">
          <div className="px-4 py-4 flex items-center max-w-4xl mx-auto">
            <Link href="/menu">
              <button className="p-2 -ml-2 hover:bg-gray-100 rounded-xl transition-all duration-200" title="Back to menu">
                <ArrowLeft className="w-5 h-5 text-gray-700" />
              </button>
            </Link>
            <div className="flex-1 text-center">
              <h1 className="text-lg font-bold text-gray-900">Order Confirmed</h1>
            </div>
            <div className="w-9"></div>
          </div>
        </div>
        
        {/* Print Header - Only visible when printing */}
        <div className="print-only text-center py-6 border-b-2 border-gray-300">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">CENTRAL PERK CAFE</h1>
          <p className="text-gray-600">Order Receipt</p>
        </div>

      <div className="px-4 py-6 pb-24 max-w-4xl mx-auto">
        {/* Success Animation */}
        <div className="bg-white rounded-3xl p-8 mb-4 text-center shadow-sm border border-gray-200">
          <div className="relative inline-flex items-center justify-center mb-4">
            <div className="absolute inset-0 bg-emerald-100 rounded-full animate-ping opacity-75"></div>
            <div className="relative w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center">
              <CheckCircle className="w-12 h-12 text-emerald-600" strokeWidth={2.5} />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Order Placed Successfully!</h2>
          <p className="text-gray-600">Your delicious items are being prepared</p>
        </div>

        {/* Order ID Card - Professional Design */}
        <div className="bg-white rounded-3xl p-6 mb-4 shadow-sm border-2 border-blue-100">
          {/* Order ID Section */}
          <div className="bg-blue-50 rounded-2xl p-5 mb-4">
            <div className="text-center">
              <div className="flex items-center justify-center space-x-2 mb-2">
                <Receipt className="w-4 h-4 text-blue-600" />
                <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider">Order ID</p>
              </div>
              <p className="text-3xl font-bold text-gray-900 tracking-wide">{order.billId}</p>
            </div>
          </div>

          {/* Customer Details */}
          <div className="space-y-3">
            {/* Name */}
            <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-xl">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <User className="w-5 h-5 text-blue-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-gray-500 font-medium mb-0.5">Customer Name</p>
                <p className="text-gray-900 font-semibold text-sm truncate">{order.customerName}</p>
              </div>
            </div>

            {/* Phone */}
            <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-xl">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <Phone className="w-5 h-5 text-green-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-gray-500 font-medium mb-0.5">Contact Number</p>
                <p className="text-gray-900 font-semibold text-sm">{order.phno}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Status Timeline */}
        <div className="bg-white rounded-3xl p-5 mb-4 shadow-sm border border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
              <Clock className="w-5 h-5 text-amber-600" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900 mb-1">Preparing Your Order</h3>
              <p className="text-gray-500 text-sm">Estimated time: 15-20 minutes</p>
            </div>
          </div>
        </div>

        {/* Order Items */}
        <div className="bg-white rounded-3xl p-5 mb-4 shadow-sm border border-gray-200">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center justify-between">
            <span>Order Items</span>
            <span className="text-sm font-normal text-gray-500">{order.items.length} {order.items.length === 1 ? 'item' : 'items'}</span>
          </h3>
          <div className="space-y-3">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {order.items.map((item: any, idx: number) => {
              const originalPrice = Math.floor(Number(item.price) * 2.5);
              const itemSavings = (originalPrice - Number(item.price)) * item.quantity;

              return (
                <div key={idx} className="flex items-center space-x-3 py-3 border-b border-gray-100 last:border-0">
                  {/* Item Image */}
                  <div className="relative w-16 h-16 flex-shrink-0 bg-gray-100 rounded-xl overflow-hidden">
                    {item.image && (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    )}
                    {/* Food Type Badge */}
                    {item.foodType && (
                      <div className="absolute bottom-1 right-1 w-4 h-4 bg-white rounded-sm shadow-sm p-0.5">
                        <img
                          src={`/${item.foodType === 'non-veg' ? 'nonveg' : item.foodType}.png`}
                          alt={item.foodType}
                          className="w-full h-full object-contain"
                        />
                      </div>
                    )}
                  </div>

                  {/* Item Details */}
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-gray-900 text-sm mb-1 truncate">{item.name}</h4>
                    <div className="flex items-center space-x-2">
                      <span className="text-xs text-gray-500">Qty: {item.quantity}</span>
                      {itemSavings > 0 && (
                        <span className="text-xs text-emerald-600 font-medium">
                          Saved ₹{itemSavings}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Price */}
                  <div className="text-right flex-shrink-0">
                    <p className="font-bold text-gray-900">₹{(Number(item.price) * item.quantity).toFixed(2)}</p>
                    {originalPrice > item.price && (
                      <p className="text-xs text-gray-400 line-through">₹{(originalPrice * item.quantity).toFixed(2)}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bill Details */}
        <div className="bg-white rounded-3xl p-5 mb-4 shadow-sm border border-gray-200">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Bill Details</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-600">Item Total</span>
              <span className="text-gray-900 font-medium">₹{order.total.toFixed(2)}</span>
            </div>
            
            {savings > 0 && (
              <>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-600">Original Total</span>
                  <span className="text-gray-400 line-through">₹{originalTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-emerald-600 font-medium">You Saved</span>
                  <span className="text-emerald-600 font-bold">-₹{savings.toFixed(2)}</span>
                </div>
              </>
            )}

            <div className="border-t border-gray-200 pt-3 mt-3">
              <div className="flex justify-between items-center">
                <span className="text-base font-bold text-gray-900">Total Amount</span>
                <span className="text-2xl font-bold text-gray-900">₹{order.total.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {savings > 0 && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 mt-4">
              <p className="text-emerald-800 font-semibold text-center">
                🎉 You saved ₹{savings.toFixed(2)} on this order!
              </p>
            </div>
          )}
        </div>

        {/* Pickup Instructions */}
        <div className="bg-blue-50 border border-blue-200 rounded-3xl p-5 mb-4">
          <div className="flex items-start space-x-3">
            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
              <MapPin className="w-5 h-5 text-blue-600" />
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-blue-900 mb-2">Pickup Instructions</h4>
              <p className="text-blue-700 text-sm leading-relaxed">
                Your order will be prepared fresh and ready for pickup. Please show this order ID at the counter when collecting your order.
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3 no-print">
          <Link href="/menu">
            <button className="w-full bg-gray-900 hover:bg-gray-800 text-white py-4 rounded-2xl font-semibold text-base transition-all duration-200 active:scale-[0.98] flex items-center justify-center space-x-2">
              <span>Order More Items</span>
              <ChevronRight className="w-5 h-5" />
            </button>
          </Link>
          
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={handlePrintReceipt}
              className="w-full bg-white border-2 border-gray-200 hover:bg-gray-50 text-gray-700 py-4 rounded-2xl font-semibold transition-all duration-200 active:scale-[0.98] flex items-center justify-center space-x-2"
            >
              <Printer className="w-5 h-5" />
              <span>Print Receipt</span>
            </button>

            <Link href="/orders" className="w-full">
              <button className="w-full bg-white border-2 border-gray-200 hover:bg-gray-50 text-gray-700 py-4 rounded-2xl font-semibold transition-all duration-200 active:scale-[0.98] flex items-center justify-center space-x-2">
                <Clock className="w-5 h-5" />
                <span>My Orders</span>
              </button>
            </Link>
          </div>
        </div>
        
        {/* Print Footer - Only visible when printing */}
        <div className="print-only text-center mt-8 pt-6 border-t-2 border-gray-300">
          <p className="text-gray-600 mb-1">Thank you for your order!</p>
          <p className="text-gray-500 text-sm">Visit us again soon!</p>
        </div>
      </div>
      </div>
    </>
  );
}
