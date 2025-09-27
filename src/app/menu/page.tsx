// 'use client';
// import { useEffect, useState } from 'react';
// import { motion } from 'framer-motion';
// import { useCart } from '@/context/CartContext';
// import { MenuItem, MenuCategory } from '@/data/menu';
// import { Search, SearchX, Coffee, Croissant, Sandwich, Cake, GlassWater, Plus, Minus, ShoppingCart, Frown, LogOut, Menu as MenuIcon, Heart, Star, Clock } from 'lucide-react';
// import Navbar from '@/components/Navbar';
// import Image from 'next/image';
// import { useRouter } from 'next/navigation';
// import MenuSidebar from '@/components/MenuSidebar';

// export default function MenuPage() {
//   const [selectedCategory, setSelectedCategory] = useState('all');
//   const [searchTerm, setSearchTerm] = useState('');
//   const { state, addItem, updateQuantity, removeItem } = useCart();
//   const router = useRouter();
//   const [isSidebarOpen, setIsSidebarOpen] = useState(false);
//   const [menuStatus, setMenuStatus] = useState<'open' | 'closed'>('open');
//   const [isStatusLoading, setIsStatusLoading] = useState(true);

//   // Add state for menu data
//   const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
//   const [menuCategories, setMenuCategories] = useState<MenuCategory[]>([]);
//   const [isMenuLoading, setIsMenuLoading] = useState(true);
//   const [menuError, setMenuError] = useState<string | null>(null);

//   // Fetch menu data from API
//   useEffect(() => {
//     const fetchMenuData = async () => {
//       try {
//         setIsMenuLoading(true);
//         const response = await fetch('/api/menu');

//         if (!response.ok) {
//           throw new Error('Failed to fetch menu data');
//         }

//         const data = await response.json();
//         setMenuItems(data.items || []);
//         setMenuCategories(data.categories || []);
//         setMenuError(null);
//       } catch (error) {
//         console.error('Error fetching menu data:', error);
//         setMenuError('Failed to load menu data');
//         setMenuItems([]);
//         setMenuCategories([]);
//       } finally {
//         setIsMenuLoading(false);
//       }
//     };

//     fetchMenuData();
//   }, []);

//   const handleLogout = () => {
//     if (typeof window !== 'undefined') {
//       localStorage.removeItem('userName');
//       localStorage.removeItem('userPhno');
//       localStorage.removeItem('userEmail');
//       window.location.replace('/verify');
//     }
//   };

//   // Get quantity from cart context
//   const getCartQuantity = (itemId: string) => {
//     const cartItem = state.items.find(i => i.id === itemId);
//     return cartItem ? cartItem.quantity : 0;
//   };

//   const filteredItems = menuItems.filter(item => {
//     const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
//     const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
//                          item.description.toLowerCase().includes(searchTerm.toLowerCase());
//     return matchesCategory && matchesSearch;
//   });

//   const handleAddToCart = (item: MenuItem) => {
//     addItem(item);
//   };

//   useEffect(() => {
//     fetch('/api/toggle-menu-status')
//       .then(res => res.json())
//       .then((data: { success: boolean; status: 'open' | 'closed' }) => {
//         if (data.success) {
//           setMenuStatus(data.status);
//         }
//         setIsStatusLoading(false);
//       });
//   }, []);

//   // Show loading state
//   if (isMenuLoading) {
//     return (
//       <div className="min-h-screen bg-gray-50">
//         <div className="flex items-center justify-center h-screen">
//           <div className="text-center">
//             <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
//             <p className="text-gray-600 text-sm">Loading menu...</p>
//           </div>
//         </div>
//       </div>
//     );
//   }

//   // Show error state
//   if (menuError) {
//     return (
//       <div className="min-h-screen bg-gray-50 flex items-center justify-center">
//         <div className="text-center px-4">
//           <Frown className="w-16 h-16 text-gray-400 mx-auto mb-4" />
//           <h3 className="text-xl font-bold text-gray-700 mb-2">Oops! Something went wrong</h3>
//           <p className="text-gray-500 text-sm mb-4">{menuError}</p>
//           <button
//             onClick={() => window.location.reload()}
//             className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors"
//           >
//             Try Again
//           </button>
//         </div>
//       </div>
//     );
//   }

