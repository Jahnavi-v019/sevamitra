import {
  Car,
  Droplets,
  Flower2,
  Footprints,
  Hammer,
  Key,
  Palette,
  Printer,
  Scissors,
  Shirt,
  ShoppingBag,
  ShoppingBasket,
  Smartphone,
  Sparkles,
  Sprout,
  Tv,
  Utensils,
  Wrench,
  Zap,
} from "lucide-react";

export function CategoryIcon({
  iconName,
  className = "h-5 w-5",
}: {
  iconName?: string;
  className?: string;
}) {
  switch (iconName) {
    case "shopping-basket":
      return <ShoppingBasket className={className} aria-hidden="true" />;
    case "utensils":
      return <Utensils className={className} aria-hidden="true" />;
    case "flower-2":
      return <Flower2 className={className} aria-hidden="true" />;
    case "shopping-bag":
      return <ShoppingBag className={className} aria-hidden="true" />;
    case "tv":
      return <Tv className={className} aria-hidden="true" />;
    case "droplets":
      return <Droplets className={className} aria-hidden="true" />;
    case "zap":
      return <Zap className={className} aria-hidden="true" />;
    case "footprints":
      return <Footprints className={className} aria-hidden="true" />;
    case "scissors":
      return <Scissors className={className} aria-hidden="true" />;
    case "hammer":
      return <Hammer className={className} aria-hidden="true" />;
    case "sparkles":
      return <Sparkles className={className} aria-hidden="true" />;
    case "palette":
      return <Palette className={className} aria-hidden="true" />;
    case "car":
      return <Car className={className} aria-hidden="true" />;
    case "key":
      return <Key className={className} aria-hidden="true" />;
    case "shirt":
      return <Shirt className={className} aria-hidden="true" />;
    case "smartphone":
      return <Smartphone className={className} aria-hidden="true" />;
    case "printer":
      return <Printer className={className} aria-hidden="true" />;
    case "sprout":
      return <Sprout className={className} aria-hidden="true" />;
    default:
      return <Wrench className={className} aria-hidden="true" />;
  }
}
