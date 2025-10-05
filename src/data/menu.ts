export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image: string;
  available: boolean;
  tags?: string[];
  foodType?: 'veg' | 'non-veg' | 'egg';
}

export interface MenuCategory {
  id: string;
  name: string;
  icon: string;
  emoji?: string;
}