//   const categoryQuickAccess = [
//     { id: 'coffee', name: 'Coffee', image: '/Quickaccess/coffee.png', color: 'from-amber-400 to-amber-500' },
//     { id: 'desserts', name: 'Desserts', image: '/Quickaccess/desserts.png', color: 'from-pink-400 to-pink-500' },
//     { id: 'shakes', name: 'Cold Beverages', image: '/Quickaccess/shakes.png', color: 'from-blue-400 to-blue-500' },
//     { id: 'snacks', name: 'Healthy Picks', image: '/Quickaccess/fingerfood.png', color: 'from-green-400 to-green-500' },
//     { id: 'sandwiches', name: 'Sandwich Treats', image: '/Quickaccess/sandwiches.png', color: 'from-orange-400 to-orange-500' },
//   ];

//   return (
//     <div className="min-h-screen bg-gray-50">
//       {/* Header */}
//       <div className="bg-white border-b border-gray-200">
//         <div className="flex items-center justify-between px-4 py-3">
//           <div className="flex items-center space-x-2">
//             <Clock className="w-5 h-5 text-green-600" />
//             <div>
//               <p className="text-sm font-semibold text-gray-900">6 minutes</p>
//               <p className="text-xs text-gray-500">Area - Oppanakara Street, Are...</p>
//             </div>
//           </div>
//           <div className="flex items-center space-x-3">
//             <div className="bg-gray-100 px-3 py-1 rounded-full">
//               <span className="text-xs font-medium text-gray-700">GET daily</span>
//             </div>
//             <button
//               onClick={() => setIsSidebarOpen(true)}
//               className="w-8 h-8 bg-gray-900 rounded-full flex items-center justify-center"
//             >
//               <span className="text-white text-sm">👤</span>
//             </button>
//           </div>
//         </div>

//         {/* Search Bar */}
//         <div className="px-4 pb-3">
//           <div className="relative">
//             <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
//             <input
//               type="text"
//               placeholder={`Search for "${searchTerm || 'samosa'}"`}
//               value={searchTerm}
//               onChange={(e) => setSearchTerm(e.target.value)}
//               className="w-full pl-10 pr-10 py-3 bg-gray-100 rounded-xl border-0 focus:outline-none focus:ring-2 focus:ring-green-500 text-gray-700"
//             />
//             {searchTerm && (
//               <button
//                 onClick={() => setSearchTerm('')}
//                 className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400"
//               >
//                 <SearchX className="w-5 h-5" />
//               </button>
//             )}
//           </div>
//         </div>

//         {/* Offer Banner */}
//         <div className="mx-4 mb-4">
//           <div className="bg-gradient-to-r from-purple-600 to-purple-700 rounded-2xl p-4 relative overflow-hidden">
//             <div className="relative z-10">
//               <h3 className="text-white text-2xl font-bold">60% OFF</h3>
//               <p className="text-purple-100 text-sm">ON ALL CAFE ITEMS</p>
//               <p className="text-purple-200 text-xs mt-1">No code, prices already discounted</p>
//             </div>
//             <div className="absolute -right-4 -top-4 w-24 h-24 bg-white bg-opacity-10 rounded-full"></div>
//             <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-white bg-opacity-5 rounded-full"></div>
//           </div>
//         </div>
//       </div>

//       {/* Handpicked Section */}
//       <div className="px-4 py-4">
//         <h2 className="text-xl font-bold text-gray-900 mb-4">Handpicked For You!</h2>
//         <div className="flex space-x-3 overflow-x-auto pb-2">
//           {filteredItems.slice(0, 5).map((item, index) => {
//             const quantity = getCartQuantity(item.id);
//             return (
//               <motion.div
//                 key={`handpicked-${item.id}`}
//                 className="flex-shrink-0 w-32 bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
//                 whileHover={{ scale: 1.02 }}
//               >
//                 <div className="relative">
//                   <div className="w-full h-20 bg-gradient-to-br from-orange-100 to-amber-100 relative">
//                     <Image
//                       src={item.image}
//                       alt={item.name}
//                       fill
//                       className="object-cover"
//                       sizes="128px"
//                     />
//                   </div>
//                   <button className="absolute top-2 right-2">
//                     <Heart className="w-4 h-4 text-gray-400" />
//                   </button>
//                   <div className="absolute bottom-2 left-2 bg-green-600 text-white px-2 py-0.5 rounded text-xs">
//                     ● VEG
//                   </div>
//                 </div>

