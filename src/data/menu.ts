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
  {
    id: '1',
    name: 'Loaded Fries',
    description: 'Crispy fries loaded with cheese and toppings',
    price: 90,
    category: 'snacks',
    image: '/Menu/loaded-fries.jpg',
    available: true,
    tags: ['fries', 'cheesy', 'savory']
  },
  {
    id: '2',
    name: 'Loaded Nachos',
    description: 'Crunchy nachos with cheese and toppings',
    price: 100,
    category: 'snacks',
    image: '/Menu/loaded-nachos.jpg',
    available: true,
    tags: ['nachos', 'cheesy', 'savory']
  },
  {
    id: '3',
    name: 'Peri Peri Fries',
    description: 'Spicy peri peri seasoned fries',
    price: 60,
    category: 'snacks',
    image: '/Menu/peri-peri-fries.jpg',
    available: true,
    tags: ['fries', 'spicy']
  },
  {
    id: '4',
    name: 'Chicken Cutlet',
    description: 'Crispy fried chicken cutlet',
    price: 25,
    category: 'snacks',
    image: '/Menu/chicken-cutlet.jpg',
    available: true,
    tags: ['chicken', 'fried', 'snack']
  },
  {
    id: '5',
    name: 'Chicken Samosa',
    description: 'Deep-fried pastry with chicken filling',
    price: 25,
    category: 'snacks',
    image: '/Menu/chicken-samosa.jpg',
    available: true,
    tags: ['chicken', 'samosa', 'snack']
  },
  {
    id: '6',
    name: 'Pizza Pockets',
    description: 'Stuffed pizza pockets (2 pcs)',
    price: 40,
    category: 'snacks',
    image: '/Menu/pizza-pockets.jpg',
    available: true,
    tags: ['pizza', '2pcs', 'snack']
  },
  {
    id: '7',
    name: 'Cheesy Pizza Fingers',
    description: 'Crispy cheesy pizza fingers (4 pcs)',
    price: 50,
    category: 'snacks',
    image: '/Menu/cheesy-pizza-fingers.jpg',
    available: true,
    tags: ['pizza', 'cheesy', '4pcs']
  },

  // Desserts
  {
    id: '8',
    name: 'Choco lava',
    description: 'Warm chocolate lava cake with gooey center',
    price: 60,
    category: 'desserts',
    image: '/Menu/choco-lava.jpg',
    available: true,
    tags: ['chocolate', 'cake']
  },
  {
    id: '9',
    name: 'Brownie',
    description: 'Rich, fudgy chocolate brownie',
    price: 80,
    category: 'desserts',
    image: '/Menu/brownie.jpg',
    available: true,
    tags: ['chocolate', 'fudgy']
  },

  // Waffles (under Desserts)
  {
    id: '10',
    name: 'Vanilla Waffle - Milk/Dark/White',
    description: 'Vanilla base with choice of milk, dark, or white chocolate',
    price: 80,
    category: 'desserts',
    image: '/Menu/vanilla-waffle.jpg',
    available: true,
    tags: ['vanilla', 'waffle']
  },
  {
    id: '11',
    name: 'Vanilla Waffle - Hazelnut',
    description: 'Vanilla base with hazelnut spread',
    price: 90,
    category: 'desserts',
    image: '/Menu/vanilla-waffle-hazelnut.jpg',
    available: true,
    tags: ['vanilla', 'hazelnut', 'waffle']
  },
  {
    id: '12',
    name: 'Choco Waffle - Milk/Dark/White',
    description: 'Chocolate base with milk, dark, or white chocolate',
    price: 90,
    category: 'desserts',
    image: '/Menu/choco-waffle.jpg',
    available: true,
    tags: ['chocolate', 'waffle']
  },
  {
    id: '13',
    name: 'Choco Waffle - Hazelnut',
    description: 'Chocolate base with hazelnut spread',
    price: 100,
    category: 'desserts',
    image: '/Menu/choco-waffle-hazelnut.jpg',
    available: true,
    tags: ['chocolate', 'hazelnut', 'waffle']
  },
  {
    id: '14',
    name: 'Red Velvet Waffle - Milk/Dark/White',
    description: 'Red velvet base with milk, dark, or white chocolate',
    price: 90,
    category: 'desserts',
    image: '/Menu/red-velvet-waffle.jpg',
    available: true,
    tags: ['red-velvet', 'waffle']
  },
  {
    id: '15',
    name: 'Red Velvet Waffle - Hazelnut',
    description: 'Red velvet base with hazelnut spread',
    price: 100,
    category: 'desserts',
    image: '/Menu/red-velvet-waffle-hazelnut.jpg',
    available: true,
    tags: ['red-velvet', 'hazelnut', 'waffle']
  },

  // Shakes & Smoothies
  {
    id: '16',
    name: 'Protein Shake',
    description: 'Protein-rich shake (Sujata mixer, with ice cream)',
    price: 120,
    category: 'shakes',
    image: '/Menu/protein-shake.jpg',
    available: true,
    tags: ['protein', 'shake', 'mix']
  },
  {
    id: '17',
    name: 'Milo Dinosaur',
    description: 'Chocolate Milo shake topped with extra Milo',
    price: 90,
    category: 'shakes',
    image: '/Menu/milo-dinosaur.jpg',
    available: true,
    tags: ['milo', 'shake', 'dinosaur']
  },
  {
    id: '18',
    name: 'Peanut Butter Smoothie',
    description: 'Creamy peanut butter smoothie (blender, with ice cream)',
    price: 90,
    category: 'shakes',
    image: '/Menu/peanut-butter-smoothie.jpg',
    available: true,
    tags: ['smoothie', 'peanut-butter','peanut', 'butter']
  },
  {
    id: '19',
    name: 'Brownie Shake',
    description: 'Thick shake blended with brownie',
    price: 110,
    category: 'shakes',
    image: '/Menu/brownie-shake.jpg',
    available: true,
    tags: ['shake', 'brownie']
  },

  // Sandwiches
  {
    id: '20',
    name: 'Chicken Sandwich',
    description: 'Grilled chicken sandwich with fresh fillings',
    price: 85,
    category: 'sandwiches',
    image: '/Menu/chicken-sandwich.jpg',
    available: true,
    tags: ['chicken', 'grilled']
  },
  {
    id: '21',
    name: 'Paneer Sandwich',
    description: 'Grilled paneer sandwich with veggies',
    price: 85,
    category: 'sandwiches',
    image: '/Menu/paneer-sandwich.jpg',
    available: true,
    tags: ['paneer', 'grilled', 'veg']
  },

  // Coffee
  {
    id: '22',
    name: 'Black coffee',
    description: 'Classic black coffee',
    price: 25,
    category: 'coffee',
    image: '/Menu/black-coffee.jpg',
    available: true,
    tags: ['hot','black','coffee','classic']
  },
  {
    id: '23',
    name: 'Iced coffee',
    description: 'Chilled coffee over ice',
    price: 30,
    category: 'coffee',
    image: '/Menu/iced-coffee.jpg',
    available: true,
    tags: ['cold','chill','coffee','iced']
  },
  {
    id: '24',
    name: 'Americano',
    description: 'Espresso diluted with hot water',
    price: 35,
    category: 'coffee',
    image: '/Menu/americano.jpg',
    available: true,
    tags: ['hot','americano','espresso','coffee']
  }
];
