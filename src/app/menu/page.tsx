'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useCart } from '@/context/CartContext';
import { MenuItem, MenuCategory } from '@/data/menu';
import { Search, SearchX, Plus, Minus, ShoppingCart, Frown, Coffee, Hamburger } from 'lucide-react';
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
  const [isVegMode, setIsVegMode] = useState(false);
  const [showVegDialog, setShowVegDialog] = useState(false);

  // Add state for menu data
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuCategories, setMenuCategories] = useState<MenuCategory[]>([]);
  const [isMenuLoading, setIsMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState<string | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  // Add authentication check
  useEffect(() => {
    const checkAuth = async () => {
      if (typeof window === 'undefined') return;
      
      try {
        // Check if user is authenticated via cookie
        const response = await fetch('/api/check-auth-customer');
        const data = await response.json();

        if (data.success && data.user) {
          // User is authenticated, store minimal info in localStorage for UI
          localStorage.setItem('userName', data.user.userName);
          localStorage.setItem('userPhno', data.user.userPhno);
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

  // Fetch menu data from API
  useEffect(() => {
    if (isAuthChecking) return; // Don't fetch menu until auth is checked
    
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
  }, [isAuthChecking]);

  const handleLogout = async () => {
    if (typeof window !== 'undefined') {
      try {
        // Call logout API to clear cookie
        await fetch('/api/logout-customer', { method: 'POST' });
        
        // Clear user data from localStorage
        localStorage.removeItem('userName');
        localStorage.removeItem('userPhno');

        // Redirect to phone login
        window.location.replace('/phone-login');
      } catch (error) {
        console.error('Error during logout:', error);
        // Still redirect even if API call fails
        window.location.replace('/phone-login');
      }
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
    const matchesVegMode = !isVegMode || item.foodType === 'veg';
    return matchesSearch && matchesVegMode;
  }).slice(0, 5);

  // Bestsellers should be filtered by category and search
  const filteredItems = menuItems.filter(item => {
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesVegMode = !isVegMode || item.foodType === 'veg';
    return matchesCategory && matchesSearch && matchesVegMode;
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

  // Show loading state
  if (isMenuLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="relative w-20 h-20 mx-auto mb-4">
            <div className="absolute inset-0 border-4 border-gray-200 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-gray-900 rounded-full border-t-transparent animate-spin"></div>
            <Hamburger className="absolute inset-0 m-auto w-8 h-8 text-gray-900" />
          </div>
          <p className="text-gray-900 font-semibold">Loading your menu...</p>
          <p className="text-gray-500 text-sm mt-1">Please wait</p>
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
    <div className={`min-h-screen ${searchTerm ? 'bg-white' : 'bg-[#e4e9f3]'}`}>
      <div className="bg-[#faf1e2] sticky top-0 z-10">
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

      {/* Banner Section - Hide when searching */}
      {!searchTerm && (
        <div
          className="h-48 bg-cover bg-bottom bg-no-repeat object-contain relative"
          style={{
            backgroundImage: "url('/menubanner.png')"
          }}
        >
        </div>
      )}

      {/* Handpicked For You - Hide when searching */}
      {!searchTerm && (
        <div className="px-3 py-4 bg-white">
          <div className="flex items-center justify-between mb-4 px-1">
            <h2 className="text-xl font-bold text-gray-900">Handpicked For You!</h2>

            {/* Veg Mode Toggle */}
            <motion.button
              onClick={() => {
                if (isVegMode) {
                  setShowVegDialog(true);
                } else {
                  setIsVegMode(true);
                }
              }}
              className="flex items-center gap-2"
              whileTap={{ scale: 0.95 }}
            >
              <motion.div
                className={`w-9 h-5 rounded-full relative transition-colors duration-300 ${isVegMode ? 'bg-green-500' : 'bg-gray-300'
                  }`}
              >
                <motion.div
                  className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-md"
                  animate={{
                    left: isVegMode ? '18px' : '2px'
                  }}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                />
              </motion.div>
              <span className={`text-xs font-semibold whitespace-nowrap ${isVegMode ? 'text-green-700' : 'text-gray-600'
                }`}>
                Veg Mode
              </span>
            </motion.button>
          </div>
          <div className="flex gap-x-3 overflow-x-auto pb-2 px-1 no-scrollbar">
            {handpickedItems.map((item, index) => {
              const quantity = getCartQuantity(item.id);
              const originalPrice = Math.floor(Number(item.price) * 2.5);
              const savings = originalPrice - Number(item.price);

              return (
                <motion.div
                  key={`handpicked-${item.id}`}
                  className="flex-shrink-0 w-[164px] bg-white rounded-[10px] p-1 relative cursor-pointer"
                  whileHover={{ scale: 1.02 }}
                  onClick={() => router.push(`/product/${item.id}`)}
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
                        <div className="absolute top-2 right-2 w-3 h-3 bg-white rounded-sm shadow-md p-0.5">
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
                            <motion.div
                              className="flex items-center gap-2.5 bg-[#f9105e] rounded-xl py-2 px-3.5 shadow-lg"
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              transition={{ type: "spring", stiffness: 500, damping: 25 }}
                            >
                              <motion.button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (quantity === 1) {
                                    removeItem(item.id);
                                  } else {
                                    updateQuantity(item.id, quantity - 1);
                                  }
                                }}
                                className="w-4 h-4 flex items-center justify-center"
                                whileTap={{ scale: 0.85 }}
                              >
                                <Minus className="w-4 h-4 text-white font-bold" />
                              </motion.button>
                              <span className="text-white font-bold text-base min-w-[16px] text-center">{quantity}</span>
                              <motion.button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateQuantity(item.id, quantity + 1);
                                }}
                                className="w-4 h-4 flex items-center justify-center"
                                whileTap={{ scale: 0.85 }}
                              >
                                <Plus className="w-4 h-4 text-white font-bold" />
                              </motion.button>
                            </motion.div>
                          ) : (
                            <motion.button
                              onClick={() => addItem(item)}
                              className="bg-white border-2 border-[#f9105e] text-[#f9105e] px-5 py-2 rounded-xl font-bold text-base hover:bg-pink-50 transition-colors shadow-lg"
                              whileHover={{ scale: 1.08 }}
                              whileTap={{ scale: 0.92 }}
                              initial={{ opacity: 0, scale: 0.8 }}
                              animate={{ opacity: 1, scale: 1 }}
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
      )}

      {/* What's On Your Mind - Hide when searching */}
      {!searchTerm && (
        <div className="px-4 py-6 mt-2 bg-white">
          <h2 className="text-xl font-bold text-gray-900 mb-6 text-center sm:text-left">What&apos;s On Your Mind?</h2>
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
      )}

      {/* Menu Items - Show as "Search Results" when searching, otherwise "Bestsellers" */}
      <div className="px-3 py-4 bg-white mt-2">
        <h2 className="text-xl font-bold text-gray-900 mb-4 px-1">
          {searchTerm ? `Search Results (${filteredItems.length})` : 'Bestsellers'}
        </h2>
        {filteredItems.length === 0 && searchTerm ? (
          <div className="text-center py-12">
            <Frown className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-700 mb-2">No items found</h3>
            <p className="text-gray-500 text-sm">Try searching with different keywords</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-y-4 gap-x-3 place-items-center md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
            {filteredItems.map((item) => {
              const quantity = getCartQuantity(item.id);
              const isDisabled = menuStatus === 'closed';
              const originalPrice = Math.floor(Number(item.price) * 2.5);
              const savings = originalPrice - Number(item.price);

              return (
                <motion.div
                  key={`bestseller-${item.id}`}
                  className="w-[164px] bg-white rounded-[10px] p-1 relative cursor-pointer"
                  whileHover={{ scale: 1.02 }}
                  onClick={() => router.push(`/product/${item.id}`)}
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
                        <div className="absolute top-2 right-2 w-3 h-3 bg-white rounded-sm shadow-md p-0.5">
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
                            <motion.div
                              className="flex items-center gap-2.5 bg-[#f9105e] rounded-xl py-2 px-3.5 shadow-lg"
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              transition={{ type: "spring", stiffness: 500, damping: 25 }}
                            >
                              <motion.button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (quantity === 1) {
                                    removeItem(item.id);
                                  } else {
                                    updateQuantity(item.id, quantity - 1);
                                  }
                                }}
                                className="w-4 h-4 flex items-center justify-center"
                                whileTap={{ scale: 0.85 }}
                              >
                                <Minus className="w-4 h-4 text-white font-bold" />
                              </motion.button>
                              <span className="text-white font-bold text-base min-w-[16px] text-center">{quantity}</span>
                              <motion.button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateQuantity(item.id, quantity + 1);
                                }}
                                className="w-4 h-4 flex items-center justify-center"
                                whileTap={{ scale: 0.85 }}
                              >
                                <Plus className="w-4 h-4 text-white font-bold" />
                              </motion.button>
                            </motion.div>
                          ) : (
                            <motion.button
                              onClick={(e) => {
                                e.stopPropagation();
                                addItem(item);
                              }}
                              className="bg-white border-2 border-[#f9105e] text-[#f9105e] px-5 py-2 rounded-xl font-bold text-base hover:bg-pink-50 transition-colors shadow-lg"
                              whileHover={{ scale: 1.08 }}
                              whileTap={{ scale: 0.92 }}
                              initial={{ opacity: 0, scale: 0.8 }}
                              animate={{ opacity: 1, scale: 1 }}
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
        )}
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

      {/* Veg Mode Dialog */}
      {showVegDialog && (
        <motion.div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setShowVegDialog(false)}
        >
          <motion.div
            className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Warning Icon */}
            <div className="flex justify-center mb-4">
              <motion.div
                className="w-20 h-20 rounded-full bg-red-50 flex items-center justify-center"
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.1, type: "spring", stiffness: 200 }}
              >
                <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center">
                  <span className="text-4xl text-red-500 font-bold">!</span>
                </div>
              </motion.div>
            </div>

            {/* Title */}
            <h3 className="text-xl font-bold text-gray-900 text-center mb-2">
              Switch off Veg Mode?
            </h3>

            {/* Description */}
            <p className="text-gray-600 text-center mb-6 text-sm">
              You&apos;ll see all menu items, including non-veg dishes from our cafe
            </p>

            {/* Buttons */}
            <div className="space-y-3">
              <motion.button
                onClick={() => {
                  setIsVegMode(false);
                  setShowVegDialog(false);
                }}
                className="w-full bg-white text-red-500 py-3 rounded-xl font-semibold text-base border-2 border-red-500 hover:bg-red-50 transition-colors"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                Switch off
              </motion.button>
              <motion.button
                onClick={() => setShowVegDialog(false)}
                className="w-full bg-gray-100 text-gray-700 py-3 rounded-xl font-semibold text-base hover:bg-gray-200 transition-colors"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                Keep using this mode
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}