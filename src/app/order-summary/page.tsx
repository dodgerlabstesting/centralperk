'use client';

import { useEffect, useState } from 'react';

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
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-100 to-yellow-100">
        <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-sm text-center">
          <h2 className="text-2xl font-bold text-orange-700 mb-4">No Order Found</h2>
          <p className="text-gray-600 mb-6">Please place an order first.</p>
          <a
            href="/menu"
            className="inline-block bg-orange-500 hover:bg-orange-600 text-white px-6 py-2 rounded-xl font-semibold transition"
          >
            Back to Menu
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-100 to-yellow-100 px-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md flex flex-col gap-4">
        <h2 className="text-3xl font-extrabold text-orange-700 mb-2 text-center">
          Order ID: <span className="text-4xl text-orange-900">{order.billId}</span>
        </h2>
        <div className="mb-2 text-center">
          <div className="font-semibold text-lg text-gray-800">{order.customerName}</div>
          <div className="text-sm text-gray-500">{order.phno} | {order.email}</div>
        </div>
        <div>
          <h3 className="text-lg font-bold text-orange-600 mb-2">Order Details</h3>
          <ul className="space-y-2">
            {order.items.map((item: any, idx: number) => (
              <li key={idx} className="flex justify-between text-gray-700">
                <span>{item.name}</span>
                <span className="font-semibold">x{item.quantity}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-4 text-xl font-bold text-orange-800 text-center">
          Total: ₹{order.total.toFixed(2)}
        </div>
        <div className="mt-6 text-center text-gray-700 font-medium">
          Your order will be ready in a few minutes.<br />
          You'll get a notification once it is ready.
        </div>
        <a
            href="/menu"
            className="inline-block bg-orange-500 hover:bg-orange-600 text-white px-6 py-2 rounded-xl font-semibold transition text-center  "
          >
            Back to Menu
          </a>

          <p className='text-sm text-gray-300 text-center'>It is recommended to screenshot this page</p>
      </div>
    </div>
  );
}
