'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { ArrowLeft, ShoppingCart, Minus, Plus, Star, Coffee, Hamburger } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { MenuItem } from '@/data/menu';

export default function ProductPage() {
  const params = useParams();
  const router = useRouter();
  const productId = params.id as string;
  
  const [product, setProduct] = useState<MenuItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const { state, addItem, updateQuantity } = useCart();

  // Add authentication check
  useEffect(() => {
    const checkAuth = async () => {
      if (typeof window === 'undefined') return;
      
      try {
        // Check if user is authenticated via cookie
        const response = await fetch('/api/check-auth-customer');
        const data = await response.json();

        if (data.success && data.user) {
          // User is authenticated
          setIsAuthChecking(false);
        } else {
          // Not authenticated, redirect to login
          router.replace('/phone-login');
        }
      } catch (error) {
        console.error('Error checking auth:', error);
        router.replace('/phone-login');
      }
    };

    checkAuth();
  }, [router]);

  useEffect(() => {
    if (isAuthChecking) return; // Don't fetch product until auth is checked
    
    const fetchProduct = async () => {
      try {
        setIsLoading(true);
        const response = await fetch('/api/menu');
        
        if (!response.ok) {
          throw new Error('Failed to fetch menu data');
        }

        const data = await response.json();
        const foundProduct = data.items?.find((item: MenuItem) => item.id === productId);
        
        if (!foundProduct) {
          setError('Product not found');
        } else {
          setProduct(foundProduct);
        }
      } catch (err) {
        console.error('Error fetching product:', err);
        setError('Failed to load product');
      } finally {
        setIsLoading(false);
      }
    };

    if (productId) {
      fetchProduct();
    }
  }, [productId, isAuthChecking]);

  const getCartQuantity = (itemId: string) => {
    const cartItem = state.items.find(i => i.id === itemId);
    return cartItem ? cartItem.quantity : 0;
  };

  const handleAddToCart = () => {
    if (product) {
      addItem(product);
    }
  };

  const handleUpdateQuantity = (newQuantity: number) => {
    if (product && newQuantity >= 0) {
      updateQuantity(product.id, newQuantity);
    }
  };

  // Show auth checking state
  if (isAuthChecking) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="relative w-20 h-20 mx-auto mb-4">
            <div className="absolute inset-0 border-4 border-gray-200 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-gray-900 rounded-full border-t-transparent animate-spin"></div>
            <Coffee className="absolute inset-0 m-auto w-8 h-8 text-gray-900" />
          </div>
          <p className="text-gray-900 font-semibold">Checking authentication...</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="relative w-20 h-20 mx-auto mb-4">
            <div className="absolute inset-0 border-4 border-gray-200 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-gray-900 rounded-full border-t-transparent animate-spin"></div>
            <Hamburger className="absolute inset-0 m-auto w-8 h-8 text-gray-900" />
          </div>
          <p className="text-gray-900 font-semibold">Loading product...</p>
          <p className="text-gray-500 text-sm mt-1">Please wait</p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-4">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Product Not Found</h2>
          <p className="text-gray-500 mb-6">{error || 'The product you are looking for does not exist.'}</p>
          <button
            onClick={() => router.push('/menu')}
            className="bg-gray-900 text-white px-6 py-3 rounded-xl font-semibold hover:bg-gray-800 transition-colors"
          >
            Back to Menu
          </button>
        </div>
      </div>
    );
  }

  const quantity = getCartQuantity(product.id);
  const originalPrice = Math.floor(product.price * 2.5);
  const savings = originalPrice - product.price;
  const discountPercent = Math.round(((originalPrice - product.price) / originalPrice) * 100);

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white border-b border-gray-200">
        <div className="flex items-center justify-between px-4 py-4">
          <button
            onClick={() => router.back()}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
          >
            <ArrowLeft className="w-6 h-6 text-gray-900" />
          </button>
          
          {state.items.length > 0 && (
            <button
              onClick={() => router.push('/cart')}
              className="relative w-10 h-10 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
            >
              <ShoppingCart className="w-6 h-6 text-gray-900" />
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#ff326a] text-white text-xs font-bold rounded-full flex items-center justify-center">
                {state.items.reduce((sum, item) => sum + item.quantity, 0)}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Product Image */}
      <div className="relative w-full aspect-square bg-gray-50">
        <Image
          src={product.image}
          alt={product.name}
          fill
          className="object-cover"
          priority
        />
        
        {/* Food Type Icon */}
        {product.foodType && (
          <div className="absolute top-4 right-4 w-6 h-6 p-1">
            <Image
              src={`/${product.foodType === 'non-veg' ? 'nonveg' : product.foodType}.png`}
              alt={product.foodType}
              width={24}
              height={24}
              className="object-contain"
            />
          </div>
        )}

        {/* Sold out overlay */}
        {!product.available && (
          <>
            <div className="absolute inset-0 bg-white/50 z-[1]"></div>
            <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-[#f3f5f7] text-[#586274] border-[0.5px] border-[#dfe4ec] rounded-b-md px-3 py-1 text-sm font-medium whitespace-nowrap z-[2]">
              Sold out
            </div>
          </>
        )}
      </div>

      {/* Product Details */}
      <div className="px-4 py-6">
        {/* Product Name */}
        <h1 className="text-2xl font-bold text-gray-900 mb-2">{product.name}</h1>

        {/* Category */}
        <p className="text-sm text-gray-500 mb-4 capitalize">{product.category}</p>


        {/* Price Section */}
        <div className="bg-gray-50 rounded-xl p-4 mb-6">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <span className="text-2xl font-bold text-gray-900">₹{product.price}</span>
              <span className="text-lg text-gray-400 line-through">₹{originalPrice}</span>
            </div>
            <div className="bg-green-100 px-3 py-1 rounded-full">
              <span className="text-green-700 font-semibold text-sm">{discountPercent}% Off</span>
            </div>
          </div>
          <p className="text-xs text-gray-500">MRP ₹{originalPrice} (incl. of all taxes)</p>
          <p className="text-xs text-green-600 font-medium mt-1">You save ₹{savings}!</p>
        </div>

        {/* Description */}
        <div className="mb-6">
          <h2 className="text-lg font-bold text-gray-900 mb-3">About this item</h2>
          <p className="text-gray-600 leading-relaxed">{product.description}</p>
        </div>

        {/* Tags */}
        {product.tags && product.tags.length > 0 && (
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-gray-900 mb-2">Tags</h3>
            <div className="flex flex-wrap gap-2">
              {product.tags.map((tag, index) => (
                <span
                  key={index}
                  className="px-3 py-1 bg-gray-100 text-gray-700 text-xs font-medium rounded-full"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Delivery Info */}
        <div className="bg-[#faf1e2] rounded-xl p-4 mb-6">
          <div className="flex items-center gap-2">
            <span className="text-lg">⚡</span>
            <div>
              <p className="text-sm font-semibold text-gray-900">Get in 20 minutes</p>
              <p className="text-xs text-gray-600">Central Perk Cafe, Chennai</p>
            </div>
          </div>
        </div>
      </div>

      {/* Add to Cart Button - Fixed at bottom */}
      {product.available && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-4 z-20">
          {quantity === 0 ? (
            <motion.button
              onClick={handleAddToCart}
              className="w-full bg-[#ff326a] text-white py-4 rounded-xl font-semibold text-lg flex items-center justify-center gap-2 shadow-lg"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: "spring", stiffness: 400, damping: 17 }}
            >
              <ShoppingCart className="w-5 h-5" />
              Add to Cart - ₹{product.price}
            </motion.button>
          ) : (
            <div className="flex items-center justify-between">
              <motion.div 
                className="flex items-center gap-4 bg-[#ff326a] rounded-xl px-4 py-3 shadow-lg"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 500, damping: 25 }}
              >
                <motion.button
                  onClick={() => handleUpdateQuantity(quantity - 1)}
                  className="w-8 h-8 bg-white rounded-full flex items-center justify-center text-[#ff326a] font-bold"
                  whileTap={{ scale: 0.85 }}
                >
                  <Minus className="w-4 h-4" />
                </motion.button>
                <span className="text-white font-bold text-lg min-w-[30px] text-center">
                  {quantity}
                </span>
                <motion.button
                  onClick={() => handleUpdateQuantity(quantity + 1)}
                  className="w-8 h-8 bg-white rounded-full flex items-center justify-center text-[#ff326a] font-bold"
                  whileTap={{ scale: 0.85 }}
                >
                  <Plus className="w-4 h-4" />
                </motion.button>
              </motion.div>

              <motion.button
                onClick={() => router.push('/cart')}
                className="flex-1 ml-3 bg-gray-900 text-white py-4 rounded-xl font-semibold text-lg flex items-center justify-center gap-2"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                View Cart
                <span className="bg-white text-gray-900 px-2 py-0.5 rounded-full text-sm font-bold">
                  ₹{state.total}
                </span>
              </motion.button>
            </div>
          )}
        </div>
      )}

      {/* Spacing for fixed button */}
      {product.available && <div className="h-24" />}
    </div>
  );
}
