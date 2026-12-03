import {
  Award,
  BookOpen,
  Briefcase,
  Building2,
  Car,
  Check,
  FlaskConical,
  GraduationCap,
  HeartPulse,
  IdCard,
  Landmark,
  Layers,
  MapPin,
  Route,
  ScanLine,
  Server,
  Shield,
  Sparkles,
  Store,
  Trophy,
  Users,
  Utensils,
  type LucideIcon,
  type LucideProps,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  graduation: GraduationCap,
  book: BookOpen,
  flask: FlaskConical,
  utensils: Utensils,
  parking: Car,
  users: Users,
  building: Building2,
  health: HeartPulse,
  landmark: Landmark,
  route: Route,
  scan: ScanLine,
  sparkles: Sparkles,
  store: Store,
  trophy: Trophy,
  award: Award,
  id: IdCard,
  shield: Shield,
  server: Server,
  briefcase: Briefcase,
  check: Check,
  layers: Layers,
  "map-pin": MapPin,
};

export function DynamicIcon({
  name,
  ...props
}: { name: string } & LucideProps) {
  const Component = ICONS[name] ?? MapPin;
  return <Component {...props} />;
}
