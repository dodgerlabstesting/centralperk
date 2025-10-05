import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, X, LogOut, ClipboardList, Plus, Minus, Clock } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import Link from 'next/link';

interface MenuSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
}

export default function MenuSidebar({ isOpen, onClose, onLogout }: MenuSidebarProps) {
  const { state, removeItem, updateQuantity, clearCart } = useCart();

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 z-40"
          />

          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            className="fixed right-0 top-0 h-full w-full max-w-sm bg-white z-50 flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <div className="flex items-center space-x-2">
                <button onClick={onClose} className="p-1">
                  <X className="w-6 h-6 text-gray-600" />
                </button>
                <h1 className="text-lg font-bold text-gray-900">My Cart</h1>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
        

              {/* Cart Items */}
              <div className="px-4">
                {state.items.length === 0 ? (
                  <div className="text-center py-16">
                    <ShoppingBag className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Your cart is empty</h3>
                    <p className="text-gray-500 text-sm">Add items to get started</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {state.items.map((item) => {
                      const originalPrice = Math.floor(Number(item.price) * 2.5);

                      return (
                        <div key={item.id} className="flex items-center space-x-3 bg-white rounded-2xl p-3 border border-gray-100">
                          <div className="w-16 h-16 bg-gray-100 rounded-xl overflow-hidden">
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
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
                                onClick={() => {
                                  if (item.quantity === 1) {
                                    removeItem(item.id);
                                  } else {
                                    updateQuantity(item.id, item.quantity - 1);
                                  }
                                }}
                                className="w-4 h-4 text-[#f9105e]"
                              >
                                <Minus className="w-4 h-4 text-white" />
                              </button>
                              <span className="text-white font-bold text-md">{item.quantity}</span>
                              <button
                                onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                className="w-4 h-4 text-[#f9105e]"
                              >
                                <Plus className="w-4 h-4 text-white" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    {/* Add More Items */}
                    <button
                      onClick={onClose}
                      className="w-full bg-white border-2 border-gray-200 hover:bg-gray-50 text-gray-900 py-3 rounded-xl font-semibold flex items-center justify-center space-x-2 transition-all duration-200 active:scale-[0.98]"
                    >
                      <Plus className="w-5 h-5" />
                      <span>Add More Items</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Bill Summary & Checkout */}
            {state.items.length > 0 && (
              <div className="border-t border-gray-200 p-4 space-y-4">
                {/* Bill Summary */}
                <div className="bg-gray-50 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-gray-900">Bill summary</h3>
                    <div className="text-right">
                      <p className="text-lg font-bold text-gray-900">₹{state.total.toFixed(2)}</p>
                      <p className="text-xs text-gray-500">Total amount</p>
                    </div>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Item Total</span>
                      <span className="text-gray-900">₹{state.total.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="border-t border-gray-200 mt-3 pt-3">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-gray-900">To Pay</span>
                      <div className="text-right">
                        <span className="text-xs text-gray-500 line-through">₹{(state.total * 2.5).toFixed(2)}</span>
                        <span className="text-lg font-bold text-gray-900 ml-2">₹{state.total.toFixed(2)}</span>
                      </div>
                    </div>

                    <div className="bg-green-100 rounded-lg p-2 mt-2">
                      <p className="text-green-700 font-medium text-sm">
                        Total Savings: ₹{Math.floor(state.total * 1.5)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Checkout Button */}
                <Link href="/cart">
                  <button className="w-full bg-gray-900 hover:bg-gray-800 text-white py-4 rounded-xl font-bold text-lg shadow-lg transition-all duration-200 active:scale-[0.98]">
                    Proceed to Checkout
                  </button>
                </Link>
              </div>
            )}

            {/* My Orders & Logout */}
            <div className="border-t border-gray-200 p-4 space-y-3">
              <Link
                href="/orders"
                className="flex items-center space-x-3 py-2 px-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ClipboardList className="w-5 h-5 text-gray-600" />
                <span className="text-gray-900 font-medium">My Orders</span>
              </Link>

              <button
                onClick={onLogout}
                className="flex items-center space-x-3 py-2 px-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors w-full"
              >
                <LogOut className="w-5 h-5" />
                <span className="font-medium">Logout</span>
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}