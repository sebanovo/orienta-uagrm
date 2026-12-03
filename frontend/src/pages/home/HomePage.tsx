import { FeaturedMap } from "@/widgets/featured-map";
import { HeroCampus } from "@/widgets/hero-campus";
import { QuickAccess } from "@/widgets/quick-access";

export function HomePage() {
  return (
    <>
      <HeroCampus />
      <QuickAccess />
      <FeaturedMap />
    </>
  );
}
