'use client';

import { useEffect, useState } from 'react';
import { CheckCircle, Clock, ArrowLeft, Coffee } from 'lucide-react';
import Link from 'next/link';

export default function OrderSummaryPage() {
  const [order, setOrder] = useState<any>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const summary = localStorage.getItem('orderSummary');
      if (summary) {
        setOrder(JSON.parse(summary));
        localStorage.removeItem('orderSummary'); // Clean up after showing
      }
    }
  }, []);

  if (!order) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 flex items-center justify-center px-4">
        <div className="text-center bg-white rounded-2xl p-8 shadow-lg max-w-sm w-full">
          <div className="mb-6 flex justify-center">
            <Coffee className="w-16 h-16 text-pink-500" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-4">No Order Found</h2>
          <p className="text-gray-600 mb-6 text-sm">
            Please place an order first to view your order summary.
          </p>
          <Link href="/menu">
            <button className="w-full bg-pink-500 hover:bg-pink-600 text-white py-3 rounded-xl font-semibold shadow-lg transition-all duration-300 active:scale-95">
              Back to Menu
            </button>
          </Link>
        </div>
      </div>
    );
  }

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
          <h1 className="text-lg font-bold text-gray-900">Order Placed</h1>
          <div className="w-10"></div> {/* Spacer for center alignment */}
        </div>

        {/* Success Icon */}
        <div className="flex justify-center mb-8">
          <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center">
            <CheckCircle className="w-16 h-16 text-green-600" />
          </div>
        </div>

        {/* Order ID Card */}
        <div className="bg-gradient-to-r from-pink-500 to-pink-600 rounded-2xl p-6 mb-6 text-white">
          <div className="text-center">
            <p className="text-sm opacity-90 mb-2">Order ID</p>
            <p className="text-3xl font-bold mb-4">{order.billId}</p>
            <div className="bg-white bg-opacity-20 rounded-lg p-3">
              <p className="font-semibold text-lg">{order.customerName}</p>
              <p className="text-sm opacity-90">{order.phno} • {order.email}</p>
            </div>
          </div>
        </div>

        {/* Status Card */}
        <div className="bg-amber-50 rounded-2xl p-4 mb-6 border border-amber-200">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-amber-500 rounded-full flex items-center justify-center">
              <Clock className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-semibold text-gray-900">Preparing your order</p>
              <p className="text-sm text-amber-700">Estimated time: 15-20 minutes</p>
            </div>
          </div>
        </div>

        {/* Order Details */}
        <div className="bg-gray-50 rounded-2xl p-4 mb-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Order Details</h3>
          <div className="space-y-3">
            {order.items.map((item: any, idx: number) => (
              <div key={idx} className="flex justify-between items-center py-2">
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{item.name}</p>
                </div>
                <div className="text-right">
                  <span className="bg-pink-100 text-pink-700 px-2 py-1 rounded-full text-sm font-medium">
                    x{item.quantity}
                  </span>
                </div>
              </div>
            ))}
          </div>
          
          <div className="border-t border-gray-200 mt-4 pt-4">
            <div className="flex justify-between items-center">
              <span className="text-lg font-bold text-gray-900">Total Amount</span>
              <span className="text-2xl font-bold text-pink-600">₹{order.total.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-blue-50 rounded-2xl p-4 mb-6 border border-blue-200">
          <div className="text-center">
            <p className="text-blue-800 font-medium mb-2">
              🎉 Your order is confirmed!
            </p>
            <p className="text-blue-700 text-sm leading-relaxed">
              Your order will be prepared fresh and ready for pickup. 
              Please keep this order ID handy when collecting your order.
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3 mb-8">
          <Link href="/menu">
            <button className="w-full bg-pink-500 hover:bg-pink-600 text-white py-4 rounded-xl font-bold text-lg shadow-lg transition-all duration-300 active:scale-95">
              Order More Items
            </button>
          </Link>
          
          <button
            onClick={() => window.print()}
            className="w-full bg-gray-100 hover:bg-gray-200 text-gray-800 py-3 rounded-xl font-semibold transition-all duration-300 active:scale-95"
          >
            Print Receipt
          </button>
        </div>

        {/* Screenshot Reminder */}
        <div className="text-center">
          <p className="text-sm text-gray-400">
            💡 It is recommended to screenshot this page for your records
          </p>
        </div>
      </div>
    </div>
  );
}
