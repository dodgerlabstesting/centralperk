import { Coffee, Milk, UtensilsCrossed, Sandwich, Cookie } from 'lucide-react';

const iconMap = {
  Coffee,
  Milk,
  UtensilsCrossed,
  Sandwich,
  Cookie,
};

interface CategoryIconProps {
  icon: string;
  className?: string;
}

export default function CategoryIcon({ icon, className }: CategoryIconProps) {
  const IconComponent = iconMap[icon as keyof typeof iconMap];
  if (!IconComponent) return null;
  
  return <IconComponent className={className} />;
}
