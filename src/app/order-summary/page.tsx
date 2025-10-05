'use client';

import { useEffect, useState } from 'react';
import { CheckCircle, Clock, ArrowLeft, Coffee, MapPin, Phone, User, Download, Printer, ChevronRight } from 'lucide-react';
import Link from 'next/link';

export default function OrderSummaryPage() {
  const [order, setOrder] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const summary = localStorage.getItem('orderSummary');
      if (summary) {
        setOrder(JSON.parse(summary));
      }
      // Simulate loading for smooth transition
      setTimeout(() => setIsLoading(false), 800);
    }
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="relative w-20 h-20 mx-auto mb-4">
            <div className="absolute inset-0 border-4 border-emerald-200 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-emerald-600 rounded-full border-t-transparent animate-spin"></div>
          </div>
          <p className="text-gray-600 font-medium">Loading order details...</p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="text-center bg-white rounded-3xl p-8 shadow-sm max-w-sm w-full border border-gray-100">
          <div className="mb-6 flex justify-center">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center">
              <Coffee className="w-10 h-10 text-gray-400" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-3">No Order Found</h2>
          <p className="text-gray-500 mb-6">
            Please place an order first to view your order summary.
          </p>
          <Link href="/menu">
            <button className="w-full bg-gray-900 hover:bg-gray-800 text-white py-3 rounded-xl font-semibold transition-all duration-200 active:scale-[0.98]">
              Browse Menu
            </button>
          </Link>
        </div>
      </div>
    );
  }

  const calculateOriginalTotal = () => {
    return order.items.reduce((sum: number, item: any) => {
      const originalPrice = Math.floor(Number(item.price) * 2.5);
      return sum + (originalPrice * item.quantity);
    }, 0);
  };

  const originalTotal = calculateOriginalTotal();
  const savings = originalTotal - order.total;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="px-4 py-4 flex items-center">
          <Link href="/menu">
            <button className="p-2 -ml-2 hover:bg-gray-100 rounded-full transition-colors" title="Back to menu">
              <ArrowLeft className="w-5 h-5 text-gray-700" />
            </button>
          </Link>
          <h1 className="text-lg font-semibold text-gray-900 ml-3">Order Confirmed</h1>
        </div>
      </div>

      <div className="px-4 py-6 pb-24">
        {/* Success Animation */}
        <div className="bg-white rounded-3xl p-8 mb-4 text-center shadow-sm border border-gray-100">
          <div className="relative inline-flex items-center justify-center mb-4">
            <div className="absolute inset-0 bg-emerald-100 rounded-full animate-ping opacity-75"></div>
            <div className="relative w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center">
              <CheckCircle className="w-12 h-12 text-emerald-600" strokeWidth={2.5} />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Order Placed Successfully!</h2>
          <p className="text-gray-500">Thank you for your order</p>
        </div>

        {/* Order ID Card */}
        <div className="bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 rounded-3xl p-6 mb-4 shadow-lg">
          <div className="text-center text-white">
            <p className="text-sm opacity-70 mb-2 uppercase tracking-wider">Order ID</p>
            <p className="text-3xl font-bold mb-5 tracking-wide">{order.billId}</p>
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/20">
              <div className="flex items-center justify-center space-x-2 mb-3">
                <User className="w-5 h-5 opacity-70" />
                <p className="font-semibold text-lg">{order.customerName}</p>
              </div>
              <div className="flex items-center justify-center space-x-2 text-sm opacity-90">
                <Phone className="w-4 h-4" />
                <p>{order.phno}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Status Timeline */}
        <div className="bg-white rounded-3xl p-6 mb-4 shadow-sm border border-gray-100">
          <div className="flex items-start space-x-4">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center">
                <Clock className="w-6 h-6 text-amber-600" />
              </div>
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900 text-lg mb-1">Preparing your order</h3>
              <p className="text-gray-500 text-sm mb-3">Your food is being prepared with care</p>
              <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                <div className="flex items-center justify-between">
                  <span className="text-amber-800 font-medium text-sm">Estimated Time</span>
                  <span className="text-amber-900 font-bold">15-20 mins</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Order Items */}
        <div className="bg-white rounded-3xl p-5 mb-4 shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center justify-between">
            <span>Order Items</span>
            <span className="text-sm font-normal text-gray-500">{order.items.length} items</span>
          </h3>
          <div className="space-y-3">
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
        <div className="bg-white rounded-3xl p-5 mb-4 shadow-sm border border-gray-100">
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
        <div className="space-y-3">
          <Link href="/menu">
            <button className="w-full bg-gray-900 hover:bg-gray-800 text-white py-4 rounded-2xl font-semibold text-base transition-all duration-200 active:scale-[0.98] flex items-center justify-center space-x-2">
              <span>Order More Items</span>
              <ChevronRight className="w-5 h-5" />
            </button>
          </Link>
          
          <button
            onClick={() => window.print()}
            className="w-full bg-white border-2 border-gray-200 hover:bg-gray-50 text-gray-700 py-4 rounded-2xl font-semibold transition-all duration-200 active:scale-[0.98] flex items-center justify-center space-x-2"
          >
            <Printer className="w-5 h-5" />
            <span>Print Receipt</span>
          </button>

          <Link href="/orders">
            <button className="w-full bg-white border-2 border-gray-200 hover:bg-gray-50 text-gray-700 py-4 rounded-2xl font-semibold transition-all duration-200 active:scale-[0.98] flex items-center justify-center space-x-2">
              <Clock className="w-5 h-5" />
              <span>View All Orders</span>
            </button>
          </Link>
        </div>

        {/* Info Footer */}
        <div className="text-center mt-6 px-4">
          <p className="text-xs text-gray-400">
            💡 Take a screenshot of this page for your records
          </p>
        </div>
      </div>
    </div>
  );
}
