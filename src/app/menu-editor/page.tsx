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
  ArrowLeft
} from 'lucide-react';
import Image from 'next/image';
import { MenuItem, MenuCategory } from '@/data/menu';
import ImageCropper from '@/components/ImageCropper';
import LoadingSpinner from '@/components/LoadingSpinner';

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
      tags: []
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

    const itemData = {
      ...editForm,
      id: editForm.id || Date.now().toString(),
      available: editForm.available ?? true,
      tags: editForm.tags || []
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

  // Show loading spinner while checking authentication
  if (isLoading) {
    return <LoadingSpinner message="Checking permissions..." />;
  }

  // Don't render anything if not authorized (will be redirected)
  if (!isAuthorized) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.back()}
              className="p-2 rounded-full bg-white shadow-md hover:shadow-lg transition"
              aria-label="Go back"
            >
              <ArrowLeft className="w-5 h-5 text-orange-500" />
            </button>
            <h1 className="text-3xl font-bold text-orange-800">Menu Editor</h1>
          </div>
          <div className="flex gap-4">
            <button
              onClick={() => setIsAddingCategory(true)}
              className="bg-orange-100 text-orange-600 px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-orange-200 transition-colors"
            >
              <FolderPlus className="w-5 h-5" />
              Add Category
            </button>
            <button
              onClick={handleAddNewItem}
              className="bg-orange-500 text-white px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-orange-600 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Add Item
            </button>
          </div>
        </div>

        {/* Rest of your existing JSX remains the same... */}
        {/* Menu Items Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <motion.div
              key={item.id}
              layout
              className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow relative group"
            >
              {/* Availability Toggle */}
              <button
                onClick={() => handleAvailabilityToggle(item)}
                className="absolute top-4 right-4 z-10 bg-white/90 backdrop-blur p-2 rounded-full shadow-lg transition-all duration-300 hover:scale-110"
              >
                {item.available ? (
                  <ToggleRight className="w-6 h-6 text-green-600" />
                ) : (
                  <ToggleLeft className="w-6 h-6 text-gray-400" />
                )}
              </button>

              <div className="relative h-48">
                <Image
                  src={item.image}
                  alt={item.name}
                  fill
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4">
                  <h3 className="text-white font-bold text-xl">{item.name}</h3>
                  <p className="text-white/90 text-sm truncate">{item.description}</p>
                </div>
              </div>

              <div className="p-4">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-2xl font-bold text-orange-700">₹{item.price}</span>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    item.available 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {item.available ? 'Available' : 'Unavailable'}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 mb-4">
                  {item.tags?.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-1 rounded-full bg-orange-100 text-orange-700 text-xs font-medium"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                {/* Action Buttons - Edit and Delete */}
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEditItem(item)}
                    className="flex-1 bg-orange-100 text-orange-700 py-2 rounded-xl flex items-center justify-center gap-2 hover:bg-orange-200 transition-colors font-medium"
                  >
                    <Edit2 className="w-4 h-4" />
                    Edit Item
                  </button>
                  <button
                    onClick={() => handleDeleteItem(item)}
                    className="bg-red-100 text-red-600 py-2 px-4 rounded-xl hover:bg-red-200 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* All your existing modals remain the same... */}
        {/* Delete Item Confirmation Modal */}
        <AnimatePresence>
          {showDeleteConfirm && itemToDelete && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="bg-white rounded-2xl p-6 max-w-md w-full"
              >
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                    <AlertTriangle className="w-6 h-6 text-red-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">Delete Item</h3>
                    <p className="text-sm text-gray-600">This action cannot be undone</p>
                  </div>
                </div>
                
                <div className="mb-6 p-4 bg-gray-50 rounded-xl">
                  <p className="text-sm text-gray-700">
                    Are you sure you want to delete <strong>"{itemToDelete.name}"</strong>?
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setShowDeleteConfirm(false);
                      setItemToDelete(null);
                    }}
                    className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 rounded-xl hover:bg-gray-300 transition-colors font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmDeleteItem}
                    className="flex-1 px-4 py-2 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-colors flex items-center justify-center gap-2 font-medium"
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
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl p-6 max-w-md w-full"
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Add New Category</h2>
              <button
                onClick={() => {
                  setIsAddingCategory(false);
                  setNewCategory({ id: '', name: '', emoji: '' });
                }}
                className="p-2 hover:bg-gray-100 rounded-full"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <label className="block">
                <span className="text-sm font-semibold text-gray-800">Category Name *</span>
                <input
                  type="text"
                  name="name"
                  value={newCategory.name}
                  onChange={handleCategoryInputChange}
                  placeholder="Enter category name"
                  className="mt-1 w-full px-4 py-2 rounded-xl border border-gray-300 text-gray-900 placeholder-gray-500 focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
                  required
                />
              </label>

              <label className="block">
                <span className="text-sm font-semibold text-gray-800">Category Emoji *</span>
                <div className="mt-1 relative">
                  <input
                    type="text"
                    name="emoji"
                    value={newCategory.emoji}
                    onChange={handleCategoryInputChange}
                    placeholder="Select an emoji (e.g., ☕, 🥤, 🍰)"
                    className="w-full px-4 py-2 rounded-xl border border-gray-300 text-gray-900 placeholder-gray-500 focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
                    maxLength={2}
                    required
                  />
                  {newCategory.emoji && (
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-2xl">
                      {newCategory.emoji}
                    </div>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Choose an emoji that represents your category
                </p>
              </label>

              {/* Preview */}
              {newCategory.name && newCategory.emoji && (
                <div className="bg-gray-50 rounded-xl p-4">
                  <p className="text-sm font-medium text-gray-700 mb-2">Preview:</p>
                  <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-lg border border-gray-200">
                    <span className="text-xl">{newCategory.emoji}</span>
                    <span className="font-medium text-gray-900">{newCategory.name}</span>
                  </div>
                </div>
              )}

              <div className="flex gap-4 mt-6">
                <button
                  onClick={() => {
                    setIsAddingCategory(false);
                    setNewCategory({ id: '', name: '', emoji: '' });
                  }}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 rounded-xl hover:bg-gray-300 transition-colors font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddCategory}
                  disabled={!newCategory.name.trim() || !newCategory.emoji.trim()}
                  className="flex-1 px-4 py-2 bg-orange-500 text-white rounded-xl hover:bg-orange-600 transition-colors flex items-center justify-center gap-2 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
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
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl p-6 max-w-lg w-full my-8"
          >
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">
                {editingItem.id ? 'Edit Item' : 'Add New Item'}
              </h2>
              <button
                onClick={() => {
                  setEditingItem(null);
                  setCroppedImage('');
                  setEditForm({} as MenuItem);
                }}
                className="p-2 hover:bg-gray-100 rounded-full"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="space-y-4">
                <label className="block">
                  <span className="text-sm font-semibold text-gray-800">Name *</span>
                  <input
                    type="text"
                    name="name"
                    value={editForm.name || ''}
                    onChange={handleInputChange}
                    className="mt-1 w-full px-4 py-2 rounded-xl border border-gray-300 text-gray-900 placeholder-gray-500 focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
                    required
                  />
                </label>

                <label className="block">
                  <span className="text-sm font-semibold text-gray-800">Description *</span>
                  <textarea
                    name="description"
                    value={editForm.description || ''}
                    onChange={handleInputChange}
                    rows={3}
                    className="mt-1 w-full px-4 py-2 rounded-xl border border-gray-300 text-gray-900 placeholder-gray-500 focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
                    required
                  />
                </label>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block">
                      <span className="text-sm font-semibold text-gray-800">Price (₹) *</span>
                      <input
                        type="number"
                        name="price"
                        value={editForm.price || ''}
                        onChange={handleInputChange}
                        min="0"
                        className="mt-1 w-full px-4 py-2 rounded-xl border border-gray-300 text-gray-900 placeholder-gray-500 focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
                        required
                      />
                    </label>
                  </div>

                  <div>
                    <label className="block">
                      <span className="text-sm font-semibold text-gray-800">Category *</span>
                      <select
                        name="category"
                        value={editForm.category || ''}
                        onChange={handleInputChange}
                        className="mt-1 w-full px-4 py-2 rounded-xl border border-gray-300 text-gray-900 placeholder-gray-500 focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
                        required
                      >
                        <option value="">Select Category</option>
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
                  <span className="text-sm font-semibold text-gray-800">Image</span>
                  
                  {(croppedImage || editForm.image) && (
                    <div className="relative w-24 h-24 mx-auto">
                      <Image
                        src={croppedImage || editForm.image}
                        alt="Preview"
                        fill
                        className="object-cover rounded-xl border-2 border-gray-200"
                      />
                    </div>
                  )}

                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="bg-orange-100 text-orange-600 px-4 py-2 rounded-xl flex items-center gap-2 hover:bg-orange-200 transition-colors"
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
                  <span className="text-sm font-semibold text-gray-800">Tags (comma-separated)</span>
                  <input
                    type="text"
                    value={editForm.tags?.join(', ') || ''}
                    onChange={handleTagsChange}
                    placeholder="spicy, vegetarian, popular"
                    className="mt-1 w-full px-4 py-2 rounded-xl border border-gray-300 text-gray-900 placeholder-gray-500 focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
                  />
                </label>

                <div className="flex items-center justify-between py-2">
                  <span className="text-sm font-semibold text-gray-800">Available</span>
                  <button
                    onClick={() => setEditForm(prev => ({ ...prev, available: !prev.available }))}
                    className={`p-2 rounded-full transition-colors ${
                      editForm.available ? 'text-green-600 hover:text-green-700' : 'text-gray-500 hover:text-gray-600'
                    }`}
                  >
                    {editForm.available ? (
                      <ToggleRight className="w-10 h-10" />
                    ) : (
                      <ToggleLeft className="w-10 h-10" />
                    )}
                  </button>
                </div>

                <div className="flex gap-4 mt-6">
                  <button
                    onClick={() => {
                      setEditingItem(null);
                      setCroppedImage('');
                      setEditForm({} as MenuItem);
                    }}
                    className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 rounded-xl hover:bg-gray-300 transition-colors font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSave}
                    className="flex-1 px-4 py-2 bg-orange-500 text-white rounded-xl hover:bg-orange-600 transition-colors flex items-center justify-center gap-2 font-medium"
                  >
                    <Save className="w-4 h-4" />
                    Save Changes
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
