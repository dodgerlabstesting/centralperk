'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  Edit2, 
  Trash2, 
  Save, 
  X, 
  Image as ImageIcon,
  ToggleLeft,
  ToggleRight,
  FolderPlus,
  Upload,
  AlertTriangle,
  ArrowLeft,
  Search,
  Filter,
  XCircle
} from 'lucide-react';
import Image from 'next/image';
import { MenuItem, MenuCategory } from '@/data/menu';
import ImageCropper from '@/components/ImageCropper';
import LoadingSpinner from '@/components/LoadingSpinner';
import { hashString } from '@/lib/utils';

export default function MenuEditorPage() {
  // Authentication states
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  
  // Existing states
  const [items, setItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategory, setNewCategory] = useState({ id: '', name: '', emoji: '' });
  const [editForm, setEditForm] = useState<MenuItem>({} as MenuItem);
  
  // Image cropping states
  const [showImageCropper, setShowImageCropper] = useState(false);
  const [tempImageSrc, setTempImageSrc] = useState<string>('');
  const [croppedImage, setCroppedImage] = useState<string>('');
  
  // Delete confirmation states
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<MenuItem | null>(null);
  
  // Search and filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'available' | 'unavailable'>('all');
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  // Authentication check on mount
  useEffect(() => {
    async function checkAuthAndFetchData() {
      try {
        const authRes = await fetch('/api/check-auth');
        const authData = await authRes.json();
        
        if (!authData.success) {
          router.replace('/login?from=/menu-editor');
          return;
        }
        
        if (authData.role !== 'admin') {
          // Redirect non-admin users to their appropriate dashboard
          if (authData.role === 'barista') {
            router.replace('/barista-dashboard');
          } else {
            router.replace('/dashboard');
          }
          return;
        }
        
        // User is authenticated and is admin, proceed to fetch menu
        setIsAuthorized(true);
        await fetchMenu();
      } catch (error) {
        console.error('Authentication check failed:', error);
        router.replace('/login?from=/menu-editor');
      } finally {
        setIsLoading(false);
      }
    }

    checkAuthAndFetchData();
  }, [router]);

  const fetchMenu = async () => {
    try {
      const res = await fetch('/api/menu');
      if (!res.ok) {
        throw new Error('Failed to fetch menu');
      }
      const data = await res.json();
      setItems(data.items || []);
      setCategories(data.categories || []);
    } catch (error) {
      console.error('Failed to fetch menu:', error);
      // Could show an error toast here
    }
  };

  const handleAvailabilityToggle = async (item: MenuItem) => {
    const updatedItem = { ...item, available: !item.available };
    try {
      const res = await fetch('/api/menu', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'item',
          data: updatedItem
        }),
      });
      
      if (res.ok) {
        setItems(prev => prev.map(i => 
          i.id === item.id ? updatedItem : i
        ));
      } else {
        const errorData = await res.json();
        if (res.status === 401) {
          router.replace('/login?from=/menu-editor');
        } else {
          alert(errorData.error || 'Failed to update item availability');
        }
      }
    } catch (error) {
      console.error('Error toggling availability:', error);
      alert('Network error. Please try again.');
    }
  };

  const handleEditItem = (item: MenuItem) => {
    setEditingItem(item);
    setEditForm({ ...item });
    setCroppedImage(item.image || '');
  };

  // Delete Item Functions
  const handleDeleteItem = (item: MenuItem) => {
    setItemToDelete(item);
    setShowDeleteConfirm(true);
  };

  const confirmDeleteItem = async () => {
    if (!itemToDelete) return;

    try {
      const res = await fetch('/api/menu', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'item',
          id: itemToDelete.id
        }),
      });

      if (res.ok) {
        setItems(prev => prev.filter(item => item.id !== itemToDelete.id));
        setShowDeleteConfirm(false);
        setItemToDelete(null);
      } else {
        const errorData = await res.json();
        if (res.status === 401) {
          router.replace('/login?from=/menu-editor');
        } else {
          alert(errorData.error || 'Failed to delete item. Please try again.');
        }
      }
    } catch (error) {
      console.error('Error deleting item:', error);
      alert('Network error. Please try again.');
    }
  };

  const handleAddNewItem = () => {
    const newItem: MenuItem = {
      id: '',
      name: '',
      description: '',
      price: 0,
      category: categories.length > 0 ? categories[0].id : '',
      image: '',
      available: true,
      tags: [],
      foodType: 'veg' // Default to veg
    };
    setEditingItem(newItem);
    setEditForm(newItem);
    setCroppedImage('');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === 'price') {
      setEditForm(prev => ({ ...prev, [name]: Number(value) || 0 }));
    } else {
      setEditForm(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleTagsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const tags = e.target.value.split(',').map(tag => tag.trim()).filter(Boolean);
    setEditForm(prev => ({ ...prev, tags }));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        alert('Please select a valid image file');
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        alert('Image size should be less than 5MB');
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        setTempImageSrc(result);
        setShowImageCropper(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCropComplete = (croppedImageSrc: string) => {
    setCroppedImage(croppedImageSrc);
    setEditForm(prev => ({ ...prev, image: croppedImageSrc }));
    setShowImageCropper(false);
    setTempImageSrc('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleCropCancel = () => {
    setShowImageCropper(false);
    setTempImageSrc('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSave = async () => {
    if (!editForm.name || !editForm.description || !editForm.price || !editForm.category) {
      alert('Please fill in all required fields');
      return;
    }

    if (!editForm.foodType) {
      alert('Please select a food type (Veg/Non-Veg/Egg)');
      return;
    }

    const itemData = {
      ...editForm,
      id: editForm.id || hashString(editForm.name + Date.now().toString()),
      available: editForm.available ?? true,
      tags: editForm.tags || [],
      foodType: editForm.foodType || 'veg'
    };

    try {
      const res = await fetch('/api/menu', {
        method: editForm.id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'item',
          data: itemData
        }),
      });

      if (res.ok) {
        if (editForm.id) {
          setItems(prev => prev.map(item => 
            item.id === itemData.id ? itemData : item
          ));
        } else {
          setItems(prev => [...prev, itemData]);
        }
        setEditingItem(null);
        setCroppedImage('');
        setEditForm({} as MenuItem);
      } else {
        const errorData = await res.json();
        if (res.status === 401) {
          router.replace('/login?from=/menu-editor');
        } else {
          alert(errorData.error || 'Failed to save item. Please try again.');
        }
      }
    } catch (error) {
      console.error('Error saving item:', error);
      alert('Network error. Please try again.');
    }
  };

  const handleCategoryInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setNewCategory(prev => ({ ...prev, [name]: value }));
  };

  const handleAddCategory = async () => {
    if (!newCategory.name.trim()) {
      alert('Please enter a category name');
      return;
    }

    if (!newCategory.emoji.trim()) {
      alert('Please select an emoji for the category');
      return;
    }

    const categoryData = {
      id: newCategory.name.toLowerCase().replace(/\s+/g, '-'),
      name: newCategory.name.trim(),
      icon: 'Coffee',
      emoji: newCategory.emoji.trim()
    };

    try {
      const res = await fetch('/api/menu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'category',
          data: categoryData
        }),
      });

      if (res.ok) {
        setCategories(prev => [...prev, categoryData]);
        setNewCategory({ id: '', name: '', emoji: '' });
        setIsAddingCategory(false);
      } else {
        const errorData = await res.json();
        if (res.status === 401) {
          router.replace('/login?from=/menu-editor');
        } else {
          alert(errorData.error || 'Failed to add category. Please try again.');
        }
      }
    } catch (error) {
      console.error('Error adding category:', error);
      alert('Network error. Please try again.');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/logout', { method: 'POST' });
    router.replace('/login');
  };

  // Filter items based on search and filters
  const filteredItems = items.filter(item => {
    // Search filter
    const matchesSearch = searchQuery === '' || 
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
    
    // Category filter
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    
    // Availability filter
    const matchesAvailability = availabilityFilter === 'all' || 
      (availabilityFilter === 'available' && item.available) ||
      (availabilityFilter === 'unavailable' && !item.available);
    
    return matchesSearch && matchesCategory && matchesAvailability;
  });

  // Show loading spinner while checking authentication
  if (isLoading) {
    return <LoadingSpinner message="Checking permissions..." />;
  }

  // Don't render anything if not authorized (will be redirected)
  if (!isAuthorized) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 sticky top-0 z-40 -mx-4 md:-mx-6 px-4 md:px-6 py-4 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.back()}
                className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
                aria-label="Go back"
              >
                <ArrowLeft className="w-5 h-5 text-gray-700" />
              </button>
              <div>
                <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Menu Editor</h1>
                <p className="text-sm text-gray-600 mt-1">Manage your menu items and categories</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setIsAddingCategory(true)}
                className="flex-1 sm:flex-initial bg-white border-2 border-blue-600 text-blue-600 px-4 py-2.5 rounded-lg flex items-center justify-center gap-2 hover:bg-blue-50 transition-colors font-medium"
              >
                <FolderPlus className="w-5 h-5" />
                <span className="hidden sm:inline">Add Category</span>
                <span className="sm:hidden">Category</span>
              </button>
              <button
                onClick={handleAddNewItem}
                className="flex-1 sm:flex-initial bg-blue-600 text-white px-4 py-2.5 rounded-lg flex items-center justify-center gap-2 hover:bg-blue-700 transition-colors font-medium shadow-sm"
              >
                <Plus className="w-5 h-5" />
                <span className="hidden sm:inline">Add Item</span>
                <span className="sm:hidden">Item</span>
              </button>
            </div>
          </div>
        </div>

        {/* Search and Filter Section */}
        <div className="bg-white border border-gray-200 rounded-lg p-4 mb-6">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search Bar */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search by name, description, or tags..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-10 py-2.5 rounded-lg border border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Category Filter */}
            <div className="flex gap-3">
              <div className="relative flex-1 lg:w-48">
                <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-300 text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-colors bg-white appearance-none cursor-pointer"
                >
                  <option value="all">All Categories</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>
                      {cat.emoji} {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Availability Filter */}
              <div className="relative flex-1 lg:w-48">
                <select
                  value={availabilityFilter}
                  onChange={(e) => setAvailabilityFilter(e.target.value as 'all' | 'available' | 'unavailable')}
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-300 text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-colors bg-white appearance-none cursor-pointer"
                >
                  <option value="all">All Items</option>
                  <option value="available">Available Only</option>
                  <option value="unavailable">Unavailable Only</option>
                </select>
              </div>
            </div>
          </div>

          {/* Active Filters Display */}
          {(searchQuery || selectedCategory !== 'all' || availabilityFilter !== 'all') && (
            <div className="mt-4 flex items-center gap-2 flex-wrap">
              <span className="text-sm text-gray-600">Active filters:</span>
              {searchQuery && (
                <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-md text-sm flex items-center gap-1">
                  Search: &quot;{searchQuery}&quot;
                  <button onClick={() => setSearchQuery('')} className="hover:text-blue-900">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {selectedCategory !== 'all' && (
                <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-md text-sm flex items-center gap-1">
                  Category: {categories.find(c => c.id === selectedCategory)?.name}
                  <button onClick={() => setSelectedCategory('all')} className="hover:text-blue-900">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {availabilityFilter !== 'all' && (
                <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-md text-sm flex items-center gap-1">
                  {availabilityFilter === 'available' ? 'Available' : 'Unavailable'}
                  <button onClick={() => setAvailabilityFilter('all')} className="hover:text-blue-900">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                  setAvailabilityFilter('all');
                }}
                className="px-3 py-1 bg-gray-100 text-gray-700 rounded-md text-sm hover:bg-gray-200 transition-colors"
              >
                Clear all
              </button>
            </div>
          )}

          {/* Results Count */}
          <div className="mt-3 text-sm text-gray-600">
            Showing {filteredItems.length} of {items.length} items
          </div>
        </div>

        {/* Menu Items Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {filteredItems.length === 0 ? (
            <div className="col-span-full text-center py-12">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Search className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No items found</h3>
              <p className="text-gray-600 mb-4">Try adjusting your search or filters</p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                  setAvailabilityFilter('all');
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Clear filters
              </button>
            </div>
          ) : (
            filteredItems.map((item, index) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(index * 0.05, 0.3) }}
              className="bg-white border border-gray-200 rounded-lg overflow-hidden hover:shadow-lg hover:border-blue-300 transition-all relative group"
            >
              {/* Availability Toggle */}
              <button
                onClick={() => handleAvailabilityToggle(item)}
                className="absolute top-3 right-3 z-10 bg-white p-2 rounded-lg shadow-md transition-all duration-300 hover:scale-110 hover:shadow-lg"
                title={item.available ? 'Click to mark as unavailable' : 'Click to mark as available'}
              >
                {item.available ? (
                  <ToggleRight className="w-7 h-7 text-green-600" />
                ) : (
                  <ToggleLeft className="w-7 h-7 text-gray-400" />
                )}
              </button>

              <div className="relative h-44 bg-gray-100">
                <Image
                  src={item.image}
                  alt={item.name}
                  fill
                  className="object-cover"
                />
                {/* Food Type Icon */}
                {item.foodType && (
                  <div className="absolute top-2 left-2 w-6 h-6 bg-white rounded-sm shadow-md p-1">
                    <Image
                      src={`/${item.foodType === 'non-veg' ? 'nonveg' : item.foodType}.png`}
                      alt={item.foodType}
                      fill
                      className="object-contain"
                    />
                  </div>
                )}
              </div>

              <div className="p-4">
                <div className="mb-3">
                  <h3 className="font-bold text-lg text-gray-900 mb-1 line-clamp-1">{item.name}</h3>
                  <p className="text-gray-600 text-sm line-clamp-2">{item.description}</p>
                </div>

                <div className="flex justify-between items-center mb-3">
                  <span className="text-xl font-bold text-gray-900">₹{item.price}</span>
                  <span className={`px-2.5 py-1 rounded-md text-xs font-medium ${
                    item.available 
                      ? 'bg-green-100 text-green-700 border border-green-200' 
                      : 'bg-red-100 text-red-700 border border-red-200'
                  }`}>
                    {item.available ? 'Available' : 'Unavailable'}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 mb-4 min-h-[24px]">
                  {item.tags?.slice(0, 3).map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 text-xs font-medium"
                    >
                      {tag}
                    </span>
                  ))}
                  {item.tags && item.tags.length > 3 && (
                    <span className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 text-xs font-medium">
                      +{item.tags.length - 3}
                    </span>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEditItem(item)}
                    className="flex-1 bg-blue-600 text-white py-2 rounded-lg flex items-center justify-center gap-2 hover:bg-blue-700 transition-colors font-medium text-sm"
                  >
                    <Edit2 className="w-4 h-4" />
                    Edit
                  </button>
                  <button
                    onClick={() => handleDeleteItem(item)}
                    className="bg-red-600 text-white py-2 px-4 rounded-lg hover:bg-red-700 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
            ))
          )}
        </div>

        {/* Delete Item Confirmation Modal */}
        <AnimatePresence>
          {showDeleteConfirm && itemToDelete && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-lg p-6 max-w-md w-full shadow-xl"
              >
                <div className="flex items-start gap-4 mb-4">
                  <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <AlertTriangle className="w-5 h-5 text-red-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">Delete Menu Item</h3>
                    <p className="text-sm text-gray-600 mt-1">This action cannot be undone</p>
                  </div>
                </div>
                
                <div className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="text-sm text-gray-700">
                    Are you sure you want to delete <strong className="text-gray-900">&quot;{itemToDelete.name}&quot;</strong>?
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setShowDeleteConfirm(false);
                      setItemToDelete(null);
                    }}
                    className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmDeleteItem}
                    className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center justify-center gap-2 font-medium"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

      {/* Add Category Modal */}
      {isAddingCategory && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-lg p-6 max-w-md w-full shadow-xl"
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900">Add New Category</h2>
              <button
                onClick={() => {
                  setIsAddingCategory(false);
                  setNewCategory({ id: '', name: '', emoji: '' });
                }}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>

            <div className="space-y-4">
              <label className="block">
                <span className="text-sm font-medium text-gray-700">Category Name *</span>
                <input
                  type="text"
                  name="name"
                  value={newCategory.name}
                  onChange={handleCategoryInputChange}
                  placeholder="Enter category name"
                  className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-colors"
                  required
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-gray-700">Category Emoji *</span>
                <div className="mt-1.5 relative">
                  <input
                    type="text"
                    name="emoji"
                    value={newCategory.emoji}
                    onChange={handleCategoryInputChange}
                    placeholder="e.g., ☕, 🥤, 🍰"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-colors"
                    maxLength={2}
                    required
                  />
                  {newCategory.emoji && (
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-2xl">
                      {newCategory.emoji}
                    </div>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-1.5">
                  Choose an emoji that represents your category
                </p>
              </label>

              {/* Preview */}
              {newCategory.name && newCategory.emoji && (
                <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                  <p className="text-xs font-medium text-gray-600 mb-2">Preview:</p>
                  <div className="flex items-center gap-3 bg-white px-4 py-2.5 rounded-lg border border-gray-200">
                    <span className="text-xl">{newCategory.emoji}</span>
                    <span className="font-medium text-gray-900">{newCategory.name}</span>
                  </div>
                </div>
              )}

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => {
                    setIsAddingCategory(false);
                    setNewCategory({ id: '', name: '', emoji: '' });
                  }}
                  className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddCategory}
                  disabled={!newCategory.name.trim() || !newCategory.emoji.trim()}
                  className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Save className="w-4 h-4" />
                  Add Category
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Edit Modal */}
      {editingItem && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-lg p-6 max-w-lg w-full my-8 shadow-xl"
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900">
                {editingItem.id ? 'Edit Menu Item' : 'Add New Item'}
              </h2>
              <button
                onClick={() => {
                  setEditingItem(null);
                  setCroppedImage('');
                  setEditForm({} as MenuItem);
                }}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-600" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="space-y-4">
                <label className="block">
                  <span className="text-sm font-medium text-gray-700">Name *</span>
                  <input
                    type="text"
                    name="name"
                    value={editForm.name || ''}
                    onChange={handleInputChange}
                    placeholder="Enter item name"
                    className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-colors"
                    required
                  />
                </label>

                <label className="block">
                  <span className="text-sm font-medium text-gray-700">Description *</span>
                  <textarea
                    name="description"
                    value={editForm.description || ''}
                    onChange={handleInputChange}
                    rows={3}
                    placeholder="Enter item description"
                    className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-colors resize-none"
                    required
                  />
                </label>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block">
                      <span className="text-sm font-medium text-gray-700">Price (₹) *</span>
                      <input
                        type="number"
                        name="price"
                        value={editForm.price || ''}
                        onChange={handleInputChange}
                        min="0"
                        placeholder="0"
                        className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-colors"
                        required
                      />
                    </label>
                  </div>

                  <div>
                    <label className="block">
                      <span className="text-sm font-medium text-gray-700">Category *</span>
                      <select
                        name="category"
                        value={editForm.category || ''}
                        onChange={handleInputChange}
                        className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-gray-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-colors bg-white"
                        required
                      >
                        <option value="">Select</option>
                        {categories.map(cat => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>

                {/* Image Upload Section */}
                <div className="space-y-3">
                  <span className="text-sm font-medium text-gray-700">Image</span>
                  
                  {(croppedImage || editForm.image) && (
                    <div className="relative w-32 h-32 mx-auto bg-gray-100 rounded-lg overflow-hidden border-2 border-gray-200">
                      <Image
                        src={croppedImage || editForm.image}
                        alt="Preview"
                        fill
                        className="object-cover"
                      />
                    </div>
                  )}

                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="bg-blue-50 text-blue-600 px-4 py-2.5 rounded-lg flex items-center gap-2 hover:bg-blue-100 transition-colors border border-blue-200 font-medium"
                    >
                      <Upload className="w-4 h-4" />
                      {croppedImage || editForm.image ? 'Change Image' : 'Upload Image'}
                    </button>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>

                <label className="block">
                  <span className="text-sm font-medium text-gray-700">Tags (comma-separated)</span>
                  <input
                    type="text"
                    value={editForm.tags?.join(', ') || ''}
                    onChange={handleTagsChange}
                    placeholder="e.g., spicy, vegetarian, popular"
                    className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-colors"
                  />
                </label>

                {/* Food Type Selector */}
                <div className="space-y-2">
                  <span className="text-sm font-medium text-gray-700">Food Type *</span>
                  <div className="grid grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() => setEditForm(prev => ({ ...prev, foodType: 'veg' }))}
                      className={`flex flex-col items-center justify-center py-3 px-2 rounded-lg border-2 transition-all ${
                        editForm.foodType === 'veg'
                          ? 'border-green-500 bg-green-50 shadow-md'
                          : 'border-gray-200 bg-white hover:border-green-300'
                      }`}
                    >
                      <div className="w-6 h-6 mb-1.5 relative">
                        <Image src="/veg.png" alt="Veg" fill className="object-contain" />
                      </div>
                      <span className="text-xs font-medium text-gray-700">Veg</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditForm(prev => ({ ...prev, foodType: 'non-veg' }))}
                      className={`flex flex-col items-center justify-center py-3 px-2 rounded-lg border-2 transition-all ${
                        editForm.foodType === 'non-veg'
                          ? 'border-red-500 bg-red-50 shadow-md'
                          : 'border-gray-200 bg-white hover:border-red-300'
                      }`}
                    >
                      <div className="w-6 h-6 mb-1.5 relative">
                        <Image src="/nonveg.png" alt="Non-Veg" fill className="object-contain" />
                      </div>
                      <span className="text-xs font-medium text-gray-700">Non-Veg</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditForm(prev => ({ ...prev, foodType: 'egg' }))}
                      className={`flex flex-col items-center justify-center py-3 px-2 rounded-lg border-2 transition-all ${
                        editForm.foodType === 'egg'
                          ? 'border-yellow-500 bg-yellow-50 shadow-md'
                          : 'border-gray-200 bg-white hover:border-yellow-300'
                      }`}
                    >
                      <div className="w-6 h-6 mb-1.5 relative">
                        <Image src="/egg.png" alt="Egg" fill className="object-contain" />
                      </div>
                      <span className="text-xs font-medium text-gray-700">Egg</span>
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between py-4 px-4 bg-gray-50 rounded-lg border border-gray-200">
                  <div>
                    <span className="text-sm font-medium text-gray-700">Availability Status</span>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {editForm.available ? 'Item is available for order' : 'Item is currently unavailable'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditForm(prev => ({ ...prev, available: !prev.available }))}
                    className={`p-2 rounded-lg transition-all ${
                      editForm.available ? 'text-green-600 hover:bg-green-50 hover:scale-110' : 'text-gray-400 hover:bg-gray-100 hover:scale-110'
                    }`}
                    title={editForm.available ? 'Click to mark as unavailable' : 'Click to mark as available'}
                  >
                    {editForm.available ? (
                      <ToggleRight className="w-10 h-10" />
                    ) : (
                      <ToggleLeft className="w-10 h-10" />
                    )}
                  </button>
                </div>

                <div className="flex gap-3 mt-6 pt-4 border-t border-gray-200">
                  <button
                    onClick={() => {
                      setEditingItem(null);
                      setCroppedImage('');
                      setEditForm({} as MenuItem);
                    }}
                    className="flex-1 px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSave}
                    className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2 font-medium"
                  >
                    <Save className="w-4 h-4" />
                    Save
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Image Cropper Modal */}
      {showImageCropper && (
        <ImageCropper
          image={tempImageSrc}
          onCropComplete={handleCropComplete}
          onCancel={handleCropCancel}
        />
      )}
    </div>
    </div>
  );
}
