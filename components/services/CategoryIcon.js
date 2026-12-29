import { AirVent, BrickWall, BrushCleaning, Bug, Car, Cctv, Flower2, Hammer, PaintRoller, PlugZap, Scissors, Shirt, ShowerHead, SolarPanel, Sparkles, Sprout, Truck, WashingMachine } from 'lucide-react';

// catalog.json names an icon per category; only these are bundled.
const ICONS = { AirVent, BrickWall, BrushCleaning, Bug, Car, Cctv, Flower2, Hammer, PaintRoller, PlugZap, Scissors, Shirt, ShowerHead, SolarPanel, Sparkles, Sprout, Truck, WashingMachine };

export default function CategoryIcon({ name, size = 28, strokeWidth = 1.6, className }) {
  const Icon = ICONS[name] || Sparkles;
  return <Icon size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
}