//                 <div className="p-3">
//                   <div className="flex justify-between items-start mb-2">
//                     <div>
//                       <p className="text-lg font-bold text-gray-900">₹{item.price}</p>
//                       <p className="text-xs text-gray-500 line-through">₹{Math.floor(Number(item.price) * 1.6)}</p>
//                     </div>
//                   </div>

//                   <p className="text-xs text-gray-600 mb-1">{item.name}</p>
//                   <div className="text-xs text-green-600 font-medium mb-2">
//                     SAVE ₹{Math.floor(Number(item.price) * 0.6)}
//                   </div>

//                   {quantity > 0 ? (
//                     <div className="flex items-center justify-between bg-green-600 rounded-lg p-1">
//                       <button
//                         onClick={() => {
//                           if (quantity === 1) {
//                             removeItem(item.id);
//                           } else {
//                             updateQuantity(item.id, quantity - 1);
//                           }
//                         }}
//                         className="w-6 h-6 bg-white rounded flex items-center justify-center text-green-600"
//                       >
//                         <Minus className="w-3 h-3" />
//                       </button>
//                       <span className="text-white font-bold text-sm">{quantity}</span>
//                       <button
//                         onClick={() => updateQuantity(item.id, quantity + 1)}
//                         className="w-6 h-6 bg-white rounded flex items-center justify-center text-green-600"
//                       >
//                         <Plus className="w-3 h-3" />
//                       </button>
//                     </div>
//                   ) : (
//                     <button
//                       onClick={() => addItem(item)}
//                       className="w-full bg-white border border-green-600 text-green-600 py-1.5 rounded-lg font-bold text-xs hover:bg-green-50 transition-colors"
//                     >
//                       ADD
//                     </button>
//                   )}
//                 </div>
//               </motion.div>
//             );
//           })}
//         </div>
//       </div>

//       {/* What's On Your Mind */}
//       <div className="px-4 py-4">
//         <h2 className="text-xl font-bold text-gray-900 mb-4">What's On Your Mind?</h2>
//         <div className="grid grid-cols-3 gap-4 mb-6">
//           {categoryQuickAccess.map((category) => (
//             <motion.button
//               key={category.id}
//               onClick={() => setSelectedCategory(category.id)}
//               className="flex flex-col items-center"
//               whileHover={{ scale: 1.05 }}
//               whileTap={{ scale: 0.95 }}
//             >
//               <div className="w-24 h-24 flex items-center justify-center">
//                 <Image
//                   src={category.image}
//                   alt={category.name}
//                   width={96}
//                   height={96}
//                   className="w-24 h-24 object-contain"
//                 />
//               </div>
//             </motion.button>
//           ))}
//         </div>
//       </div>

//       {/* Bestsellers */}
//       <div className="px-4 py-4">
//         <div className="flex items-center space-x-2 mb-4">
//           <h2 className="text-xl font-bold text-gray-900">Bestsellers</h2>
//           <Star className="w-5 h-5 text-purple-500 fill-purple-500" />
//         </div>

//         <div className="space-y-4">
//           {filteredItems.filter(item => ['1', '8', '16', '22'].includes(item.id)).map((item) => {
//             const quantity = getCartQuantity(item.id);
//             const isDisabled = menuStatus === 'closed';

//             return (
//               <motion.div
//                 key={item.id}
//                 className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
//                 whileHover={{ scale: 1.01 }}
//               >
//                 <div className="flex">
//                   <div className="flex-1 p-4">
//                     <div className="flex items-start justify-between mb-2">
//                       <div>
//                         <div className="flex items-center space-x-1 mb-1">
//                           <div className="w-3 h-3 bg-green-600 rounded-full flex items-center justify-center">
//                             <div className="w-1 h-1 bg-white rounded-full"></div>
//                           </div>
//                         </div>
//                         <h3 className="font-semibold text-gray-900 text-base">{item.name}</h3>
//                         <div className="flex items-center space-x-1 mb-1">
//                           <Star className="w-3 h-3 text-green-600 fill-green-600" />
//                           <span className="text-xs text-gray-600">4.{Math.floor(Math.random() * 5 + 1)} ({Math.floor(Math.random() * 100 + 10)})</span>
//                         </div>
//                       </div>
//                       <button>
//                         <Heart className="w-5 h-5 text-gray-300" />
//                       </button>
//                     </div>

//                     <div className="flex items-center space-x-2 mb-3">
//                       <span className="text-lg font-bold text-gray-900">₹{item.price}</span>
//                       <span className="text-sm text-gray-500 line-through">₹{Math.floor(Number(item.price) * 1.6)}</span>
//                     </div>

