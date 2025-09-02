export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image: string;
  available: boolean;
  tags?: string[];
}

export const menuCategories = [
  { id: 'coffee', name: 'Coffee', icon: '☕' },
  { id: 'shakes', name: 'Shakes & Smoothies', icon: '🥤' },
  { id: 'snacks', name: 'Snacks', icon: '🍟' },
  { id: 'sandwiches', name: 'Sandwiches', icon: '🥪' },
  { id: 'desserts', name: 'Desserts', icon: '🍰' },
];

export const menuItems: MenuItem[] = [
  // Snacks
  { id: '1', name: 'Loaded Fries', description: 'Crispy fries with cheese and toppings', price: 90, category: 'snacks', image: '/Menu/loaded-fries.jpg', available: true, tags: ['fries', 'cheesy'] },
  { id: '2', name: 'Loaded Nachos', description: 'Nachos loaded with cheese and toppings', price: 100, category: 'snacks', image: '/Menu/loaded-nachos.jpg', available: true, tags: ['nachos', 'cheesy'] },
  { id: '3', name: 'Peri Peri Fries', description: 'Fries with peri peri seasoning', price: 60, category: 'snacks', image: '/Menu/peri-peri-fries.jpg', available: true, tags: ['spicy', 'fries'] },
  { id: '4', name: 'Chicken Cutlet', description: 'Crispy fried chicken cutlet', price: 25, category: 'snacks', image: '/Menu/chicken-cutlet.jpg', available: true, tags: ['chicken', 'fried'] },
  { id: '5', name: 'Chicken Samosa', description: 'Pastry stuffed with chicken filling', price: 25, category: 'snacks', image: '/Menu/chicken-samosa.jpg', available: true, tags: ['samosa', 'chicken'] },
  { id: '6', name: 'Pizza Pockets', description: 'Stuffed pizza pockets (2 pcs)', price: 40, category: 'snacks', image: '/Menu/pizza-pockets.jpg', available: true, tags: ['pizza', 'snack'] },
  { id: '7', name: 'Cheesy Pizza Fingers', description: 'Cheesy pizza fingers (4 pcs)', price: 50, category: 'snacks', image: '/Menu/cheesy-pizza-fingers.jpg', available: true, tags: ['pizza', 'cheese'] },

  // Desserts
  { id: '8', name: 'Choco Lava', description: 'Warm chocolate lava cake', price: 60, category: 'desserts', image: '/Menu/choco-lava.jpg', available: true, tags: ['chocolate', 'cake'] },
  { id: '9', name: 'Brownie', description: 'Rich fudgy brownie', price: 80, category: 'desserts', image: '/Menu/brownie.jpg', available: true, tags: ['brownie', 'chocolate'] },

  // Waffles
  { id: '10', name: 'Vanilla Waffle - Milk/Dark/White', description: 'Vanilla base with choice of milk, dark or white chocolate', price: 80, category: 'desserts', image: '/Menu/vanilla-waffle.jpg', available: true, tags: ['vanilla', 'waffle'] },
  { id: '11', name: 'Vanilla Waffle - Hazelnut', description: 'Vanilla base with hazelnut spread', price: 90, category: 'desserts', image: '/Menu/vanilla-hazelnut-waffle.jpg', available: true, tags: ['vanilla', 'hazelnut'] },
  { id: '12', name: 'Choco Waffle - Milk/Dark/White', description: 'Chocolate base with choice of milk, dark or white chocolate', price: 90, category: 'desserts', image: '/Menu/choco-waffle.jpg', available: true, tags: ['chocolate', 'waffle'] },
  { id: '13', name: 'Choco Waffle - Hazelnut', description: 'Chocolate base with hazelnut spread', price: 100, category: 'desserts', image: '/Menu/choco-hazelnut-waffle.jpg', available: true, tags: ['chocolate', 'hazelnut'] },
  { id: '14', name: 'Red Velvet Waffle - Milk/Dark/White', description: 'Red velvet base with choice of milk, dark or white chocolate', price: 90, category: 'desserts', image: '/Menu/red-velvet-waffle.jpg', available: true, tags: ['red-velvet', 'waffle'] },
  { id: '15', name: 'Red Velvet Waffle - Hazelnut', description: 'Red velvet base with hazelnut spread', price: 100, category: 'desserts', image: '/Menu/red-velvet-hazelnut-waffle.jpg', available: true, tags: ['red-velvet', 'hazelnut'] },

  // Shakes & Smoothies
  { id: '16', name: 'Protein Shake', description: 'Protein-rich shake with ice cream (Sujata mixer)', price: 120, category: 'shakes', image: '/Menu/protein-shake.jpg', available: true, tags: ['protein', 'shake'] },
  { id: '17', name: 'Milo Dinosaur', description: 'Chocolate Milo shake topped with extra Milo', price: 90, category: 'shakes', image: '/Menu/milo-dinosaur.jpg', available: true, tags: ['milo', 'shake'] },
  { id: '18', name: 'Peanut Butter Smoothie', description: 'Smooth blend with peanut butter (blender)', price: 90, category: 'shakes', image: '/Menu/peanut-butter-smoothie.jpg', available: true, tags: ['smoothie', 'peanut-butter'] },
  { id: '19', name: 'Brownie Shake', description: 'Thick shake blended with brownie (blender)', price: 110, category: 'shakes', image: '/Menu/brownie-shake.jpg', available: true, tags: ['shake', 'brownie'] },

  // Sandwiches
  { id: '20', name: 'Chicken Sandwich', description: 'Grilled chicken sandwich', price: 85, category: 'sandwiches', image: '/Menu/chicken-sandwich.jpg', available: true, tags: ['chicken', 'grilled'] },
  { id: '21', name: 'Paneer Sandwich', description: 'Grilled paneer sandwich', price: 85, category: 'sandwiches', image: '/Menu/paneer-sandwich.jpg', available: true, tags: ['paneer', 'veg'] },

  // Coffee
  { id: '22', name: 'Black Coffee', description: 'Classic hot black coffee', price: 25, category: 'coffee', image: '/Menu/black-coffee.jpg', available: true, tags: ['black', 'hot'] },
  { id: '23', name: 'Iced Coffee', description: 'Chilled refreshing iced coffee', price: 30, category: 'coffee', image: '/Menu/iced-coffee.jpg', available: true, tags: ['iced', 'cold'] },
  { id: '24', name: 'Americano', description: 'Espresso with hot water', price: 35, category: 'coffee', image: '/Menu/americano.jpg', available: true, tags: ['americano', 'hot'] },
  { id: '25', name: 'Espresso', description: 'Strong and bold espresso shot', price: 35, category: 'coffee', image: '/Menu/espresso.jpg', available: true, tags: ['espresso', 'strong'] },
  { id: '26', name: 'Cappuccino', description: 'Espresso with steamed milk and foam', price: 45, category: 'coffee', image: '/Menu/cappuccino.jpg', available: true, tags: ['cappuccino', 'frothy'] },
  { id: '27', name: 'Latte', description: 'Smooth espresso with milk', price: 45, category: 'coffee', image: '/Menu/latte.jpg', available: true, tags: ['latte', 'creamy'] },
];
