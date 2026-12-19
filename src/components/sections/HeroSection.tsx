import { Button } from "@/components/ui/button";
import { ArrowRight, Activity } from "lucide-react";
import templeHero from "@/assets/temple-hero.jpg";
import { useSomPath } from "@/contexts/SomPathContext";

const HeroSection = () => {
  const { navigateToSection } = useSomPath();

  return (
    <section
      id="home"
      className="relative min-h-[42rem] flex items-center justify-center overflow-hidden"
    >
      {/* Crisp Temple Photo Backdrop */}
      <div className="absolute inset-0 z-0">
        <img
          src={templeHero.src}
          alt="Shree Somnath Temple courtyard at sunset"
          className="w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, hsl(var(--background) / 0.28) 0%, hsl(var(--background) / 0.42) 55%, hsl(var(--background)) 100%)",
          }}
        />
      </div>

      {/* Large Watermark */}
      <div className="absolute inset-x-0 top-0 pointer-events-none select-none flex items-start justify-center z-0 pt-9 overflow-visible">
        <h1 className="text-[16vw] font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white/70 via-white/15 to-transparent leading-none animate-fade-in text-center w-full origin-top scale-y-110">
          SOMPATH
        </h1>
      </div>

      {/* Content */}
      <div className="relative z-10 container mx-auto px-4 py-16 pt-20 sm:py-20 sm:pt-28">
        <div className="max-w-4xl mx-auto text-center space-y-6 sm:space-y-8 animate-fade-in relative z-10">
          <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 py-1 sm:px-4 sm:py-2 rounded-full bg-primary/10 border border-primary/20">
            <Activity className="w-3 h-3 sm:w-4 sm:h-4 text-primary" aria-hidden="true" />
            <span className="text-[11px] sm:text-sm font-medium text-primary">
              AI-Powered Pilgrimage Management
            </span>
          </div>

          <h2 className="text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight">
            Transforming Temple{" "}
            <span className="bg-gradient-warm bg-clip-text text-transparent">
              Pilgrimages
            </span>{" "}
            with AI
          </h2>

          <p className="text-lg sm:text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto">
            Plan darshan, check your queue and explore the temple map.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2 sm:pt-4">
            <Button
              type="button"
              size="lg"
              onClick={() => navigateToSection("queue-management")}
              className="w-full sm:w-auto bg-gradient-warm text-white hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
            >
              Join the queue
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              onClick={() => navigateToSection("contact")}
              className="w-full sm:w-auto border-primary text-primary hover:bg-primary/10"
            >
              Contact Us
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-8 pt-8 sm:pt-12">
            <div className="p-6 rounded-2xl bg-card/55 backdrop-blur-md border border-border animate-scale-in">
              <div className="text-4xl font-bold text-primary">6 am</div>
              <div className="text-muted-foreground mt-2">Darshan opens</div>
            </div>
            <div className="p-6 rounded-2xl bg-card/55 backdrop-blur-md border border-border animate-scale-in [animation-delay:200ms]">
              <div className="text-4xl font-bold text-foreground">10 pm</div>
              <div className="text-muted-foreground mt-2">Darshan closes</div>
            </div>
            <div className="p-6 rounded-2xl bg-card/55 backdrop-blur-md border border-border animate-scale-in [animation-delay:400ms]">
              <div className="text-4xl font-bold text-success">3D</div>
              <div className="text-muted-foreground mt-2">Temple map</div>
            </div>
          </div>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent pointer-events-none" />
    </section>
  );
};

export default HeroSection;