//                     <div className="text-xs text-green-600 font-medium mb-3">
//                       SAVE ₹{Math.floor(Number(item.price) * 0.6)}
//                     </div>

//                     {item.available && !isDisabled ? (
//                       quantity > 0 ? (
//                         <div className="flex items-center justify-between bg-green-600 rounded-lg p-2 w-24">
//                           <button
//                             onClick={() => {
//                               if (quantity === 1) {
//                                 removeItem(item.id);
//                               } else {
//                                 updateQuantity(item.id, quantity - 1);
//                               }
//                             }}
//                             className="w-6 h-6 bg-white rounded flex items-center justify-center text-green-600"
//                           >
//                             <Minus className="w-4 h-4" />
//                           </button>
//                           <span className="text-white font-bold">{quantity}</span>
//                           <button
//                             onClick={() => updateQuantity(item.id, quantity + 1)}
//                             className="w-6 h-6 bg-white rounded flex items-center justify-center text-green-600"
//                           >
//                             <Plus className="w-4 h-4" />
//                           </button>
//                         </div>
//                       ) : (
//                         <button
//                           onClick={() => addItem(item)}
//                           className="bg-white border border-green-600 text-green-600 px-6 py-2 rounded-lg font-bold text-sm hover:bg-green-50 transition-colors"
//                         >
//                           ADD
//                         </button>
//                       )
//                     ) : (
//                       <button
//                         className="bg-gray-200 text-gray-400 px-6 py-2 rounded-lg font-bold text-sm cursor-not-allowed"
//                         disabled
//                       >
//                         {isDisabled ? 'Currently Closed' : 'Out of Stock'}
//                       </button>
//                     )}
//                   </div>

//                   <div className="w-24 h-24 m-4 relative">
//                     <Image
//                       src={item.image}
//                       alt={item.name}
//                       fill
//                       className="object-cover rounded-xl"
//                       sizes="96px"
//                     />
//                   </div>
//                 </div>
//               </motion.div>
//             );
//           })}
//         </div>
//       </div>

//       {/* Cart Button */}
//       {state.items.length > 0 && (
//         <div className="fixed bottom-4 left-4 right-4 z-30">
//           <motion.button
//             onClick={() => router.push('/cart')}
//             className="w-full bg-green-600 text-white py-4 rounded-xl font-bold text-lg flex items-center justify-between px-6 shadow-lg"
//             whileHover={{ scale: 1.02 }}
//             whileTap={{ scale: 0.98 }}
//             initial={{ y: 100 }}
//             animate={{ y: 0 }}
//             transition={{ type: "spring", stiffness: 300, damping: 30 }}
//           >
//             <div className="flex items-center space-x-2">
//               <span className="bg-white text-green-600 px-2 py-1 rounded-lg font-bold">
//                 {state.items.reduce((sum, item) => sum + item.quantity, 0)}
//               </span>
//               <span>Item{state.items.length !== 1 ? 's' : ''}</span>
//             </div>
//             <div className="flex items-center space-x-2">
//               <ShoppingCart className="w-5 h-5" />
//               <span>View Cart</span>
//             </div>
//           </motion.button>
//         </div>
//       )}

