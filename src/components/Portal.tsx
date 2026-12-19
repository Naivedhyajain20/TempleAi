import LiveStatus from "@/components/LiveStatus";
import { LANGUAGE_LABELS, SITE_COPY } from "@/lib/i18n";
import AuthForm from "@/components/AuthForm";
import { lazy, Suspense } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  MapPin,
  ShieldAlert,
  ScanLine,
  Users,
  Ticket,
  Shield,
  ArrowRight,
  LogOut,
  UserCheck,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LandingPage from "@/components/LandingPage";
const HeroSection = lazy(() => import("@/components/sections/HeroSection"));
const ProblemsSection = lazy(
  () => import("@/components/sections/ProblemsSection"),
);
const CrowdPredictionSection = lazy(
  () => import("@/components/sections/CrowdPredictionSection"),
);
const QueueManagementSection = lazy(
  () => import("@/components/sections/QueueManagementSection"),
);
const EmergencyAlertsSection = lazy(
  () => import("@/components/sections/EmergencyAlertsSection"),
);
const TrafficManagementSection = lazy(
  () => import("@/components/sections/TrafficManagementSection"),
);
const MobileAppSection = lazy(
  () => import("@/components/sections/MobileAppSection"),
);
const SpecialAssistanceSection = lazy(
  () => import("@/components/sections/SpecialAssistanceSection"),
);
const AIAssistanceSection = lazy(
  () => import("@/components/sections/AIAssistanceSection"),
);
const TempleMapSection = lazy(
  () => import("@/components/sections/TempleMapSection"),
);
const ContactSection = lazy(
  () => import("@/components/sections/ContactSection"),
);
const AdminOperationsSection = lazy(
  () => import("@/components/sections/AdminOperationsSection"),
);
import Temple3D from "@/components/Temple3D";
import ThemeToggle from "@/components/ThemeToggle";
import templeHero from "@/assets/temple-hero.jpg";
import { useSomPath, SectionId } from "@/contexts/SomPathContext";
import { SECTION_TRANSITION, SPRING_SNAPPY } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const ADMIN_SIDEBAR_ITEMS: {
  id: SectionId;
  label: keyof typeof SITE_COPY[0]["nav"];
  sub: string[];
  icon: typeof MapPin;
}[] = [
  {
    id: "admin-overview",
    label: "adminOverview",
    sub: ["Main Gate, Washrooms & Hourly", "मुख्य द्वार, शौचालय और घंटेवार आँकड़े", "મુખ્ય દ્વાર, શૌચાલય અને કલાકવાર આંકડા"],
    icon: MapPin,
  },
  {
    id: "staff-map",
    label: "staffMap",
    sub: ["2D and 3D crowd levels", "2D और 3D में भीड़ देखें", "2D અને 3D માં ભીડ જુઓ"],
    icon: MapPin,
  },
  {
    id: "emergency-alerts",
    label: "safetyAlerts",
    sub: ["Drill Inbox & Team Dispatch", "अभ्यास संदेश और टीम की तैनाती", "અભ્યાસ સંદેશા અને ટીમની ફાળવણી"],
    icon: ShieldAlert,
  },
  {
    id: "crowd-prediction",
    label: "analyzer",
    sub: ["Estimate crowds from a snapshot", "तस्वीर से भीड़ का अनुमान", "તસવીર પરથી ભીડનો અંદાજ"],
    icon: ScanLine,
  },
];

