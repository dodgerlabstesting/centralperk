'use client';

import { useCart } from '@/context/CartContext';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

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
    const email = typeof window !== 'undefined' ? localStorage.getItem('userEmail') || '' : '';

    // Prepare order items with quantity
    const items = state.items.map(item => ({
      name: item.name,
      quantity: item.quantity
    }));

    // Prepare order object
    const order = {
      customerName,
      phno,
      email,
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

    console.log("ID", data.id);
    if (data.success) {
      // Save order summary to localStorage for the summary page
      if (typeof window !== 'undefined') {
        localStorage.setItem('orderSummary', JSON.stringify({
          billId: data.id,
          customerName,
          phno,
          email,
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
      <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 flex items-center justify-center px-4">
        <div className="text-center bg-white rounded-2xl p-8 shadow-lg max-w-sm w-full">
          <div className="text-6xl mb-6">🛒</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Your cart is empty</h2>
          <p className="text-gray-600 mb-6 text-sm">
            Looks like you haven&apos;t added anything to your cart yet. How about some coffee?
          </p>
          <Link href="/menu">
            <button className="w-full bg-orange-500 hover:bg-orange-600 text-white py-3 rounded-xl font-semibold shadow-lg transition-all duration-300 active:scale-95">
              Browse Menu
            </button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50">
      <div className="px-4 py-6">
        
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-orange-800 mb-2">
            Your Order
          </h1>
          <p className="text-gray-600 text-sm">
            Review your items and get ready for some Central Perk goodness!
          </p>
        </div>

        {/* Cart Items */}
        <div className="mb-6">
          <div className="bg-white rounded-2xl shadow-lg p-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-gray-800">Cart Items</h2>
              <button
                onClick={clearCart}
                className="text-red-500 text-sm font-medium"
              >
                Clear All
              </button>
            </div>

            <div className="space-y-3">
              {state.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 p-3 border border-orange-100 rounded-xl"
                >
                  {/* Item Icon */}
                  <div className="text-2xl">
                    {item.category === 'coffee' && '☕'}
                    {item.category === 'pastries' && '🥐'}
                    {item.category === 'sandwiches' && '🥪'}
                    {item.category === 'desserts' && '🍰'}
                    {item.category === 'beverages' && '🥤'}
                  </div>

                  {/* Item Details */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-800 text-sm truncate">{item.name}</h3>
                    <p className="text-xs text-gray-600">${item.price.toFixed(2)} each</p>
                    <p className="text-sm font-semibold text-orange-600">
                      ${(item.price * item.quantity).toFixed(2)}
                    </p>
                  </div>

                  {/* Quantity Controls */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                      className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-bold active:scale-95"
                    >
                      -
                    </button>
                    <span className="w-6 text-center font-semibold text-sm">{item.quantity}</span>
                    <button
                      onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                      className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 font-bold active:scale-95"
                    >
                      +
                    </button>
                  </div>

                  {/* Remove Button */}
                  <button
                    onClick={() => removeItem(item.id)}
                    className="text-red-500 p-2 active:scale-95"
                    title="Remove item"
                  >
                    🗑️
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Order Summary - Sticky Bottom */}
        <div className="bg-white rounded-2xl shadow-lg p-4 sticky bottom-4">
          <h2 className="text-lg font-bold text-gray-800 mb-4">Order Summary</h2>
          
          <div className="space-y-3 mb-4">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Items ({state.itemCount})</span>
              <span className="font-semibold">${state.total.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Service Fee</span>
              <span className="font-semibold">$1.99</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Tax</span>
              <span className="font-semibold">${(state.total * 0.08).toFixed(2)}</span>
            </div>
            <hr className="border-orange-200" />
            <div className="flex justify-between font-bold">
              <span>Total</span>
              <span className="text-orange-600">
                ${(state.total + 1.99 + state.total * 0.08).toFixed(2)}
              </span>
            </div>
          </div>

          <button
            onClick={handleCheckout}
            className="w-full bg-orange-500 hover:bg-orange-600 text-white py-4 rounded-xl font-semibold shadow-lg transition-all duration-300 active:scale-95"
          >
            Place Order 🎉
          </button>

          <p className="text-xs text-gray-500 text-center mt-3">
            Your order will be prepared fresh and delivered to your table
          </p>
        </div>

        {/* Continue Shopping */}
        <div className="text-center mt-6 pb-4">
          <Link href="/menu">
            <button className="text-orange-600 font-medium text-sm">
              ← Continue Shopping
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}
