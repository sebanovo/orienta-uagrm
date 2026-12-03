import { CampusHighlights } from "@/widgets/campus-highlights";
import { HeroCampus } from "@/widgets/hero-campus";
import { QuickAccess } from "@/widgets/quick-access";

export function HomePage() {
  return (
    <main className="mx-auto w-full max-w-[1440px] px-4 pb-16 sm:px-6 lg:px-8">
      <div className="tema-marca">
        <HeroCampus />
        <QuickAccess />
      </div>
      <CampusHighlights />
    </main>
  );
}