const Index = () => {
  const {
    language, setLanguage,
    portalMode,
    setPortalMode,
    activeSection,
    navigateToSection,

    enterUserPortal,
    activeQueueSummary,
    user,
    setAuthModalOpen,
    signOut,
  } = useSomPath();

  if (portalMode === "landing") return <LandingPage />;
  if (portalMode === "admin" && user?.role !== "admin") {
    return (
      <main className="min-h-screen grid place-items-center p-4 bg-background">
        <div className="w-full max-w-md space-y-4">
          <button
            onClick={() => setPortalMode("landing")}
            className="text-primary min-h-11"
          >
            ← SomPath home
          </button>
          <AuthForm staff />
        </div>
      </main>
    );
  }

  const renderSection = () => {
    switch (activeSection) {
      case "admin-overview":
        return <AdminOperationsSection />;
      case "home":
        return <HeroSection />;
      case "problems":
        return <ProblemsSection />;
      case "crowd-prediction":
        return <CrowdPredictionSection />;
      case "queue-management":
        return <QueueManagementSection />;
      case "emergency-alerts":
        return <EmergencyAlertsSection />;
      case "traffic-management":
        return <TrafficManagementSection />;
      case "mobile-app":
        return <MobileAppSection />;
      case "special-assistance":
        return <SpecialAssistanceSection />;
      case "staff-map":
      case "temple-map":
        return <TempleMapSection />;
      case "tech-stack":
        return <AIAssistanceSection />;
      case "contact":
        return <ContactSection />;
      default:
        return portalMode === "admin" ? (
          <AdminOperationsSection />
        ) : (
          <QueueManagementSection />
        );
    }
  };

  // Dedicated macOS-Style Operations Console Shell for Admin Portal
  if (portalMode === "admin") {
    return (
      <div className="operations relative min-h-dvh w-full overflow-x-clip bg-background text-foreground flex flex-col">
        {/* Soft Architectural Ambient Backdrop */}
        <div className="fixed inset-0 z-0 pointer-events-none">
          <div className="absolute inset-0 opacity-20 dark:opacity-25">
            <Temple3D variant="backdrop" />
          </div>
          <div className="absolute inset-0 sompath-ambient-tint" />
        </div>

        <div className="relative z-10 flex-1 flex flex-col xl:flex-row max-w-[1600px] w-full mx-auto p-3 sm:p-5 gap-4">
          {/* Desktop Persistent Glass Sidebar */}
          <aside className="hidden xl:flex xl:w-72 shrink-0 flex-col justify-between liquid-glass-frosted rounded-3xl p-5 h-[calc(100dvh-2.5rem)] sticky top-5 overflow-y-auto">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setPortalMode("landing")}
                  className="text-left group cursor-pointer"
                >
                  <div className="text-lg font-bold tracking-tight group-hover:text-primary transition-colors">
                    SomPath
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {["Operations Console", "संचालन कक्ष", "સંચાલન કક્ષ"][language]}
                  </div>
                </button>
                <ThemeToggle />
              </div>
              <select aria-label="Language" value={language}
                className="w-full min-h-11 rounded-xl border border-border bg-background px-3 text-sm"
                onChange={event => {
                  const choice = LANGUAGE_LABELS.find(item => item.id === Number(event.target.value));
                  if (choice) setLanguage(choice.id);
                }}>
                {LANGUAGE_LABELS.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>

              <nav aria-label="Admin Operations" className="space-y-1.5">
                {ADMIN_SIDEBAR_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        navigateToSection(item.id, { forcePortal: "admin" })
                      }
                      className={cn(
                        "relative w-full text-left p-3 rounded-2xl flex items-start gap-3 transition-colors cursor-pointer",
                        active
                          ? "text-primary-foreground"
                          : "text-foreground/80 hover:bg-background/40",
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="admin-sidebar-pill"
                          transition={SPRING_SNAPPY}
                          className="absolute inset-0 rounded-2xl bg-primary shadow-sm"
                        />
                      )}
                      <Icon
                        className="w-4 h-4 mt-0.5 shrink-0 relative z-10"
                        aria-hidden="true"
                      />
                      <div className="relative z-10 min-w-0">
                        <div className="text-xs font-semibold">
                          {SITE_COPY[language].nav[item.label]}
                        </div>
                        <div
                          className={cn(
                            "text-xs leading-relaxed mt-0.5",
                            active
                              ? "text-primary-foreground/80"
                              : "text-muted-foreground",
                          )}
                        >
                          {item.sub[language]}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="space-y-3 pt-4 border-t border-border">
              <div className="liquid-glass-dense rounded-2xl p-3.5 text-xs space-y-1">
                <div className="font-semibold flex items-center gap-1.5">
                  <Shield
                    className="w-3.5 h-3.5 text-primary"
                    aria-hidden="true"
                  />
                  Staff console
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Shared queue, parking and crowd updates.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => enterUserPortal("queue-management")}
                className="w-full rounded-xl text-xs font-semibold justify-between cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <Users
                    className="w-3.5 h-3.5 text-primary"
                    aria-hidden="true"
                  />
                  Switch to Devotee View
                </span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Button>
            </div>
            <Button variant="ghost" onClick={signOut}>
              Sign out
            </Button>
          </aside>

          {/* Mobile Admin Top Bar */}
          <div className="xl:hidden">
            <Navbar
              onSectionChange={(id) =>
                navigateToSection(id, { forcePortal: "admin" })
              }
              activeSection={activeSection}
            />
            <div className="h-16" />
          </div>

          {/* Main Admin Workspace Stage */}
          <main className="flex-1 min-w-0 px-1 sm:px-4 xl:px-5 py-4 flex flex-col justify-between">
            <LiveStatus />
            <div className="flex-1">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`admin-${activeSection}`}
                  variants={SECTION_TRANSITION}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                >
                  <Suspense
                    fallback={
                      <p role="status" className="p-8">
                        Loading section…
                      </p>
                    }
                  >
                    {renderSection()}
                  </Suspense>
                </motion.div>
              </AnimatePresence>
            </div>
            <Footer />
          </main>
        </div>
      </div>
    );
  }

  // Devotee User Portal Shell — Rich Atmospheric Refraction + Live Queue Activity Pill
  return (
    <div className="devotee relative min-h-dvh w-full overflow-x-clip bg-background text-foreground selection:bg-primary selection:text-primary-foreground">
      <Navbar
        onSectionChange={(id) => navigateToSection(id)}
        activeSection={activeSection}
      />

      {/* Luminous Layered Temple + 3D Refraction Backdrop */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <img
          src={templeHero.src}
          alt=""
          aria-hidden="true"
          className="w-full h-full object-cover opacity-[0.14] dark:opacity-[0.18] scale-105 blur-[2px]"
        />
        <div className="absolute inset-0 opacity-45 dark:opacity-50">
          <Temple3D variant="backdrop" />
        </div>
        <div className="absolute inset-0 sompath-ambient-tint" />
      </div>

      {/* Floating Apple Live Activity Queue Pill (when a demo token is active) */}
      <AnimatePresence>
        {activeQueueSummary &&
          activeSection !== "queue-management" &&
          activeSection !== "temple-map" && (
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 20, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.94 }}
              transition={SPRING_SNAPPY}
              onClick={() => navigateToSection("queue-management")}
              className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-3 sm:right-5 max-w-[calc(100%-1.5rem)] z-40 liquid-glass-clear rounded-full px-4 py-2.5 flex items-center gap-3 shadow-2xl cursor-pointer hover:border-primary/60"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse" />
              <div className="text-left text-xs tabular-data">
                <div className="font-bold">
                  Token #{activeQueueSummary.number} ·{" "}
                  <span className="capitalize text-primary">
                    {activeQueueSummary.stage}
                  </span>
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {activeQueueSummary.stage === "called"
                    ? "Your turn · Open pass"
                    : `Est. ~${activeQueueSummary.waitMinutes}m · Tap to view`}
                </div>
              </div>
              <Ticket className="w-4 h-4 text-primary" aria-hidden="true" />
            </motion.button>
          )}
      </AnimatePresence>

      {/* Mobile Bottom Account / Quick Sign-in Pill if needed */}
      <div className="hidden" aria-hidden="true">
        {user ? <LogOut /> : <UserCheck />}
        <button onClick={() => setAuthModalOpen(true)} />
      </div>

      <main className="relative z-10 min-h-dvh w-full pt-20 flex flex-col">
        <LiveStatus />
        <div className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={`user-${activeSection}`}
              variants={SECTION_TRANSITION}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <Suspense
                fallback={
                  <p role="status" className="p-8">
                    Loading section…
                  </p>
                }
              >
                {renderSection()}
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </div>
        <Footer />
      </main>
    </div>
  );
};

export default Index;
