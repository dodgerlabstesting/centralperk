'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useCart } from '@/context/CartContext';
import { MenuItem, MenuCategory } from '@/data/menu';
import { Search, SearchX, Coffee, Croissant, Sandwich, Cake, GlassWater, Plus, Minus, ShoppingCart, Frown, LogOut, Menu as MenuIcon } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import MenuSidebar from '@/components/MenuSidebar';

export default function MenuPage() {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const { state, addItem, updateQuantity, removeItem } = useCart();
  const router = useRouter();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [menuStatus, setMenuStatus] = useState<'open' | 'closed'>('open');
  const [isStatusLoading, setIsStatusLoading] = useState(true);
  
  // Add state for menu data
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuCategories, setMenuCategories] = useState<MenuCategory[]>([]);
  const [isMenuLoading, setIsMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState<string | null>(null);

  // Check for verification (userName, userPhno, userEmail in localStorage)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const name = localStorage.getItem('userName');
      const phno = localStorage.getItem('userPhno');
      const email = localStorage.getItem('userEmail');
      if (!name || !phno || !email) {
        router.replace('/verify');
      }
    }
  }, [router]);

  // Fetch menu data from API
  useEffect(() => {
    const fetchMenuData = async () => {
      try {
        setIsMenuLoading(true);
        const response = await fetch('/api/menu');
        
        if (!response.ok) {
          throw new Error('Failed to fetch menu data');
        }
        
        const data = await response.json();
        setMenuItems(data.items || []);
        setMenuCategories(data.categories || []);
        setMenuError(null);
      } catch (error) {
        console.error('Error fetching menu data:', error);
        setMenuError('Failed to load menu data');
        setMenuItems([]);
        setMenuCategories([]);
      } finally {
        setIsMenuLoading(false);
      }
    };

    fetchMenuData();
  }, []);

  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('userName');
      localStorage.removeItem('userPhno');
      localStorage.removeItem('userEmail');
      // Use location.replace to force navigation and prevent back navigation
      window.location.replace('/verify');
    }
  };

  // Fixed: Update the getCategoryIcon function to use emojis
  const getCategoryIcon = (category: MenuCategory) => {
    // If category has emoji, use it; otherwise fallback to Lucide icon
    if (category.emoji) {
      return <span className="text-lg">{category.emoji}</span>;
    }
    
    // Fallback to original icon logic
    switch(category.id) {
      case 'coffee': return <Coffee className="w-4 h-4" />;
      case 'shakes': return <GlassWater className="w-4 h-4" />;
      case 'snacks': return <Croissant className="w-4 h-4" />;
      case 'sandwiches': return <Sandwich className="w-4 h-4" />;
      case 'desserts': return <Cake className="w-4 h-4" />;
      default: return <Coffee className="w-4 h-4" />;
    }
  };

  const getItemIcon = (categoryId: string) => {
    switch(categoryId) {
      case 'coffee': return <Coffee className="w-8 h-8" />;
      case 'shakes': return <GlassWater className="w-8 h-8" />;
      case 'snacks': return <Croissant className="w-8 h-8" />;
      case 'sandwiches': return <Sandwich className="w-8 h-8" />;
      case 'desserts': return <Cake className="w-8 h-8" />;
      default: return <Coffee className="w-8 h-8" />;
    }
  };

  // Get quantity from cart context
  const getCartQuantity = (itemId: string) => {
    const cartItem = state.items.find(i => i.id === itemId);
    return cartItem ? cartItem.quantity : 0;
  };

  const filteredItems = menuItems.filter(item => {
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleAddToCart = (item: MenuItem) => {
    addItem(item);
  };

  useEffect(() => {
    fetch('/api/toggle-menu-status')
      .then(res => res.json())
      .then((data: { success: boolean; status: 'open' | 'closed' }) => {
        if (data.success) {
          setMenuStatus(data.status);
        }
        setIsStatusLoading(false);
      });
  }, []);

  // Show loading state
  if (isMenuLoading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-orange-500 mx-auto mb-4"></div>
            <p className="text-orange-600 text-lg">Loading menu...</p>
          </div>
        </div>
      </>
    );
  }

  // Show error state
  if (menuError) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 flex items-center justify-center">
          <div className="text-center">
            <Frown className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-700 mb-2">Oops! Something went wrong</h3>
            <p className="text-gray-500 text-sm mb-4">{menuError}</p>
            <button 
              onClick={() => window.location.reload()} 
              className="bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 pb-20 relative">
        {/* Replace Sidebar with MenuSidebar */}
        <div className="flex justify-end px-4 pt-4 absolute top-0 right-0 left-0 z-50 pointer-events-none">
          <button
            type="button"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="bg-orange-500 text-white p-2 rounded-xl hover:bg-orange-600 transition flex items-center pointer-events-auto"
            aria-label="Menu"
          >
            <MenuIcon className="w-5 h-5" />
          </button>
        </div>

        <MenuSidebar 
          isOpen={isSidebarOpen} 
          onClose={() => setIsSidebarOpen(false)} 
          onLogout={handleLogout}
        />
        
        <div className="px-4 py-6">
          {/* Header */}
          <div className="text-center mb-8">
            <img src="/logo.png" alt="" className="-my-32" />
            
            {/* Search Bar */}
            <div className="mb-6 relative mt-4">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search for coffee, pastries..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-12 py-4 rounded-2xl border-0 focus:outline-none text-gray-700 bg-white shadow-lg focus:shadow-xl transition-all duration-300"
              />
              {searchTerm && (
                <button
                  type="button"
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-orange-500 transition-colors"
                  onClick={() => setSearchTerm('')}
                  aria-label="Clear search"
                >
                  <SearchX className="w-5 h-5" />
                </button>
              )}
            </div>
            
            {/* Right-aligned image */}
            <div className="flex-shrink-0 ml-4">
              <img
                src="/banner.png"
                alt="Chandler and Joey"
                className="w-100 h-49 md:w-32 md:h-32 object-cover ml-[-5] mb-[-10] rounded-3xl shadow-lg border-6 border-orange-200"
                style={{ background: 'none' }}
              />
            </div>
          </div>

          {/* Category Filter - Horizontal Scroll */}
          <div className="mt-8 mb-8 overflow-x-auto scrollbar-hide">
            <div className="flex space-x-3 pb-2" style={{ minWidth: 'max-content' }}>
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedCategory('all')}
                className={`px-6 py-3 rounded-2xl font-medium whitespace-nowrap transition-all duration-300 flex items-center gap-2 ${
                  selectedCategory === 'all'
                    ? 'bg-orange-500 text-white shadow-lg'
                    : 'bg-white text-orange-500 border-2 border-orange-200'
                }`}
              >
                <ShoppingCart className="w-4 h-4" />
                All
              </motion.button>
              {/* Fixed: Pass the category object instead of category.id */}
              {menuCategories.map((category) => (
                <motion.button
                  key={category.id}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setSelectedCategory(category.id)}
                  className={`px-6 py-3 rounded-2xl font-medium whitespace-nowrap transition-all duration-300 flex items-center gap-2 ${
                    selectedCategory === category.id
                      ? 'bg-orange-500 text-white shadow-lg'
                      : 'bg-white text-orange-500 border-2 border-orange-200'
                  }`}
                >
                  {getCategoryIcon(category)}
                  {category.name}
                </motion.button>
              ))}
            </div>
          </div>

          {/* Closed Status Message */}
          {menuStatus === 'closed' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-red-50 border-2 border-red-200 rounded-xl p-6 mb-8 text-center"
            >
              <h2 className="text-2xl font-bold text-red-600 mb-2">Sorry, we are closed right now</h2>
              <p className="text-red-500">Please check back later!</p>
            </motion.div>
          )}

          {/* Menu Items - Dynamic Grid */}
          <motion.div 
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            {filteredItems.map((item, index) => {
              const quantity = getCartQuantity(item.id);
              const isDisabled = menuStatus === 'closed';
              
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.1, duration: 0.3 }}
                  whileHover={{ scale: 1.02 }}
                  className={`bg-white rounded-3xl shadow-lg overflow-hidden relative flex flex-col ${
                    isDisabled ? 'opacity-50' : ''
                  }`}
                >
                  {/* Item Image/Icon with Name Overlay */}
                  <div className="relative w-full aspect-square bg-gradient-to-br from-orange-100 to-amber-100 flex items-center justify-center">
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      className="object-cover w-full h-full"
                      sizes="(min-width: 1024px) 20vw, (min-width: 768px) 25vw, 40vw"
                      priority={index < 4}
                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    />
                    {/* Name overlay with gradient background */}
                    <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/70 to-transparent">
                      <h3 className="text-xl font-bold text-white leading-tight">
                        {item.name}
                      </h3>
                    </div>
                    {!item.available && (
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                        <span className="text-white text-xs font-bold">Out of Stock</span>
                      </div>
                    )}
                  </div>

                  <div className="p-3 flex-1">
                    {/* Description */}
                    <div className="mb-2">
                      <p className="text-xs text-gray-600 leading-tight mb-2">
                        {item.description}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-bold text-orange-600">
                          ₹{item.price}
                        </span>
                      </div>
                    </div>
                    
                    {/* Tags */}
                    {item.tags && item.tags.length > 0 && (
                      <div className="mb-2">
                        <span className="text-xs bg-green-100 text-green-600 px-2 py-1 rounded-full">
                          {item.tags[0]}
                        </span>
                      </div>
                    )}

                    {/* Add to Cart Button */}
                    {item.available && !isDisabled ? (
                      quantity > 0 ? (
                        <div className="flex items-center justify-between bg-orange-500 rounded-2xl p-2">
                          <motion.button
                            whileTap={{ scale: 0.9 }}
                            onClick={() => {
                              if (quantity === 1) {
                                removeItem(item.id);
                              } else {
                                updateQuantity(item.id, quantity - 1);
                              }
                            }}
                            className="w-8 h-8 bg-white rounded-full flex items-center justify-center text-orange-500"
                          >
                            <Minus className="w-4 h-4" />
                          </motion.button>
                          <span className="text-white font-bold text-lg">{quantity}</span>
                          <motion.button
                            whileTap={{ scale: 0.9 }}
                            onClick={() => {
                              updateQuantity(item.id, quantity + 1);
                            }}
                            className="w-8 h-8 bg-white rounded-full flex items-center justify-center text-orange-500"
                          >
                            <Plus className="w-4 h-4" />
                          </motion.button>
                        </div>
                      ) : (
                        <motion.button
                          whileTap={{ scale: 0.95 }}
                          onClick={() => {
                            addItem(item);
                          }}
                          className="w-full bg-white border-2 border-orange-500 text-orange-500 py-2 rounded-2xl font-bold text-sm transition-all duration-300 hover:bg-orange-500 hover:text-white flex items-center justify-center gap-1"
                        >
                          <Plus className="w-4 h-4" />
                          ADD
                        </motion.button>
                      )
                    ) : (
                      <button 
                        className="w-full bg-gray-200 text-gray-400 py-2 rounded-2xl font-bold text-sm cursor-not-allowed"
                        disabled
                      >
                        {isDisabled ? 'Currently Closed' : 'Out of Stock'}
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </motion.div>

          {/* No Results Message */}
          {filteredItems.length === 0 && !isMenuLoading && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-16"
            >
              <Frown className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-gray-700 mb-2">No items found</h3>
              <p className="text-gray-500 text-sm">Try adjusting your search or category filter</p>
            </motion.div>
          )}
        </div>
      </div>
    </>
  );
}
