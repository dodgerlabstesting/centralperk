'use client';

import { useCart } from '@/context/CartContext';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Coffee,
  Croissant,
  Sandwich,
  Cake,
  GlassWater,
  ShoppingCart,
  Trash2,
  PartyPopper,
  ChevronLeft,
  Clock,
  Plus,
  Minus
} from 'lucide-react';

export default function CartPage() {
  const { state, updateQuantity, removeItem, clearCart } = useCart();
  const router = useRouter();

  const handleQuantityChange = (id: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeItem(id);
    } else {
      updateQuantity(id, newQuantity);
    }
  };

  const handleCheckout = async () => {
    // Get user info from localStorage
    const customerName = typeof window !== 'undefined' ? localStorage.getItem('userName') || '' : '';
    const phno = typeof window !== 'undefined' ? localStorage.getItem('userPhno') || '' : '';

    // Prepare order items with quantity
    const items = state.items.map(item => ({
      name: item.name,
      quantity: item.quantity
    }));

    // Prepare order object
    const order = {
      customerName,
      phno,
      items,
      total: state.total,
      // id, status, timestamp will be set by the API
    };

    // Send order to backend
    const res = await fetch('/api/place-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order)
    });
    const data = await res.json();
    console.log(data);
    if (data.success) {
      // Save order summary to localStorage for the summary page
      if (typeof window !== 'undefined') {
        localStorage.setItem('orderSummary', JSON.stringify({
          billId: data.id,
          customerName,
          phno,
          items,
          total: state.total,
        }));
      }
      clearCart();
      router.replace('/order-summary');
    } else {
      alert('Failed to place order. Please try again.');
    }
  };

  if (state.items.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-white">
        <div className="text-center max-w-sm w-full">
          <div className="mb-6 flex justify-center">
            <div className="w-32 h-32 bg-gray-100 rounded-3xl flex items-center justify-center">
              <div className="relative">
                <ShoppingCart className="w-16 h-16 text-gray-400" strokeWidth={1.5} />
                <div className="absolute -top-1 -right-1 w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                  <Plus className="w-5 h-5 text-gray-500" strokeWidth={2.5} />
                </div>
              </div>
            </div>
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Your cart is empty</h2>
          <p className="text-gray-500 mb-8 text-sm">
            Add items to get started
          </p>
          <Link href="/menu">
            <button className="w-full bg-[#1e242e] hover:bg-[#2a3139] text-white py-4 rounded-2xl font-semibold transition-all duration-200 active:scale-95">
              Browse Products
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
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-2">
            <Link href="/menu">
              <button className="p-1" title="Back to menu">
                <ChevronLeft className="w-6 h-6 text-gray-600" />
              </button>
            </Link>
            <h1 className="text-lg font-bold text-gray-900">Cart</h1>
          </div>
          <button
            onClick={clearCart}
            className="text-red-600 text-sm font-medium hover:text-red-700"
          >
            Clear All
          </button>
        </div>

        {/* Cart Items */}
        <div className="mb-6">
          <div className="space-y-4">
            {state.items.map((item) => {
              const originalPrice = Math.floor(Number(item.price) * 2.5);

              return (
                <div key={item.id} className="flex items-center space-x-3 bg-white rounded-2xl p-3 border border-gray-100 shadow-sm">
                  <div className="w-16 h-16 bg-gray-100 rounded-xl overflow-hidden relative">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                    {/* Food Type Icon */}
                    {item.foodType && (
                      <div className="absolute top-1 right-1 w-4 h-4 bg-white rounded-sm shadow-sm p-0.5">
                        <img
                          src={`/${item.foodType === 'non-veg' ? 'nonveg' : item.foodType}.png`}
                          alt={item.foodType}
                          className="w-full h-full object-contain"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-gray-900 truncate text-sm">{item.name}</h3>
                    <p className="text-xs text-gray-500">{item.quantity} Piece</p>
                    <p className="text-xs text-green-600 font-medium">
                      SAVE ₹{Math.floor((originalPrice - Number(item.price)) * item.quantity)}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="font-bold text-gray-900">₹{Number(item.price) * item.quantity}</p>
                    <p className="text-xs text-gray-500 line-through">₹{originalPrice * item.quantity}</p>
                  </div>

                  <div className="flex items-center">
                    <div className="flex items-center gap-2 w-fit bg-[#f9105e] rounded-lg py-1.5 px-4 shadow-[1px_1px_0_#f9105e]">
                      <button
                        onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                        className="w-4 h-4 text-[#f9105e]"
                      >
                        <Minus className="w-4 h-4 text-white" />
                      </button>
                      <span className="text-white font-bold text-md">{item.quantity}</span>
                      <button
                        onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                        className="w-4 h-4 text-[#f9105e]"
                      >
                        <Plus className="w-4 h-4 text-white" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Add More Items */}
        <Link href="/menu">
          <button className="w-full bg-black text-white py-3 rounded-xl font-medium flex items-center justify-center space-x-2 mb-6">
            <Plus className="w-5 h-5" />
            <span>Add More Items</span>
          </button>
        </Link>

        {/* Order Summary - Sticky Bottom */}
        <div className="bg-gray-50 rounded-xl p-4 sticky bottom-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-900">Bill summary</h3>
            <div className="text-right">
              <p className="text-lg font-bold text-gray-900">₹{state.total.toFixed(2)}</p>
              <p className="text-xs text-gray-500">Total amount</p>
            </div>
          </div>

          <div className="space-y-2 text-sm mb-4">
            <div className="flex justify-between">
              <span className="text-gray-600">Item Total</span>
              <span className="text-gray-900">₹{state.total.toFixed(2)}</span>
            </div>
          </div>

          <div className="border-t border-gray-200 mt-3 pt-3">
            <div className="flex justify-between items-center mb-3">
              <span className="font-semibold text-gray-900">To Pay</span>
              <div className="text-right">
                <span className="text-xs text-gray-500 line-through">₹{(state.total * 2.5).toFixed(2)}</span>
                <span className="text-lg font-bold text-gray-900 ml-2">₹{state.total.toFixed(2)}</span>
              </div>
            </div>

            <div className="bg-green-100 rounded-lg p-2 mb-4">
              <p className="text-green-700 font-medium text-sm">
                Total Savings: ₹{Math.floor(state.total * 1.5)}
              </p>
            </div>
          </div>

          <button
            onClick={handleCheckout}
            className="w-full bg-[#ef4372] hover:bg-[#e00951] text-white py-4 rounded-xl font-bold text-lg shadow-[1px_1px_0_#f9105e] transition-all duration-300 active:scale-95 flex items-center justify-center gap-2"
          >
            Place Order <PartyPopper className="w-5 h-5" />
          </button>

          <p className="text-sm text-gray-700 font-medium text-center mt-3">
            Your order will be prepared fresh and ready for pickup
          </p>
        </div>
      </div>
    </div>
  );
}