//       <MenuSidebar
//         isOpen={isSidebarOpen}
//         onClose={() => setIsSidebarOpen(false)}
//         onLogout={handleLogout}
//       />
//     </div>
//   );
// }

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
      localStorage.removeItem('userEmail');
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
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-[#fde2bd] sticky top-0 z-10">
        <div className="flex items-center justify-between px-4 py-4">
          <div className="flex items-center space-x-2">
            <Zap className="w-5 h-5" />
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
        className="h-32 bg-cover bg-center bg-no-repeat relative"
        style={{
          backgroundImage: "url('/menubanner.png')"
        }}
      >
      </div>

      {/* Handpicked Section */}
      <div className="px-4 py-4">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Handpicked For You!</h2>
        <div className="flex space-x-3 overflow-x-auto pb-2">
          {filteredItems.slice(0, 5).map((item, index) => {
            const quantity = getCartQuantity(item.id);
            const originalPrice = Math.floor(Number(item.price) * 2.5);
            const savings = originalPrice - Number(item.price);

            return (
              <motion.div
                key={`handpicked-${item.id}`}
                className="flex-shrink-0 w-32"
                whileHover={{ scale: 1.02 }}
              >
                <div className="bg-white rounded-2xl overflow-hidden border border-gray-100">
                  <div className="relative">
                    <div className="w-full h-20 relative">
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        className="object-cover"
                        sizes="128px"
                      />
                    </div>
                  </div>

                  <div className="p-3">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="text-lg font-bold text-gray-900">₹{item.price}</p>
                        <p className="text-xs text-gray-500 line-through">₹{originalPrice}</p>
                      </div>
                    </div>

                    <p className="text-xs text-gray-600 mb-1 truncate">{item.name}</p>
                    <div className="text-xs text-green-600 font-medium mb-3">
                      SAVE ₹{savings}
                    </div>

                    {quantity > 0 ? (
                      <div className="flex items-center justify-between bg-pink-500 rounded-lg p-1">
                        <button
                          onClick={() => {
                            if (quantity === 1) {
                              removeItem(item.id);
                            } else {
                              updateQuantity(item.id, quantity - 1);
                            }
                          }}
                          className="w-6 h-6 bg-white rounded flex items-center justify-center text-pink-500"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-white font-bold text-sm">{quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.id, quantity + 1)}
                          className="w-6 h-6 bg-white rounded flex items-center justify-center text-pink-500"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => addItem(item)}
                        className="w-full bg-white border border-pink-500 text-pink-500 py-1.5 rounded-lg font-bold text-xs hover:bg-pink-50 transition-colors"
                      >
                        ADD
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* What's On Your Mind */}
      <div className="px-4 py-6">
        <h2 className="text-xl font-bold text-gray-900 mb-6 text-center sm:text-left">What's On Your Mind?</h2>
        <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6 sm:gap-6">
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
      <div className="px-4 py-4">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Bestsellers</h2>

        <div className="space-y-4">
          {filteredItems.map((item) => {
            const quantity = getCartQuantity(item.id);
            const isDisabled = menuStatus === 'closed';
            const originalPrice = Math.floor(Number(item.price) * 2.5);
            const savings = originalPrice - Number(item.price);

            return (
              <motion.div
                key={item.id}
                className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
                whileHover={{ scale: 1.01 }}
              >
                <div className="flex">
                  <div className="flex-1 p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 text-base mb-1">{item.name}</h3>
                        <p className="text-xs text-gray-500 mb-2">{item.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 mb-2">
                      <span className="text-lg font-bold text-gray-900">₹{item.price}</span>
                      <span className="text-sm text-gray-500 line-through">₹{originalPrice}</span>
                    </div>

                    <div className="text-xs text-green-600 font-medium mb-4">
                      SAVE ₹{savings}
                    </div>

                    {item.available && !isDisabled ? (
                      quantity > 0 ? (
                        <div className="flex items-center justify-between bg-pink-500 rounded-lg p-2 w-24">
                          <button
                            onClick={() => {
                              if (quantity === 1) {
                                removeItem(item.id);
                              } else {
                                updateQuantity(item.id, quantity - 1);
                              }
                            }}
                            className="w-6 h-6 bg-white rounded flex items-center justify-center text-pink-500"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <span className="text-white font-bold">{quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.id, quantity + 1)}
                            className="w-6 h-6 bg-white rounded flex items-center justify-center text-pink-500"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => addItem(item)}
                          className="bg-white border border-pink-500 text-pink-500 px-6 py-2 rounded-lg font-bold text-sm hover:bg-pink-50 transition-colors"
                        >
                          ADD
                        </button>
                      )
                    ) : (
                      <button
                        className="bg-gray-200 text-gray-400 px-6 py-2 rounded-lg font-bold text-sm cursor-not-allowed"
                        disabled
                      >
                        {isDisabled ? 'Currently Closed' : 'Out of Stock'}
                      </button>
                    )}
                  </div>

                  <div className="w-24 h-24 m-4 relative">
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      className="object-cover rounded-xl"
                      sizes="96px"
                    />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Bottom spacing for cart button */}
      <div className="pb-24"></div>

      {/* Cart Button */}
      {state.items.length > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-30">
          <motion.button
            onClick={() => router.push('/cart')}
            className="w-full bg-pink-500 text-white py-4 rounded-xl font-bold text-lg flex items-center justify-between px-6 shadow-lg"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            <div className="flex items-center space-x-2">
              <span className="bg-white text-pink-500 px-3 py-1 rounded-lg font-bold">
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