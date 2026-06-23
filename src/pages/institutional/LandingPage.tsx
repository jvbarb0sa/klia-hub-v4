import { HeroSection } from "@/components/institutional/HeroSection";
import { SolutionsSection } from "@/components/institutional/SolutionsSection";
import { MetricsSection } from "@/components/institutional/MetricsSection";
import { useEffect } from "react";
import { useTheme } from "next-themes";

const LandingPage = () => {
  const { setTheme, theme } = useTheme();

  // Force dark mode on the landing page if desired, or let the user choose.
  // The prompt mentioned "modo batman", so we default the landing page to dark mode initially if they haven't set it.
  useEffect(() => {
    if (!localStorage.getItem('kl-theme')) {
      setTheme('dark');
    }
  }, [setTheme]);

  return (
    <div className="w-full bg-background text-foreground flex flex-col">
      <HeroSection />
      <SolutionsSection />
      <MetricsSection />
    </div>
  );
};

export default LandingPage;
