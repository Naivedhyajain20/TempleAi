import { useState, useRef, useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Menu, X, Shield, LogOut, UserCheck, Users } from "lucide-react";
import AdminDialog from "./AdminDialog";
import ThemeToggle from "./ThemeToggle";
import AuthForm from "./AuthForm";
import { useSomPath } from "@/contexts/SomPathContext";
import { LANGUAGE_LABELS, SITE_COPY } from "@/lib/i18n";
import { SPRING_SNAPPY } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface NavbarProps {
  onSectionChange: (section: string) => void;
  activeSection: string;
}

const Navbar: React.FC<NavbarProps> = ({ onSectionChange, activeSection }) => {
  const {
    portalMode,
    setPortalMode,
    enterAdminPortal,
    enterUserPortal,
    user,
    language,
    setLanguage,
    authModalOpen,
    setAuthModalOpen,
    signOut,
  } = useSomPath();

  const [isOpen, setIsOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const activeButtonRef = useRef<HTMLButtonElement | null>(null);
  const copy = SITE_COPY[language].nav;

  const userNavLinks = [
    { id: "queue-management", label: copy.queue },
    { id: "tech-stack", label: copy.guide },
    { id: "temple-map", label: copy.map },
    { id: "traffic-management", label: copy.traffic },
    { id: "special-assistance", label: copy.assistance },
    { id: "contact", label: copy.contact },
  ];

  const adminNavLinks = [
    { id: "admin-overview", label: copy.adminOverview },
    { id: "staff-map", label: copy.staffMap },
    { id: "emergency-alerts", label: copy.safetyAlerts },
    { id: "crowd-prediction", label: copy.analyzer },
  ];

  const navLinks = portalMode === "admin" ? adminNavLinks : userNavLinks;

  useEffect(() => {
    activeButtonRef.current?.scrollIntoView({
      behavior: "smooth",
      inline: "nearest",
      block: "nearest",
    });
  }, [activeSection, portalMode]);

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed top-0 left-0 right-0 z-50 px-3 sm:px-4 pt-2.5"
    >
      <div className="max-w-[1380px] mx-auto h-14 rounded-full liquid-glass-clear px-3 sm:px-4">
        <div className="flex h-full items-center gap-3">
          {/* Brand */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => setPortalMode("landing")}
            className="flex shrink-0 items-center gap-2 px-2.5 h-9 rounded-full cursor-pointer hover:bg-background/40 transition-colors"
            aria-label="SomPath Landing Page"
          >
            <span className="text-base font-bold tracking-tight text-foreground">
              SomPath
            </span>
          </motion.button>

          {/* Desktop Navigation with Gliding Motion Pill */}
          <div className="hidden min-w-0 flex-1 items-center gap-2.5 xl:flex">
            <div className="relative min-w-0 flex-1 rounded-full bg-background/40 border border-border/60 p-1">
              <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide">
                {navLinks.map((link) => {
                  const isActive = activeSection === link.id;
                  return (
                    <button
                      key={link.id}
                      type="button"
                      ref={isActive ? activeButtonRef : null}
                      onClick={() => onSectionChange(link.id)}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "relative h-8 shrink-0 whitespace-nowrap rounded-full px-2.5 xl:px-3.5 text-xs font-medium transition-colors cursor-pointer",
                        isActive
                          ? "text-primary-foreground font-semibold"
                          : "text-foreground/75 hover:text-foreground",
                      )}
                    >
                      {isActive && (
                        <motion.span
                          layoutId={`navbar-pill-${portalMode}`}
                          transition={SPRING_SNAPPY}
                          className="absolute inset-0 rounded-full bg-primary shadow-sm"
                        />
                      )}
                      <span className="relative z-10">{link.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              role="group"
              aria-label="Language"
              className="hidden xl:flex items-center rounded-full bg-background/50 border border-border/60 p-0.5 text-[11px] shrink-0"
            >
              {LANGUAGE_LABELS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLanguage(item.id)}
                  aria-pressed={language === item.id}
                  title={item.name}
                  className={cn(
                    "px-2 py-1 rounded-full font-semibold transition-colors cursor-pointer",
                    language === item.id
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.code}
                </button>
              ))}
            </div>

            {portalMode === "admin" ? (
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setAdminOpen(true)}
                  className="h-9 rounded-full px-4 text-xs font-semibold cursor-pointer"
                >
                  <Shield className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  Quick overview
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => enterUserPortal("queue-management")}
                  className="h-9 rounded-full px-4 text-xs font-medium bg-background/50 cursor-pointer"
                >
                  <Users className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  User View
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                {!user || user.authMethod === "guest" ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setAuthModalOpen(true)}
                    className="h-9 rounded-full px-4 text-xs font-semibold cursor-pointer"
                  >
                    <UserCheck className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    Sign In
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={signOut}
                    aria-label="Sign out"
                    className="h-9 rounded-full px-3.5 text-xs font-medium bg-background/50 cursor-pointer"
                  >
                    <LogOut className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    <span className="truncate max-w-28">{user.name.split(" ")[0]}</span>
                  </Button>
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => enterAdminPortal("admin-overview")}
                  className="h-9 rounded-full px-4 text-xs font-medium bg-background/50 cursor-pointer"
                >
                  <Shield className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  Admin
                </Button>
              </div>
            )}

            <div className="shrink-0">
              <ThemeToggle />
            </div>
          </div>

          {/* Mobile Controls */}
          <div className="ml-auto flex items-center gap-1.5 xl:hidden">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              aria-expanded={isOpen}
              aria-label={isOpen ? "Close menu" : "Open menu"}
              className="p-2 rounded-full bg-background/60 border border-border hover:bg-background transition-colors cursor-pointer"
            >
              {isOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Animated Mobile Drawer */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={SPRING_SNAPPY}
              className="mt-3 rounded-2xl liquid-glass-dense p-4 shadow-2xl xl:hidden max-h-[calc(100dvh-6rem-env(safe-area-inset-bottom))] overscroll-contain overflow-y-auto origin-top"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {navLinks.map((link) => {
                  const isActive = activeSection === link.id;
                  return (
                    <button
                      key={link.id}
                      type="button"
                      onClick={() => {
                        onSectionChange(link.id);
                        setIsOpen(false);
                      }}
                      className={cn(
                        "rounded-xl px-4 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer",
                        isActive
                          ? "bg-primary text-primary-foreground font-semibold"
                          : "text-foreground/80 hover:bg-muted",
                      )}
                    >
                      {link.label}
                    </button>
                  );
                })}
              </div>

              <div className="h-px bg-border my-3" />

              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-xs font-medium text-muted-foreground">
                  Language
                </span>
                <div className="inline-flex flex-wrap items-center rounded-xl bg-muted p-1 gap-1 text-xs">
                  {LANGUAGE_LABELS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setLanguage(item.id)}
                      className={cn(
                        "px-2.5 min-h-10 rounded-lg font-semibold transition-colors",
                        language === item.id
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground",
                      )}
                    >
                      {item.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {portalMode === "admin" ? (
                  <>
                    <Button
                      type="button"
                      onClick={() => {
                        setAdminOpen(true);
                        setIsOpen(false);
                      }}
                      className="rounded-xl w-full font-semibold"
                    >
                      <Shield className="w-4 h-4 mr-2" aria-hidden="true" />
                      Command Modal
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        enterUserPortal("queue-management");
                        setIsOpen(false);
                      }}
                      className="rounded-xl w-full"
                    >
                      <Users className="w-4 h-4 mr-2" aria-hidden="true" />
                      Switch to User View
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        signOut();
                        setIsOpen(false);
                      }}
                      className="rounded-xl w-full sm:col-span-2"
                    >
                      Sign out
                    </Button>
                  </>
                ) : (
                  <>
                    {!user || user.authMethod === "guest" ? (
                      <Button
                        type="button"
                        onClick={() => {
                          setAuthModalOpen(true);
                          setIsOpen(false);
                        }}
                        className="rounded-xl w-full font-semibold"
                      >
                        <UserCheck className="w-4 h-4 mr-2" aria-hidden="true" />
                        Sign In / Sign Up
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          signOut();
                          setIsOpen(false);
                        }}
                        className="rounded-xl w-full"
                      >
                        <LogOut className="w-4 h-4 mr-2" aria-hidden="true" />
                        <span className="truncate">Sign Out ({user.name.split(" ")[0]})</span>
                      </Button>
                    )}

                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        enterAdminPortal("admin-overview");
                        setIsOpen(false);
                      }}
                      className="rounded-xl w-full"
                    >
                      <Shield className="w-4 h-4 mr-2" aria-hidden="true" />
                      Admin Portal
                    </Button>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AdminDialog open={adminOpen} onOpenChange={setAdminOpen} />

      <Dialog open={authModalOpen} onOpenChange={setAuthModalOpen}>
        <DialogContent className="max-w-md p-0 bg-transparent border-none shadow-none rounded-3xl">
          <DialogHeader className="sr-only">
            <DialogTitle>SomPath Account Sign In</DialogTitle>
            <DialogDescription>Sign in or sign up with Phone OTP or Email</DialogDescription>
          </DialogHeader>
          <AuthForm onAuthenticated={() => setAuthModalOpen(false)} />
        </DialogContent>
      </Dialog>
    </nav>
  );
};

export default Navbar;
