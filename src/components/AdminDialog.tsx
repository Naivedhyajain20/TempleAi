import { useReadings } from "./twin/useReadings";
import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  LayoutDashboard,
  Users,
  ScanLine,
  Activity,
  Shield,
  Terminal,
  AlertTriangle,
  CheckCircle2,
  Cpu,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useSomPath } from "@/contexts/SomPathContext";
import { SPRING_SNAPPY, SECTION_TRANSITION } from "@/lib/motion";

interface AdminDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type AdminTab = "overview" | "crowd" | "security" | "system";

const AdminDialog = ({ open, onOpenChange }: AdminDialogProps) => {
  const {zones,readings}=useReadings();
  const { navigateToSection } = useSomPath();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [logs, setLogs] = useState<string[]>([
    "[Initial] Operations Demo console ready (simulated feed)",
  ]);

  useEffect(() => {
    if (!open) return;
    const interval = setInterval(() => {
      const timestamp = new Date().toLocaleTimeString();
      const events = [
        "East Gate: Simulated throughput steady (42 visitors/min)",
        "Main Sanctum: Queue lane 1 pacing normal",
        "Patrol B-4: Demo checkpoint scan logged",
      ];
      setLogs((prev) =>
        [`[${timestamp}] ${events[Math.floor(Math.random() * events.length)]}`, ...prev].slice(0, 8),
      );
    }, 4500);
    return () => clearInterval(interval);
  }, [open]);

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "crowd", label: "CCTV Analyzer", icon: Users },
    { id: "security", label: "Security Hub", icon: Shield },
    { id: "system", label: "System Health", icon: Activity },
  ];

  const openFullOpsPage = (
    section: "admin-overview" | "crowd-prediction" | "emergency-alerts",
  ) => {
    onOpenChange(false);
    navigateToSection(section, { forcePortal: "admin" });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[1120px] w-[95vw] max-h-[88dvh] p-0 overflow-hidden liquid-glass-frosted border border-border rounded-3xl flex flex-col">
        <div className="flex flex-col lg:flex-row h-full max-h-[88dvh]">
          {/* Sidebar */}
          <aside className="lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-border bg-background/45 p-4 lg:p-6 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="liquid-icon-tile" aria-hidden="true">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-base leading-tight">Operations Demo</div>
                <div className="text-[11px] text-muted-foreground">Simulated Staff Console</div>
              </div>
            </div>

            <nav
              aria-label="Operations demo tabs"
              className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0"
            >
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer",
                      active
                        ? "text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="admin-dialog-tab"
                        transition={SPRING_SNAPPY}
                        className="absolute inset-0 rounded-xl bg-primary"
                      />
                    )}
                    <item.icon className="w-4 h-4 shrink-0 relative z-10" aria-hidden="true" />
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="hidden lg:block mt-auto pt-4 border-t border-border space-y-2 text-xs">
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Environment</span>
                <Badge variant="outline" className="text-[10px]">
                  Simulated Demo
                </Badge>
              </div>
              <div className="liquid-glass-dense rounded-xl p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 font-medium">
                  <Cpu className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                  Access Model
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Demo dashboard. Use CCTV Analyzer to upload a CCTV snapshot.
                </p>
              </div>
            </div>
          </aside>

          {/* Animated Tab Content */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-8 space-y-6">
            <DialogHeader className="text-left space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2 pr-8">
                <div>
                  <DialogTitle className="text-2xl font-bold tracking-tight">
                    {navItems.find((n) => n.id === activeTab)?.label}
                  </DialogTitle>
                  <DialogDescription className="text-xs text-muted-foreground">
                    Simulated staff metrics for demonstration purposes only
                  </DialogDescription>
                </div>
                <Badge variant="outline">Simulated Data</Badge>
              </div>
            </DialogHeader>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                variants={SECTION_TRANSITION}
                initial="initial"
                animate="animate"
                exit="exit"
              >
                {activeTab === "overview" && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-data">
                      {[
                        { label:"Snapshots", val:readings.length, icon:Users, note:"Reviewed" },
                        { label: "Drills", val: "Demo", icon: AlertTriangle, note: "Local only" },
                        { label: "CCTV input", val: "Image", icon: ScanLine, note: "Manual upload" },
                        { label: "Browser AI Engine", val: "Local", icon: Activity, note: "D-FINE" },
                      ].map((stat) => (
                        <div key={stat.label} className="liquid-glass-dense rounded-2xl p-4 space-y-1">
                          <stat.icon className="w-4 h-4 text-primary mb-2" aria-hidden="true" />
                          <div className="text-2xl font-bold">{stat.val}</div>
                          <div className="text-xs font-medium">{stat.label}</div>
                          <div className="text-[11px] text-muted-foreground">{stat.note}</div>
                        </div>
                      ))}
                    </div>

                    <div className="grid md:grid-cols-12 gap-4">
                      <div className="md:col-span-7 liquid-glass-dense rounded-2xl p-5 space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className="text-sm font-semibold">Zone estimates</h3>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => openFullOpsPage("admin-overview")}
                            className="rounded-xl text-xs h-8 cursor-pointer"
                          >
                            Open Full Monitor
                          </Button>
                        </div>
                        <div className="space-y-3 text-xs tabular-data">
                          {zones.slice(0,4).map(item=>({label:item.place+(item.capturedAt ? " · Snapshot":" · Sample"), val:Math.round(item.currentCount/item.capacity*100),status:item.status})).map((z) => (
                            <div key={z.label} className="space-y-1">
                              <div className="flex justify-between">
                                <span className="font-medium">{z.label}</span>
                                <span className="text-muted-foreground">
                                  {z.val}% · {z.status}
                                </span>
                              </div>
                              <div className="h-2 rounded-full bg-muted overflow-hidden">
                                <motion.div
                                  initial={{ scaleX: 0 }}
                                  animate={{ scaleX: z.val / 100 }}
                                  transition={SPRING_SNAPPY}
                                  className="h-full w-full origin-left rounded-full bg-primary"
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="md:col-span-5 liquid-glass-dense rounded-2xl p-5 flex flex-col">
                        <div className="flex items-center gap-2 mb-3">
                          <Terminal className="w-4 h-4 text-success" aria-hidden="true" />
                          <h3 className="text-sm font-semibold">Simulated Event Log</h3>
                        </div>
                        <div className="space-y-2 font-mono text-[11px] text-muted-foreground flex-1">
                          {logs.map((log, i) => (
                            <div key={i} className="border-b border-border/50 pb-1.5 last:border-none">
                              {log}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "crowd" && (
                  <div className="liquid-glass-dense rounded-2xl p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-base">CCTV Analyzer</h3>
                        <p className="text-xs text-muted-foreground mt-1">
                          Estimate headcount from a still image exported from an existing CCTV camera.
                        </p>
                      </div>
                      <Button size="sm" onClick={() => openFullOpsPage("crowd-prediction")}>
                        Open AI Crowd Analysis
                      </Button>
                    </div>
                    <div className="grid sm:grid-cols-3 gap-3 text-xs tabular-data">
                      <div className="p-4 rounded-xl border border-border">
                        <div className="text-muted-foreground">Model</div>
                        <div className="font-semibold text-sm mt-1">tinylens/head-detector-small</div>
                      </div>
                      <div className="p-4 rounded-xl border border-border">
                        <div className="text-muted-foreground">Processing</div>
                        <div className="font-semibold text-sm mt-1">100% Browser-Local</div>
                      </div>
                      <div className="p-4 rounded-xl border border-border">
                        <div className="text-muted-foreground">Output Type</div>
                        <div className="font-semibold text-sm mt-1">Estimated Headcount</div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "security" && (
                  <div className="liquid-glass-dense rounded-2xl p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-base">Security &amp; Safety Drills</h3>
                        <p className="text-xs text-muted-foreground mt-1">
                          Local incident drill inbox for testing alert acknowledgements and team dispatch.
                        </p>
                      </div>
                      <Button size="sm" onClick={() => openFullOpsPage("emergency-alerts")}>
                        Open Safety Alerts Inbox
                      </Button>
                    </div>
                    <div className="space-y-2 text-xs">
                      <div className="p-3.5 rounded-xl border border-border flex items-center justify-between">
                        <div>
                          <div className="font-semibold">Drill #D-101 · Gate 1 Approach Bottleneck</div>
                          <div className="text-muted-foreground">Assigned: Security Team A</div>
                        </div>
                        <Badge variant="outline">Drill Mode</Badge>
                      </div>
                      <div className="p-3.5 rounded-xl border border-border flex items-center justify-between">
                        <div>
                          <div className="font-semibold">Drill #D-102 · Wheelchair First-Aid Escort</div>
                          <div className="text-muted-foreground">Assigned: Medical Unit 2</div>
                        </div>
                        <Badge variant="outline">Ready</Badge>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "system" && (
                  <div className="liquid-glass-dense rounded-2xl p-6 space-y-4 text-xs">
                    <h3 className="font-semibold text-base">Integration &amp; Data Source Status</h3>
                    <div className="space-y-2.5">
                      <div className="p-3.5 rounded-xl border border-border flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-warning" aria-hidden="true" />
                          <span className="font-medium">Supabase Contact Submissions &amp; Auth</span>
                        </div>
                        <span className="text-warning font-semibold">Unverified</span>
                      </div>
                      <div className="p-3.5 rounded-xl border border-border flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-success" aria-hidden="true" />
                          <span className="font-medium">In-Browser D-FINE Crowd Estimator</span>
                        </div>
                        <span className="text-success font-semibold">Client Runtime</span>
                      </div>
                      <div className="p-3.5 rounded-xl border border-border flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-warning" aria-hidden="true" />
                          <span className="font-medium">Continuous CCTV feed</span>
                        </div>
                        <span className="text-warning font-semibold">Not connected</span>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AdminDialog;
