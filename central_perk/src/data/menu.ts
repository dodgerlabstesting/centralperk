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
  { id: 'pastries', name: 'Pastries', icon: '🥐' },
  { id: 'sandwiches', name: 'Sandwiches', icon: '🥪' },
  { id: 'desserts', name: 'Desserts', icon: '🍰' },
  { id: 'beverages', name: 'Other Beverages', icon: '🥤' },
];

export const menuItems: MenuItem[] = [
  // Coffee
  {
    id: '1',
    name: 'Central Perk Signature Blend',
    description: 'Our house special coffee blend, just like the one served to the gang',
    price: 4.99,
    category: 'coffee',
    image: '/images/coffee-signature.jpg',
    available: true,
    tags: ['signature', 'hot']
  },
  {
    id: '2',
    name: 'Gunther\'s Special Espresso',
    description: 'Strong and bold espresso, Gunther\'s personal favorite',
    price: 3.99,
    category: 'coffee',
    image: '/images/espresso.jpg',
    available: true,
    tags: ['strong', 'hot']
  },
  {
    id: '3',
    name: 'Rachel\'s Vanilla Latte',
    description: 'Smooth vanilla latte with a hint of sweetness',
    price: 5.49,
    category: 'coffee',
    image: '/images/vanilla-latte.jpg',
    available: true,
    tags: ['sweet', 'hot', 'vanilla']
  },
  {
    id: '4',
    name: 'Ross\'s Paleontology Pick-Me-Up',
    description: 'Dark roast coffee for those long museum days',
    price: 4.49,
    category: 'coffee',
    image: '/images/dark-roast.jpg',
    available: true,
    tags: ['dark', 'hot', 'strong']
  },
  
  // Pastries
  {
    id: '5',
    name: 'Monica\'s Perfect Croissant',
    description: 'Flaky, buttery croissant made with Monica\'s precision',
    price: 3.49,
    category: 'pastries',
    image: '/images/croissant.jpg',
    available: true,
    tags: ['buttery', 'fresh']
  },
  {
    id: '6',
    name: 'Phoebe\'s Smelly Cat Muffin',
    description: 'Blueberry muffin that\'s anything but smelly!',
    price: 2.99,
    category: 'pastries',
    image: '/images/blueberry-muffin.jpg',
    available: true,
    tags: ['blueberry', 'sweet']
  },
  
  // Sandwiches
  {
    id: '7',
    name: 'Joey\'s Meatball Sub',
    description: 'Hearty meatball sub that even Joey would share... maybe',
    price: 8.99,
    category: 'sandwiches',
    image: '/images/meatball-sub.jpg',
    available: true,
    tags: ['hearty', 'meat']
  },
  {
    id: '8',
    name: 'Chandler\'s Could-I-BE Grilled Cheese',
    description: 'Classic grilled cheese with a twist of humor',
    price: 6.49,
    category: 'sandwiches',
    image: '/images/grilled-cheese.jpg',
    available: true,
    tags: ['classic', 'cheese']
  },
  
  // Desserts
  {
    id: '9',
    name: 'The Cheesecake (That Fell Off a Truck)',
    description: 'Decadent New York style cheesecake',
    price: 6.99,
    category: 'desserts',
    image: '/images/cheesecake.jpg',
    available: true,
    tags: ['creamy', 'rich']
  },
  {
    id: '10',
    name: 'Marcel\'s Banana Bread',
    description: 'Moist banana bread that even a monkey would love',
    price: 4.49,
    category: 'desserts',
    image: '/images/banana-bread.jpg',
    available: true,
    tags: ['banana', 'moist']
  },
  
  // Other Beverages
  {
    id: '11',
    name: 'Janice\'s OH-MY-GOD Smoothie',
    description: 'Tropical fruit smoothie that\'s surprisingly refreshing',
    price: 5.99,
    category: 'beverages',
    image: '/images/tropical-smoothie.jpg',
    available: true,
    tags: ['tropical', 'cold', 'healthy']
  },
  {
    id: '12',
    name: 'Mike\'s Piano Bar Hot Chocolate',
    description: 'Rich hot chocolate perfect for a cozy evening',
    price: 4.49,
    category: 'beverages',
    image: '/images/hot-chocolate.jpg',
    available: true,
    tags: ['chocolate', 'hot', 'cozy']
  }
];
