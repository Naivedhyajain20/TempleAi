import { timings, accessInfo } from "./visitInfo";
import { PLACE_CROWD_DATA } from "./twin/observations";
import { useState } from "react";
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
  useMotionValueEvent,
} from "motion/react";
import {
  Activity,
  ArrowRight,
  Ticket,
  ScanLine,
  MessageCircle,
  Map as MapIcon,
  ShieldAlert,
  Clock3,
  Users,
  Shield,
  Accessibility,
  CheckCircle2,
  MapPin,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import ThemeToggle from "./ThemeToggle";
import AuthForm from "./AuthForm";
import Temple3D, { TEMPLE_HOTSPOTS } from "./Temple3D";
import templeHero from "@/assets/temple-hero.jpg";
import aiPredictionImg from "@/assets/ai-prediction.jpg";
import { useSomPath } from "@/contexts/SomPathContext";
import {
  SPRING_SNAPPY,
  SPRING_GENTLE,
  STAGGER_CONTAINER,
  FADE_UP_ITEM,
  SECTION_TRANSITION,
} from "@/lib/motion";
import { cn } from "@/lib/utils";

interface ProblemStory {
  num: string;
  id: string;
  icon: typeof Users;
  title: string;
  before: string;
  after: string;
  image: string;
  caption: string;
}

const PROBLEM_STORIES: ProblemStory[] = [
  {
    num: "01",
    id: "gates",
    icon: Users,
    title: "Gate Bottlenecks",
    before:
      "Festival crowds pile up at a single main gate while side corridors sit nearly empty.",
    after:
      "Staff can compare headcount estimates from gate snapshots before redirecting visitors.",
    image: templeHero,
    caption: "Courtyard entry & approach flow",
  },
  {
    num: "02",
    id: "queues",
    icon: Clock3,
    title: "Uncertain Queue Waits",
    before:
      "Families stand in long outdoor lines with no idea when their darshan turn will arrive.",
    after:
      "Digital tokens show Now Serving, visitors ahead, and Waiting → Called → Served stages.",
    image: aiPredictionImg,
    caption: "Queue density & pacing visibility",
  },
  {
    num: "03",
    id: "zones",
    icon: ScanLine,
    title: "Crowd estimates from CCTV",
    before:
      "Staff reviewing several camera views can struggle to judge how many people are waiting.",
    after:
      "Staff select a zone, confirm when the image was captured and review the estimate before updating the map.",
    image: aiPredictionImg,
    caption: "Illustrative crowd analysis",
  },
  {
    num: "04",
    id: "access",
    icon: Accessibility,
    title: "Accessibility Friction",
    before:
      "Elderly visitors and wheelchair users struggle to locate ramps and resting points.",
    after:
      "Pre-visit checklists and accessibility information guide assisted visitors before arrival.",
    image: templeHero,
    caption: "Step-free promenade & help desks",
  },
];

type DemoTab = "queue" | "analyzer" | "chatbot" | "admin";

const DEMO_TABS: { id: DemoTab; label: string; icon: typeof Ticket }[] = [
  { id: "queue", label: "Queue System", icon: Ticket },
  { id: "analyzer", label: "CCTV Analyzer", icon: ScanLine },
  { id: "chatbot", label: "Visitor Chatbot", icon: MessageCircle },
  { id: "admin", label: "Admin Place Monitor", icon: Shield },
];

const PLACE_SNAPSHOT = PLACE_CROWD_DATA.slice(0, 4).map(zone => ({
  name: zone.place,
  pct: Math.round(100 * zone.currentCount / zone.capacity),
  count: `${zone.currentCount} / ${zone.capacity}`,
  status: zone.status,
}));

const LandingPage = () => {
  const { enterUserPortal, enterAdminPortal, user } = useSomPath();
  const [authDialogOpen, setAuthDialogOpen] = useState(false);

  const [activeProblemIdx, setActiveProblemIdx] = useState(0);
  const currentProblem = PROBLEM_STORIES[activeProblemIdx];

  const [demoTab, setDemoTab] = useState<DemoTab>("queue");
  const [demoQueueStage, setDemoQueueStage] = useState<
    "waiting" | "called" | "served"
  >("called");
  const [showOverlayBoxes, setShowOverlayBoxes] = useState(true);
  const [botTopic, setBotTopic] = useState<"timings" | "stepfree">("timings");
  const [selectedHotspotId, setSelectedHotspotId] = useState<string | null>(
    null,
  );

  const { scrollYProgress, scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 48));
  const scrollScaleX = useSpring(scrollYProgress, {
    stiffness: 280,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <div className="pilgrimage bg-background text-foreground">
      {/* Scroll Progress Hairline */}
      <motion.div
        style={{ scaleX: scrollScaleX }}
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[2px] bg-primary origin-left z-50"
      />

      {/* Fixed portal controls */}
      <header
        data-scrolled={scrolled}
        className="mast fixed z-40 flex items-center justify-between gap-2 pointer-events-none"
      >
        <motion.a
          href="#top"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.97 }}
          className="wordmark min-h-[44px] inline-flex items-center font-semibold text-sm tracking-tight pointer-events-auto cursor-pointer"
        >
          <span aria-hidden="true">🛕</span>
          <span className="brand-name">SomPath</span>
        </motion.a>

        <div className="flex items-center gap-2 pointer-events-auto">
          <Button
            type="button"
            variant="outline"
            onClick={() => enterAdminPortal("admin-overview")}
            className="liquid-glass-clear rounded-full min-h-[44px] px-4 text-xs font-medium border-border cursor-pointer"
          >
            <Shield className="w-4 h-4 mr-1.5" aria-hidden="true" />
            Admin
          </Button>
          <Button
            type="button"
            onClick={() => setAuthDialogOpen(true)}
            className="rounded-full min-h-[44px] px-5 text-xs font-semibold cursor-pointer"
          >
            {user && user.authMethod !== "guest"
              ? user.name.split(" ")[0]
              : "Sign In"}
          </Button>
          <div className="liquid-glass-clear rounded-full min-h-[44px] min-w-[44px] flex items-center justify-center">
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main id="top">
        {/* Temple courtyard */}
        <section aria-labelledby="hero-heading" className="courtyard">
          <img
            src={templeHero}
            alt="Shree Somnath Temple courtyard at sunset"
            loading="eager"
          />
          <div className="approach">
            <motion.div
              variants={STAGGER_CONTAINER}
              initial="hidden"
              animate="visible"
              className="invitation"
            >
              <motion.div variants={FADE_UP_ITEM} className="pilgrimage-badge">
                <Activity size={16} aria-hidden="true" />
                AI-Powered Pilgrimage Management
              </motion.div>
              <motion.h1 variants={FADE_UP_ITEM} id="hero-heading">
                <svg className="courtyard-wordmark" viewBox="0 0 1100 200" aria-hidden="true">
                  <defs>
                    <linearGradient id="sompath-fade" x2="0" y2="1">
                      <stop stopColor="white" stopOpacity=".52" />
                      <stop offset=".48" stopColor="white" stopOpacity=".18" />
                      <stop offset="1" stopColor="white" stopOpacity=".025" />
                    </linearGradient>
                  </defs>
                  <text x="550" y="189" textAnchor="middle" textLength="1060"
                    lengthAdjust="spacingAndGlyphs" fill="url(#sompath-fade)">SOMPATH</text>
                </svg>
                Transforming Temple <br />
                <span>Pilgrimages</span> with AI
              </motion.h1>
              <motion.p variants={FADE_UP_ITEM}>
                SomPath helps temple teams spot crowded areas and manage queues so devotees can plan a smoother darshan.
              </motion.p>

              <motion.div variants={FADE_UP_ITEM} className="actions">
                <motion.div
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full sm:w-auto"
                >
                  <Button
                    type="button"
                    size="lg"
                    onClick={() => enterUserPortal("queue-management")}
                    className="w-full sm:w-auto min-h-[48px] px-7 rounded-xl font-semibold cursor-pointer"
                  >
                    Join the queue
                    <ArrowRight className="w-4 h-4 ml-2" aria-hidden="true" />
                  </Button>
                </motion.div>
                <motion.div
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full sm:w-auto"
                >
                  <Button
                    type="button"
                    size="lg"
                    variant="outline"
                    onClick={() => enterUserPortal("temple-map")}
                    className="w-full sm:w-auto min-h-[48px] px-7 rounded-xl liquid-glass-clear border-primary/45 font-medium cursor-pointer"
                  >
                    Explore temple map
                  </Button>
                </motion.div>
              </motion.div>
            </motion.div>
            <motion.div
              variants={STAGGER_CONTAINER}
              initial="hidden"
              animate="visible"
              className="paths"
            >
              {[
                {
                  icon: Ticket,
                  title: "Queue Pass",
                  sub: "Demo token & wait",
                  action: () => enterUserPortal("queue-management"),
                },
                {
                  icon: Clock3,
                  title: "Darshan hours",
                  sub: "6 am – 10 pm IST",
                  action: () => enterUserPortal("tech-stack"),
                },
                {
                  icon: MessageCircle,
                  title: "Temple Guide",
                  sub: "Timings & gates FAQ",
                  action: () => enterUserPortal("tech-stack"),
                },
                {
                  icon: MapIcon,
                  title: "3D Campus Map",
                  sub: "2D & 3D navigation",
                  action: () => enterUserPortal("temple-map"),
                },
              ].map((item) => (
                <motion.button
                  key={item.title}
                  type="button"
                  variants={FADE_UP_ITEM}
                  whileHover={{ y: -4 }}
                  whileTap={{ scale: 0.98 }}
                  transition={SPRING_SNAPPY}
                  onClick={item.action}
                  className="path text-left flex items-center gap-3 cursor-pointer group"
                >
                  <span className="symbol shrink-0" aria-hidden="true">
                    <item.icon className="w-4 h-4 text-primary" />
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold text-sm group-hover:text-primary transition-colors">
                      {item.title}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {item.sub}
                    </div>
                  </div>
                </motion.button>
              ))}
            </motion.div>
          </div>
        </section>

        {/* 2. Editorial Problem -> Solution Split */}
        <motion.section
          aria-labelledby="problem-heading"
          initial={false}
          className="py-20 px-4 sm:px-6 max-w-6xl mx-auto"
        >
          <div className="section-title mb-10">
            <p className="text-xs font-semibold text-muted-foreground">
              01 / Why We Built SomPath
            </p>
            <h2
              id="problem-heading"
              className="text-3xl sm:text-4xl font-bold tracking-tight"
            >
              How AI helps manage temple crowds
            </h2>
          </div>

          <p className="max-w-3xl text-base sm:text-lg leading-relaxed -mt-4 mb-9">
            We plan to connect SomPath to the temple’s existing CCTV cameras.
            AI will estimate how many people are waiting at each gate so staff can
            spot a growing queue and decide when to open another lane.
            In the demo, staff upload a snapshot and review the count before it appears on the dashboard.
          </p>
          <div className="grid lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-5 divide-y divide-border border-y border-border">
              {PROBLEM_STORIES.map((story, idx) => {
                const active = idx === activeProblemIdx;
                return (
                  <button
                    key={story.id}
                    type="button"
                    onClick={() => setActiveProblemIdx(idx)}
                    className={cn(
                      "relative w-full text-left py-5 px-4 flex items-start gap-4 transition-colors cursor-pointer",
                      active ? "bg-muted/70" : "hover:bg-muted/35",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="problem-active-indicator"
                        transition={SPRING_SNAPPY}
                        className="absolute left-0 top-2 bottom-2 w-1 rounded-r bg-primary"
                      />
                    )}
                    <span
                      className={cn(
                        "text-xs font-mono font-bold pt-1 tabular-data",
                        active ? "text-primary" : "text-muted-foreground",
                      )}
                    >
                      {story.num}
                    </span>
                    <div className="space-y-1 flex-1">
                      <div className="font-semibold text-base flex items-center justify-between">
                        <span>{story.title}</span>
                        {active && (
                          <ArrowRight
                            className="w-4 h-4 text-primary"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {story.before}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7 lg:order-first relative rounded-3xl overflow-hidden border border-border min-h-[380px] flex flex-col justify-end">
              <AnimatePresence mode="wait">
                <motion.img
                  key={currentProblem.id}
                  src={currentProblem.image}
                  alt={currentProblem.caption}
                  initial={{ opacity: 0, scale: 1.03 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35 }}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              </AnimatePresence>
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(11,18,32,0.10) 0%, rgba(11,18,32,0.55) 55%, rgba(11,18,32,0.88) 100%)",
                }}
              />
              <div className="relative z-10 p-5 sm:p-7">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentProblem.id}
                    variants={SECTION_TRANSITION}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="liquid-glass-dense rounded-2xl p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="font-semibold text-primary">
                        {currentProblem.num} · {currentProblem.title}
                      </span>
                      <span>{currentProblem.caption}</span>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4 text-sm">
                      <div>
                        <div className="text-[11px] font-semibold text-muted-foreground mb-1">
                          Before
                        </div>
                        <p className="text-foreground/85 leading-relaxed">
                          {currentProblem.before}
                        </p>
                      </div>
                      <div className="sm:border-l sm:border-border sm:pl-4">
                        <div className="text-[11px] font-semibold text-primary mb-1">
                          With SomPath
                        </div>
                        <p className="text-foreground leading-relaxed">
                          {currentProblem.after}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </motion.section>

        {/* 3. Interactive Product Showcase */}
        <motion.section
          aria-labelledby="showcase-heading"
          initial={false}
          className="py-20 px-4 sm:px-6 max-w-6xl mx-auto space-y-8"
        >
          <div className="showcase-title flex flex-col gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-semibold text-muted-foreground">
                02 / Interactive Walkthrough
              </p>
              <h2
                id="showcase-heading"
                className="text-3xl sm:text-4xl font-bold tracking-tight"
              >
                See what devotees and staff use inside SomPath
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="SomPath product preview tabs"
              className="liquid-glass-clear rounded-2xl p-1 inline-flex items-center gap-1 overflow-x-auto max-w-full"
            >
              {DEMO_TABS.map((t) => {
                const Icon = t.icon;
                const active = demoTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setDemoTab(t.id)}
                    className={cn(
                      "relative px-3.5 min-h-[40px] rounded-xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer",
                      active
                        ? "text-primary-foreground"
                        : "text-foreground/75 hover:text-foreground",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="landing-demo-tab"
                        transition={SPRING_SNAPPY}
                        className="absolute inset-0 rounded-xl bg-primary"
                      />
                    )}
                    <Icon
                      className="w-3.5 h-3.5 relative z-10"
                      aria-hidden="true"
                    />
                    <span className="relative z-10">{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="liquid-glass-frosted rounded-3xl p-6 sm:p-8 overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.div
                key={demoTab}
                variants={SECTION_TRANSITION}
                initial="initial"
                animate="animate"
                exit="exit"
                className="grid lg:grid-cols-12 gap-8 items-center"
              >
                {demoTab === "queue" && (
                  <>
                    <div className="lg:col-span-5 space-y-4">
                      <h3 className="text-2xl font-bold">
                        Digital Darshan Queue
                      </h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        Try a demo token to see how many groups are ahead of you and when it’s your turn. Your pass stays in this browser.
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {(["waiting", "called", "served"] as const).map(
                          (stage) => (
                            <button
                              key={stage}
                              type="button"
                              onClick={() => setDemoQueueStage(stage)}
                              className={cn(
                                "px-3 py-1.5 rounded-lg text-xs font-semibold capitalize border cursor-pointer transition-colors",
                                demoQueueStage === stage
                                  ? "bg-primary text-primary-foreground border-primary"
                                  : "border-border bg-background/60",
                              )}
                            >
                              Preview: {stage}
                            </button>
                          ),
                        )}
                      </div>
                      <Button
                        type="button"
                        onClick={() => enterUserPortal("queue-management")}
                        className="rounded-xl min-h-[44px] font-semibold cursor-pointer"
                      >
                        Open Queue System
                        <ArrowRight
                          className="w-4 h-4 ml-2"
                          aria-hidden="true"
                        />
                      </Button>
                    </div>

                    <div className="lg:col-span-7 liquid-glass-dense rounded-3xl p-6 border-2 border-dashed border-primary/40 space-y-5">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="text-xs text-muted-foreground">
                            Demo Darshan Pass
                          </div>
                          <div className="text-4xl font-bold text-primary tabular-data">
                            #148
                          </div>
                        </div>
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-muted">
                          Now Serving #146
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-xs text-center font-semibold">
                        <motion.div
                          layout
                          className={cn(
                            "p-3 rounded-xl border",
                            demoQueueStage === "waiting"
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-success/15 text-success border-success/30",
                          )}
                        >
                          1. Waiting
                        </motion.div>
                        <motion.div
                          layout
                          className={cn(
                            "p-3 rounded-xl border",
                            demoQueueStage === "called"
                              ? "bg-primary text-primary-foreground border-primary"
                              : demoQueueStage === "served"
                                ? "bg-success/15 text-success border-success/30"
                                : "border-border text-muted-foreground",
                          )}
                        >
                          2. Called
                        </motion.div>
                        <motion.div
                          layout
                          className={cn(
                            "p-3 rounded-xl border",
                            demoQueueStage === "served"
                              ? "bg-success text-success-foreground border-success"
                              : "border-border text-muted-foreground",
                          )}
                        >
                          3. Served
                        </motion.div>
                      </div>
                    </div>
                  </>
                )}

                {demoTab === "analyzer" && (
                  <>
                    <div className="lg:col-span-5 space-y-4">
                      <h3 className="text-2xl font-bold">
                        Use the cameras already installed
                      </h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        In the demo, staff upload a CCTV snapshot, review the AI estimate and update a zone on the dashboard. Direct camera integration is planned.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setShowOverlayBoxes(!showOverlayBoxes)}
                          className="rounded-xl text-xs cursor-pointer"
                        >
                          {showOverlayBoxes
                            ? "Hide Sample Boxes"
                            : "Show Sample Boxes"}
                        </Button>
                        <Button
                          type="button"
                          onClick={() => enterAdminPortal("crowd-prediction")}
                          className="rounded-xl text-xs font-semibold cursor-pointer"
                        >
                          Open CCTV Analyzer
                          <ArrowRight
                            className="w-4 h-4 ml-1.5"
                            aria-hidden="true"
                          />
                        </Button>
                      </div>
                    </div>

                    <div className="lg:col-span-7 relative rounded-2xl overflow-hidden bg-slate-950 h-[270px] border border-border">
                      <img
                        src={aiPredictionImg}
                        alt="Sample crowd detection scene"
                        loading="lazy"
                        className="w-full h-full object-cover opacity-85"
                      />
                      <AnimatePresence>
                        {showOverlayBoxes && (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.25 }}
                            className="absolute inset-x-10 bottom-8 top-14 grid grid-cols-5 gap-3 pointer-events-none"
                          >
                            {[0, 1, 2, 3, 4].map((box) => (
                              <motion.div
                                key={box}
                                initial={{ scale: 0.85, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{
                                  ...SPRING_SNAPPY,
                                  delay: box * 0.05,
                                }}
                                className={cn(
                                  "border-2 border-blue-500 bg-blue-500/10 rounded",
                                  box === 1 && "mt-4",
                                  box === 3 && "mt-2",
                                  box === 4 && "mt-5",
                                )}
                              />
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                      <div className="absolute top-3 left-3 px-3 py-1 rounded-lg bg-black/75 text-white text-xs font-mono">
                        Browser Estimate · Summary / Detailed / Technical
                      </div>
                    </div>
                  </>
                )}

                {demoTab === "chatbot" && (
                  <>
                    <div className="lg:col-span-5 space-y-4">
                      <h3 className="text-2xl font-bold">
                        Temple Guide Chatbot
                      </h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        Pilgrims get instant answers on Aarti schedules,
                        parking, washrooms, and step-free access, linked
                        straight to the Campus Map and Checklist.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => setBotTopic("timings")}
                          className={cn(
                            "px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer",
                            botTopic === "timings"
                              ? "bg-primary text-primary-foreground border-primary"
                              : "border-border bg-background/60",
                          )}
                        >
                          Ask: Darshan timings
                        </button>
                        <button
                          type="button"
                          onClick={() => setBotTopic("stepfree")}
                          className={cn(
                            "px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer",
                            botTopic === "stepfree"
                              ? "bg-primary text-primary-foreground border-primary"
                              : "border-border bg-background/60",
                          )}
                        >
                          Ask: Step-free access
                        </button>
                      </div>
                      <Button
                        type="button"
                        onClick={() => enterUserPortal("tech-stack")}
                        className="rounded-xl font-semibold cursor-pointer"
                      >
                        Open Full Chatbot
                        <ArrowRight
                          className="w-4 h-4 ml-2"
                          aria-hidden="true"
                        />
                      </Button>
                    </div>

                    <div className="lg:col-span-7 liquid-glass-dense rounded-2xl p-5 space-y-3 text-sm">
                      <motion.div
                        key={`q-${botTopic}`}
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={SPRING_SNAPPY}
                        className="p-3 rounded-xl bg-primary text-primary-foreground font-medium ml-auto max-w-[75%]"
                      >
                        {botTopic === "timings"
                          ? "What are today’s darshan & Aarti timings?"
                          : "Where can I request a wheelchair?"}
                      </motion.div>
                      <motion.div
                        key={`a-${botTopic}`}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ ...SPRING_SNAPPY, delay: 0.08 }}
                        className="p-4 rounded-xl border border-border bg-background/70 space-y-1"
                      >
                        <div className="text-[11px] font-semibold text-primary">
                          From Temple Guide
                        </div>
                        <p className="text-xs sm:text-sm leading-relaxed">
                          {botTopic === "timings"
                            ? timings
                            : accessInfo}
                        </p>
                      </motion.div>
                    </div>
                  </>
                )}

                {demoTab === "admin" && (
                  <>
                    <div className="lg:col-span-5 space-y-4">
                      <h3 className="text-2xl font-bold">
                        Admin Place &amp; Time Console
                      </h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        Compare zone counts, review snapshots and assign teams in a local drill. This preview uses sample data.
                      </p>
                      <Button
                        type="button"
                        onClick={() => enterAdminPortal("admin-overview")}
                        className="rounded-xl font-semibold cursor-pointer"
                      >
                        <Shield className="w-4 h-4 mr-2" aria-hidden="true" />
                        Open Admin Console
                      </Button>
                    </div>

                    <div className="lg:col-span-7 liquid-glass-dense rounded-2xl p-5 space-y-3 text-xs tabular-data">
                      {PLACE_SNAPSHOT.map((place, idx) => (
                        <div key={place.name} className="space-y-1">
                          <div className="flex justify-between">
                            <span className="font-semibold">{place.name}</span>
                            <span className="text-muted-foreground">
                              {place.count} ({place.pct}%) · {place.status}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-muted overflow-hidden">
                            <motion.div
                              initial={{ scaleX: 0 }}
                              animate={{ scaleX: place.pct / 100 }}
                              transition={{
                                ...SPRING_GENTLE,
                                delay: idx * 0.06,
                              }}
                              className={cn(
                                "h-full w-full origin-left rounded-full",
                                place.pct > 80
                                  ? "bg-destructive"
                                  : place.pct > 70
                                    ? "bg-warning"
                                    : "bg-success",
                              )}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.section>

        {/* 4. Interactive 3D Campus Configurator Rail */}
        <motion.section
          aria-labelledby="campus-3d-heading"
          initial={false}
          className="py-16 px-4 sm:px-6 max-w-6xl mx-auto"
        >
          <div className="liquid-glass-frosted rounded-3xl p-5 sm:p-7 grid lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-4 flex flex-col justify-between space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted-foreground">
                  03 / 3D Temple Explorer
                </p>
                <h2
                  id="campus-3d-heading"
                  className="text-2xl font-bold tracking-tight"
                >
                  Inspect key campus zones
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  Select a zone below or click any marker directly on the 3D
                  temple model.
                </p>
              </div>

              <div className="space-y-2">
                {TEMPLE_HOTSPOTS.map((hs) => {
                  const selected = selectedHotspotId === hs.id;
                  return (
                    <motion.button
                      key={hs.id}
                      type="button"
                      whileTap={{ scale: 0.985 }}
                      onClick={() => setSelectedHotspotId(hs.id)}
                      className={cn(
                        "w-full text-left p-3 rounded-xl border flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer",
                        selected
                          ? "bg-primary text-primary-foreground border-primary font-semibold"
                          : "bg-background/60 border-border hover:border-primary/40",
                      )}
                    >
                      <span className="flex items-center gap-2">
                        <MapPin
                          className="w-3.5 h-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        {hs.label}
                      </span>
                      <span className="opacity-75 max-w-[130px]">
                        {hs.description}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={() => enterUserPortal("temple-map")}
                className="w-full rounded-xl min-h-[44px] cursor-pointer"
              >
                <MapIcon className="w-4 h-4 mr-2" aria-hidden="true" />
                Open Full 2D &amp; 3D Map
              </Button>
            </div>

            <div className="lg:col-span-8 min-w-0">
              <Temple3D
                variant="interactive"
                selectedHotspotId={selectedHotspotId}
                onSelectHotspot={(hs) => setSelectedHotspotId(hs?.id ?? null)}
                className="h-[400px] sm:h-[490px]"
              />
            </div>
          </div>
        </motion.section>

        {/* 5. Role Clarity + Phone OTP / Email Auth */}
        <motion.section
          aria-labelledby="auth-heading"
          initial={false}
          className="py-20 px-4 sm:px-6 max-w-6xl mx-auto"
        >
          <div className="account-access grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-semibold text-muted-foreground">
                04 / Access &amp; Accounts
              </p>
              <h2
                id="auth-heading"
                className="text-3xl font-bold tracking-tight"
              >
                Sign in with Phone OTP or Email
              </h2>
              <ul className="space-y-3 text-sm text-muted-foreground">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="w-4 h-4 text-primary shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="text-foreground">Devotee Portal:</strong>{" "}
                    Queue System, Visitor Guide, 3D/2D
                    Campus Map, Traffic &amp; Assistance.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <ShieldAlert
                    className="w-4 h-4 text-primary shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="text-foreground">Admin Console:</strong>{" "}
                    CCTV snapshot analysis, simulated zone counts, hourly alerts and safety drills.
                  </span>
                </li>
              </ul>

              <div className="flex flex-wrap gap-3 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => enterUserPortal("queue-management")}
                  className="rounded-xl min-h-[44px] cursor-pointer"
                >
                  Open Devotee Portal
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => enterAdminPortal("admin-overview")}
                  className="rounded-xl min-h-[44px] cursor-pointer"
                >
                  <Shield className="w-4 h-4 mr-1.5" aria-hidden="true" />
                  Open Admin Console
                </Button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <AuthForm />
            </div>
          </div>
        </motion.section>
      </main>

      <footer className="py-8 px-4 text-center text-xs text-muted-foreground border-t border-border">
        SomPath Pilgrimage Platform / AI-Powered Pilgrimage Management / Built
        by <span className="font-semibold text-foreground">NAIVEDHYA JAIN</span>
      </footer>

      <Dialog open={authDialogOpen} onOpenChange={setAuthDialogOpen}>
        <DialogContent className="max-w-md p-0 bg-transparent border-none shadow-none">
          <DialogHeader className="sr-only">
            <DialogTitle>Sign in to SomPath</DialogTitle>
            <DialogDescription>
              Login or sign up with Phone OTP or Email
            </DialogDescription>
          </DialogHeader>
          <AuthForm onAuthenticated={() => setAuthDialogOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LandingPage;
