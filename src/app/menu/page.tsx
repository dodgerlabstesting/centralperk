'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useCart } from '@/context/CartContext';
import { MenuItem, MenuCategory } from '@/data/menu';
import { Search, SearchX, Plus, Minus, ShoppingCart, Frown, LogOut, Menu as MenuIcon, Clock, Zap } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import MenuSidebar from '@/components/MenuSidebar';
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBolt } from "@fortawesome/free-solid-svg-icons";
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
        console.log(data);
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
      // Clear user data from localStorage
      localStorage.removeItem('userName');
      localStorage.removeItem('userPhno');
      localStorage.removeItem('authData');

      // Clear auth cookie
      document.cookie = 'auth=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';

      // Redirect to phone login
      window.location.replace('/phone-login');
    }
  };

  // Get quantity from cart context
  const getCartQuantity = (itemId: string) => {
    const cartItem = state.items.find(i => i.id === itemId);
    return cartItem ? cartItem.quantity : 0;
  };

  // Handpicked items should always be random (first 5 items regardless of category)
  const handpickedItems = menuItems.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  }).slice(0, 5);

  // Bestsellers should be filtered by category and search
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
      <div className="min-h-screen bg-gray-50">
        <div className="flex items-center justify-center h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
            <p className="text-gray-600 text-sm">Loading menu...</p>
          </div>
        </div>
      </div>
    );
  }

  // Show error state
  if (menuError) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center px-4">
          <Frown className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-700 mb-2">Oops! Something went wrong</h3>
          <p className="text-gray-500 text-sm mb-4">{menuError}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const categoryQuickAccess = [
    { id: 'coffee', name: 'Coffee', image: '/Quickaccess/coffee.png', color: 'from-amber-400 to-amber-500' },
    { id: 'desserts', name: 'Desserts', image: '/Quickaccess/desserts.png', color: 'from-pink-400 to-pink-500' },
    { id: 'shakes', name: 'Cold Beverages', image: '/Quickaccess/shakes.png', color: 'from-blue-400 to-blue-500' },
    { id: 'snacks', name: 'Healthy Picks', image: '/Quickaccess/fingerfood.png', color: 'from-green-400 to-green-500' },
    { id: 'sandwiches', name: 'Sandwich Treats', image: '/Quickaccess/sandwiches.png', color: 'from-orange-400 to-orange-500' },
  ];

  return (
    <div className="min-h-screen bg-[#e4e9f3]">
      <div className="bg-[#fcddb1] sticky top-0 z-10">
        <div className="flex items-center justify-between px-4 py-4">
          <div className="flex items-center space-x-2">
            <FontAwesomeIcon icon={faBolt} />
            <div>
              <p className="text-sm font-semibold text-gray-900">20 minutes</p>
              <p className="text-xs text-gray-500">Central Perk Cafe, Chennai</p>
            </div>
          </div>
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="w-8 h-8 bg-gray-900 rounded-full flex items-center justify-center"
          >
            <span className="text-white text-sm">👤</span>
          </button>
        </div>

        {/* Search Bar */}
        <div className="px-4 pb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder={`Search for "${searchTerm || 'samosa'}"`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-10 py-3 bg-gray-100 rounded-xl border-0 focus:outline-none focus:ring-2 focus:ring-pink-500 text-gray-700"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              >
                <SearchX className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Banner Section */}
      <div
        className="h-48 bg-cover bg-bottom bg-no-repeat object-contain relative"
        style={{
          backgroundImage: "url('/menubanner.png')"
        }}
      >
      </div>

      <div className="px-3 py-4 bg-white">
        <h2 className="text-xl font-bold text-gray-900 mb-4 px-1">Handpicked For You!</h2>
        <div className="flex gap-x-3 overflow-x-auto pb-2 px-1 no-scrollbar">
          {handpickedItems.map((item, index) => {
            const quantity = getCartQuantity(item.id);
            const originalPrice = Math.floor(Number(item.price) * 2.5);
            const savings = originalPrice - Number(item.price);

            return (
              <motion.div
                key={`handpicked-${item.id}`}
                className="flex-shrink-0 w-[164px] bg-white rounded-[10px] p-1 relative"
                whileHover={{ scale: 1.02 }}
              >
                {!item.available || menuStatus === 'closed' ? (
                  <>
                    <div className="absolute inset-0 bg-white/50 rounded-[10px] z-[1]"></div>
                    <div className="absolute top-[8px] left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#f3f5f7] text-[#586274] border-[0.5px] border-[#dfe4ec] rounded-b-md px-1 py-0.5 text-xs font-medium whitespace-nowrap z-[2]">
                      Sold out
                    </div>
                  </>
                ) : null}

                {/* Image Wrapper */}
                <div className="relative overflow-hidden rounded-lg">
                  <div className="w-full aspect-square relative">
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      className="object-cover rounded-lg"
                      sizes="164px"
                    />
                    {/* Food Type Icon */}
                    {item.foodType && (
                      <div className="absolute top-2 right-2 w-5 h-5 bg-white rounded-sm shadow-md p-0.5">
                        <Image
                          src={`/${item.foodType === 'non-veg' ? 'nonveg' : item.foodType}.png`}
                          alt={item.foodType}
                          fill
                          className="object-contain"
                        />
                      </div>
                    )}
                    {!item.available || menuStatus === 'closed' ? null : (
                      <div className="absolute bottom-2 right-2">
                        {quantity > 0 ? (
                          <div className="flex items-center gap-2 bg-[#f9105e] rounded-lg py-1.5 px-3 shadow-sm">
                            <button
                              onClick={() => {
                                if (quantity === 1) {
                                  removeItem(item.id);
                                } else {
                                  updateQuantity(item.id, quantity - 1);
                                }
                              }}
                              className="w-3 h-3 flex items-center justify-center"
                            >
                              <Minus className="w-3 h-3 text-white" />
                            </button>
                            <span className="text-white font-bold text-sm">{quantity}</span>
                            <button
                              onClick={() => updateQuantity(item.id, quantity + 1)}
                              className="w-3 h-3 flex items-center justify-center"
                            >
                              <Plus className="w-3 h-3 text-white" />
                            </button>
                          </div>
                        ) : (
                          <motion.button
                            onClick={() => addItem(item)}
                            className="bg-white border border-[#f9105e] text-[#f9105e] px-4 py-1.5 rounded-lg font-bold text-sm hover:bg-gray-50 transition-colors shadow-sm"
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            transition={{ type: "spring", stiffness: 400, damping: 17 }}
                          >
                            ADD
                          </motion.button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Content */}
                <div className="pt-2 pb-1 px-1">
                  {/* Price Section */}
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-base font-bold text-gray-900">
                      <span className="text-xs">₹</span>{item.price}
                    </p>
                    <p className="text-xs text-gray-400 line-through">
                      <span className="text-[10px]">₹</span>{originalPrice}
                    </p>
                  </div>

                  {/* Savings */}
                  <div className="flex items-center gap-1 mb-2">
                    <span className="text-[11px] text-green-600 font-medium">SAVE</span>
                    <span className="text-[11px] text-green-600 font-medium">₹{savings}</span>
                  </div>

                  {/* Pack Size */}
                  <div className="text-xs text-gray-500 mb-1">
                    <span>{item.category}</span>
                  </div>

                  {/* Product Name */}
                  <div className="text-sm font-medium text-gray-900 line-clamp-2">
                    {item.name}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* What's On Your Mind */}
      <div className="px-4 py-6 mt-2 bg-white">
        <h2 className="text-xl font-bold text-gray-900 mb-6 text-center sm:text-left">What's On Your Mind?</h2>
        <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-6">
          {categoryQuickAccess.map((category) => (
            <motion.button
              key={category.id}
              onClick={() => setSelectedCategory(category.id)}
              className="flex flex-col items-center group p-2 rounded-2xl"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.95 }}
            >
              <div className="w-28 h-28 sm:w-28 sm:h-28 md:w-32 md:h-32 flex items-center justify-center mb-3">
                <Image
                  src={category.image}
                  alt={category.name}
                  width={128}
                  height={128}
                  className="w-28 h-28 sm:w-20 sm:h-20 md:w-24 md:h-24 object-contain group-hover:scale-110 transition-transform duration-300"
                  priority
                />
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Bestsellers */}
      <div className="px-3 py-4 bg-white mt-2">
        <h2 className="text-xl font-bold text-gray-900 mb-4 px-1">Bestsellers</h2>
        <div className="grid grid-cols-2 gap-y-4 gap-x-3 place-items-center md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
          {filteredItems.map((item) => {
            const quantity = getCartQuantity(item.id);
            const isDisabled = menuStatus === 'closed';
            const originalPrice = Math.floor(Number(item.price) * 2.5);
            const savings = originalPrice - Number(item.price);

            return (
              <motion.div
                key={`bestseller-${item.id}`}
                className="w-[164px] bg-white rounded-[10px] p-1 relative"
                whileHover={{ scale: 1.02 }}
              >
                {!item.available || isDisabled ? (
                  <>
                    <div className="absolute inset-0 bg-white/50 rounded-[10px] z-[1]"></div>
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#f3f5f7] text-[#586274] border-[0.5px] border-[#dfe4ec] rounded-b-md px-1 py-0.5 text-xs font-medium whitespace-nowrap z-[2]">
                      Sold out
                    </div>
                  </>
                ) : null}

                {/* Image Wrapper */}
                <div className="relative overflow-hidden rounded-lg">
                  <div className="w-full aspect-square relative">
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      className="object-cover rounded-lg"
                      sizes="164px"
                    />
                    {/* Food Type Icon */}
                    {item.foodType && (
                      <div className="absolute top-2 right-2 w-5 h-5 bg-white rounded-sm shadow-md p-0.5">
                        <Image
                          src={`/${item.foodType === 'non-veg' ? 'nonveg' : item.foodType}.png`}
                          alt={item.foodType}
                          fill
                          className="object-contain"
                        />
                      </div>
                    )}
                    {!item.available || isDisabled ? null : (
                      <div className="absolute bottom-2 right-2">
                        {quantity > 0 ? (
                          <div className="flex items-center gap-2 bg-[#f9105e] rounded-lg py-1.5 px-3 shadow-sm">
                            <button
                              onClick={() => {
                                if (quantity === 1) {
                                  removeItem(item.id);
                                } else {
                                  updateQuantity(item.id, quantity - 1);
                                }
                              }}
                              className="w-3 h-3 flex items-center justify-center"
                            >
                              <Minus className="w-3 h-3 text-white" />
                            </button>
                            <span className="text-white font-bold text-sm">{quantity}</span>
                            <button
                              onClick={() => updateQuantity(item.id, quantity + 1)}
                              className="w-3 h-3 flex items-center justify-center"
                            >
                              <Plus className="w-3 h-3 text-white" />
                            </button>
                          </div>
                        ) : (
                          <motion.button
                            onClick={() => addItem(item)}
                            className="bg-white border border-[#f9105e] text-[#f9105e] px-4 py-1.5 rounded-lg font-bold text-sm hover:bg-gray-50 transition-colors shadow-sm"
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            transition={{ type: "spring", stiffness: 400, damping: 17 }}
                          >
                            ADD
                          </motion.button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Content */}
                <div className="pt-2 pb-1 px-1">
                  {/* Price Section */}
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-base font-bold text-gray-900">
                      <span className="text-xs">₹</span>{item.price}
                    </p>
                    <p className="text-xs text-gray-400 line-through">
                      <span className="text-[10px]">₹</span>{originalPrice}
                    </p>
                  </div>

                  {/* Savings */}
                  <div className="flex items-center gap-1 mb-2">
                    <span className="text-[11px] text-green-600 font-medium">SAVE</span>
                    <span className="text-[11px] text-green-600 font-medium">₹{savings}</span>
                  </div>

                  {/* Pack Size */}
                  <div className="text-xs text-gray-500 mb-1">
                    <span>{item.category}</span>
                  </div>

                  {/* Product Name */}
                  <div className="text-sm font-medium text-gray-900 line-clamp-2">
                    {item.name}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>



      {/* Cart Button */}
      {state.items.length > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-30">
          <motion.button
            onClick={() => router.push('/cart')}
            className="w-full bg-[#ff326a] text-white py-2.5 rounded-xl font-semibold text-lg flex items-center justify-between px-6 shadow-[1px_1px_0_#f9105e]"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            <div className="flex items-center space-x-2">
              <span className="text-white  py-1 rounded-lg font-bold">
                {state.items.reduce((sum, item) => sum + item.quantity, 0)}
              </span>
              <span>Item{state.items.length !== 1 ? 's' : ''}</span>
            </div>
            <div className="flex items-center space-x-2">
              <ShoppingCart className="w-5 h-5" />
              <span>View Cart</span>
            </div>
          </motion.button>
        </div>
      )}

      <MenuSidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onLogout={handleLogout}
      />
    </div>
  );
}