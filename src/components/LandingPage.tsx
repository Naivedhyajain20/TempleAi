import templeDusk from "@/assets/temple-dusk.webp";
import { timings, accessInfo } from "./visitInfo";
import { useReadings } from "./twin/useReadings";
import { useEffect, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useMotionValueEvent,
} from "motion/react";
import {
  Languages,
  ChevronDown,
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
import { LANGUAGE_LABELS, SITE_COPY, STORY_COPY } from "@/lib/i18n";
import {
  SPRING_SNAPPY,
  SPRING_GENTLE,
  STAGGER_CONTAINER,
  FADE_UP_ITEM,
  SECTION_TRANSITION,
} from "@/lib/motion";
import { revealPreview } from "@/lib/revealPreview";
import { cn } from "@/lib/utils";

interface ProblemStory {
  num: string;
  id: "gates" | "queues" | "zones" | "access";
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
    image: templeHero.src,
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
    image: aiPredictionImg.src,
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
    image: aiPredictionImg.src,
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
    image: templeHero.src,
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

const LandingPage = () => {
  const reducedMotion = useReducedMotion();
  const { enterUserPortal, enterAdminPortal, activeQueueSummary, queue, user, language, setLanguage } = useSomPath();
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const { zones, pending, error } = useReadings();
  const [ticket, setTicket] = useState(214);
  const [ahead, setAhead] = useState(4);
  useEffect(() => {
    setTicket(100 + Math.floor(Math.random() * 900));
    setAhead(1 + Math.floor(Math.random() * 8));
  }, []);
  const previewZones = zones.map(zone => ({
    name: zone.place,
    pct: Math.round(100 * zone.currentCount / zone.capacity),
    count: `${zone.currentCount} / ${zone.capacity}`,
    status: zone.status,
  }));

  const copy = SITE_COPY[language];

  const [activeProblemIdx, setActiveProblemIdx] = useState(0);
  const [storyOpen, setStoryOpen] = useState(false);
  const storyCopy = STORY_COPY[language];
  const stories = "gates" in storyCopy
    ? PROBLEM_STORIES.map(story => ({ ...story, ...storyCopy[story.id] }))
    : PROBLEM_STORIES;
  const currentProblem = stories[activeProblemIdx];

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
          className="wordmark min-h-[36px] sm:min-h-[44px] inline-flex items-center font-semibold text-sm tracking-tight pointer-events-auto cursor-pointer"
        >
          <img src="/temple-mark.svg" alt="" width="36" height="48" className="h-[1.35em] w-[1.05em] shrink-0" />
          <span className="brand-name">SomPath</span>
        </motion.a>

        <div className="flex items-center gap-1 sm:gap-2 pointer-events-auto">
          <label className="relative grid size-10 shrink-0 place-items-center rounded-full liquid-glass-clear md:hidden">
            <Languages size={18} aria-hidden="true" />
            <select
              aria-label="Language selector"
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              value={language}
              onChange={(event) => {
                const choice = LANGUAGE_LABELS.find(item => item.id === Number(event.target.value));
                if (choice) setLanguage(choice.id);
              }}
            >
              {LANGUAGE_LABELS.map(item => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
          </label>
          <div
            role="group"
            aria-label="Language selector"
            className="hidden md:flex items-center rounded-full liquid-glass-clear p-0.5 text-[10px] sm:text-[11px]"
          >
            {LANGUAGE_LABELS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLanguage(item.id)}
                aria-pressed={language === item.id}
                title={item.name}
                className={cn(
                  "px-1.5 sm:px-2 min-h-[28px] sm:min-h-[32px] rounded-full font-semibold transition-colors cursor-pointer",
                  language === item.id
                    ? "bg-primary text-primary-foreground"
                    : "text-inherit opacity-80 hover:opacity-100",
                )}
              >
                {item.code}
              </button>
            ))}
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => enterAdminPortal("admin-overview")}
            className="liquid-glass-clear rounded-full min-h-[36px] sm:min-h-[44px] px-3 sm:px-4 text-xs font-medium border-border cursor-pointer"
          >
            <Shield className="w-4 h-4 mr-1.5" aria-hidden="true" />
            {["Admin", "स्टाफ", "સ્ટાફ"][language]}
          </Button>
          <Button
            type="button"
            onClick={() => user ? (user.role==="admin"? enterAdminPortal():enterUserPortal()) : setAuthDialogOpen(true)}
            className="rounded-full min-h-[36px] sm:min-h-[44px] max-w-[clamp(4.25rem,20vw,12rem)] px-3.5 sm:px-5 text-xs font-semibold cursor-pointer"
          >
            <span className="truncate">
              {user
                ? user.name.split(" ")[0]
                : ["Sign In", "लॉगिन", "લૉગિન"][language]}
            </span>
          </Button>
          <div className="liquid-glass-clear rounded-full min-h-[36px] min-w-[36px] sm:min-h-[44px] sm:min-w-[44px] flex items-center justify-center">
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main id="top">
        {/* Temple courtyard */}
        <section aria-labelledby="hero-heading" className="courtyard">
          <img
            src={templeHero.src}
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
                {copy.heroEyebrow}
              </motion.div>
              <div className="hero-title">
                <svg className="courtyard-wordmark" viewBox="0 0 1100 200" aria-hidden="true">
                  <defs>
                    <linearGradient id="sompath-fade" gradientUnits="userSpaceOnUse" x1="0" y1="10" x2="0" y2="190">
                      <stop stopColor="#cfb9a6" stopOpacity=".44" />
                      <stop offset=".36" stopColor="#f9e6d4" stopOpacity=".26" />
                      <stop offset=".72" stopColor="#fff5ea" stopOpacity=".10" />
                      <stop offset="1" stopColor="#fff5ea" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <text x="550" y="189" textAnchor="middle" textLength="1080"
                    lengthAdjust="spacingAndGlyphs" fill="url(#sompath-fade)">SOMPATH</text>
                </svg>
                <motion.h1 variants={FADE_UP_ITEM} id="hero-heading">
                  {copy.heroTitlePrefix} <br />
                  <span>{copy.heroTitleAccent}</span>{copy.heroTitleSuffix}
                </motion.h1>
              </div>
              <motion.p variants={FADE_UP_ITEM}>
                {copy.heroSubtitle}
              </motion.p>

              {(queue.data?.notice || queue.data?.paused) && (
                <div role="status" className="mx-auto mb-5 max-w-xl break-words rounded-xl border border-white/20 bg-black/60 p-3 text-sm text-white">
                  {queue.data.paused && <strong>{["Queue paused","कतार रुकी है","કતાર રોકાઈ છે"][language]} · </strong>}
                  {queue.data.notice}
                </div>
              )}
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
                    {["Join the queue", "कतार में जुड़ें", "કતારમાં જોડાઓ"][language]}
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
                    {["Explore temple map", "मंदिर का नक्शा देखें", "મંદિરનો નકશો જુઓ"][language]}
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
                  title: ["Queue Pass", "कतार पास", "કતાર પાસ"][language],
                  sub: activeQueueSummary
                    ? "#" + activeQueueSummary.number + " · " + (activeQueueSummary.stage === "called"
                      ? ["Called", "बुलाया गया", "બોલાવ્યા"][language]
                      : activeQueueSummary.waitMinutes + [" min", " मिनट", " મિનિટ"][language])
                    : ["Token & wait", "टोकन और प्रतीक्षा", "ટોકન અને રાહ"][language],
                  action: () => enterUserPortal("queue-management"),
                },
                {
                  icon: Clock3,
                  title: ["Darshan hours", "दर्शन का समय", "દર્શન સમય"][language],
                  sub: "6 am – 10 pm IST",
                  action: () => enterUserPortal("tech-stack"),
                },
                {
                  icon: MessageCircle,
                  title: ["Temple Guide", "मंदिर गाइड", "મંદિર માર્ગદર્શિકા"][language],
                  sub: ["Timings & gates FAQ", "समय और द्वार", "સમય અને દ્વાર"][language],
                  action: () => enterUserPortal("tech-stack"),
                },
                {
                  icon: MapIcon,
                  title: ["3D Campus Map", "परिसर का 3D नक्शा", "પરિસરનો 3D નકશો"][language],
                  sub: ["2D & 3D navigation", "2D और 3D दृश्य", "2D અને 3D દૃશ્ય"][language],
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
              01 / {["Why We Built SomPath", "हमने SomPath क्यों बनाया", "અમે SomPath કેમ બનાવ્યું"][language]}
            </p>
            <h2
              id="problem-heading"
              className="text-3xl sm:text-4xl font-bold tracking-tight"
            >
              {["How AI helps manage temple crowds", "AI से मंदिर की भीड़ का प्रबंधन", "AI થી મંદિરમાં ભીડનું સંચાલન"][language]}
            </h2>
          </div>

          <p className="max-w-3xl text-base sm:text-lg leading-relaxed -mt-4 mb-9">
            {storyCopy.intro}
          </p>
          <div className="divide-y divide-border border-y border-border lg:hidden">
            {stories.map((story, idx) => {
              const expanded = storyOpen && activeProblemIdx === idx;
              const id = `story-${story.id}`;
              return (
                <div key={story.id} id={id} className="scroll-mt-24">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={`${id}-preview`}
                    onClick={() => {
                      setActiveProblemIdx(idx);
                      setStoryOpen(!expanded);
                      revealPreview(id);
                    }}
                    className={cn(
                      "flex w-full items-start gap-3 py-4 px-2 text-left",
                      expanded && "text-primary",
                    )}
                  >
                    <span className="pt-0.5 font-mono text-sm font-bold">{story.num}</span>
                    <span className="flex-1 space-y-1">
                      <span className="block font-semibold">{story.title}</span>
                      <span className="block text-sm leading-relaxed text-muted-foreground">
                        {story.before}
                      </span>
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      className={cn("mt-1 size-4 shrink-0 transition-transform", expanded && "rotate-180")}
                    />
                  </button>
                  <figure
                    id={`${id}-preview`}
                    hidden={!expanded}
                    className="mb-4 overflow-hidden rounded-2xl border border-border bg-card"
                  >
                    {expanded && (
                      <>
                        <img
                          src={story.image}
                          alt={story.caption}
                          className="h-[clamp(8rem,40vw,15rem)] w-full object-cover"
                        />
                        <figcaption className="space-y-1 p-4">
                          <span className="text-xs font-semibold text-primary">{storyCopy.after}</span>
                          <p className="text-sm leading-relaxed">{story.after}</p>
                        </figcaption>
                      </>
                    )}
                  </figure>
                </div>
              );
            })}
          </div>
          <div className="hidden lg:grid lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-5 divide-y divide-border border-y border-border">
              {stories.map((story, idx) => {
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
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span className="font-semibold text-primary">
                        {currentProblem.num} · {currentProblem.title}
                      </span>
                      <span>{currentProblem.caption}</span>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4 text-sm">
                      <div>
                        <div className="text-[11px] font-semibold text-muted-foreground mb-1">
                          {storyCopy.before}
                        </div>
                        <p className="text-foreground/85 leading-relaxed">
                          {currentProblem.before}
                        </p>
                      </div>
                      <div className="sm:border-l sm:border-border sm:pl-4">
                        <div className="text-[11px] font-semibold text-primary mb-1">
                          {storyCopy.after}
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
                        Try a demo token to see how many groups are ahead of you and when it’s your turn. Sign in to keep your pass across devices.
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {(["waiting", "called", "served"] as const).map(
                          (stage) => (
                            <button
                              key={stage}
                              type="button"
                              onClick={() => {
                                setDemoQueueStage(stage);
                                revealPreview("demo-result");
                              }}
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

                    <div id="demo-result" className="scroll-mt-64 lg:col-span-7 liquid-glass-dense rounded-3xl p-6 border-2 border-dashed border-primary/40 space-y-5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="text-xs text-muted-foreground">
                            Demo Darshan Pass
                          </div>
                          <div className="text-4xl font-bold text-primary tabular-data">
                            #{ticket}
                          </div>
                        </div>
                        <span className="px-3 py-1 rounded-full text-xs font-semibold bg-muted">
                          Now Serving #{demoQueueStage === "waiting" ? ticket - ahead : demoQueueStage === "called" ? ticket : ticket + 1}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-center font-semibold">
                        <motion.div
                          layout
                          className={cn(
                            "p-2 sm:p-3 rounded-xl border",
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
                            "p-2 sm:p-3 rounded-xl border",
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
                            "p-2 sm:p-3 rounded-xl border",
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
                          onClick={() => {
                            setShowOverlayBoxes(!showOverlayBoxes);
                            revealPreview("demo-result");
                          }}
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

                    <div id="demo-result" className="scroll-mt-64 lg:col-span-7 relative rounded-2xl overflow-hidden bg-slate-950 h-[230px] sm:h-[270px] border border-border">
                      <img
                        src={aiPredictionImg.src}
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
                            className="absolute inset-x-5 sm:inset-x-10 bottom-8 top-14 grid grid-cols-5 gap-2 sm:gap-3 pointer-events-none"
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
                      <div className="absolute top-3 left-3 right-3 sm:right-auto px-3 py-1 rounded-lg bg-black/75 text-white text-[11px] sm:text-xs font-mono truncate">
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
                          onClick={() => {
                            setBotTopic("timings");
                            revealPreview("demo-result");
                          }}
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
                          onClick={() => {
                            setBotTopic("stepfree");
                            revealPreview("demo-result");
                          }}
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

                    <div id="demo-result" className="scroll-mt-64 lg:col-span-7 liquid-glass-dense rounded-2xl p-5 space-y-3 text-sm">
                      <motion.div
                        key={`q-${botTopic}`}
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={SPRING_SNAPPY}
                        className="p-3 rounded-xl bg-primary text-primary-foreground font-medium ml-auto max-w-[88%] sm:max-w-[75%]"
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
                        These counts come from staff updates in the last 15 minutes. Parking counts show occupied spaces.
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
                      {previewZones.length === 0 && <p>{pending ? "Loading counts…" : error ? "Counts unavailable" : "No recent staff counts"}</p>}
                      {previewZones.map((place, idx) => (
                        <div key={place.name} className="space-y-1">
                          <div className="flex flex-wrap justify-between gap-x-2 gap-y-0.5">
                            <span className="font-semibold">{place.name}</span>
                            <span className="text-muted-foreground">
                              {place.count} ({place.pct}%) · {place.status}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-muted overflow-hidden">
                            <motion.div
                              initial={{ scaleX: 0 }}
                              animate={{ scaleX: Math.min(1,place.pct / 100) }}
                              transition={{
                                ...SPRING_GENTLE,
                                delay: idx * 0.06,
                              }}
                              className={cn(
                                "h-full w-full origin-left rounded-full",
                                place.status === "High Alert"
                                  ? "bg-destructive"
                                  : place.status === "Busy"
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

              <label className="block text-sm font-semibold lg:hidden">
                {["Campus zone", "परिसर का क्षेत्र", "પરિસર વિસ્તાર"][language]}
                <select
                  className="mt-2 block w-full rounded-xl border bg-card px-3 py-3 text-foreground"
                  value={selectedHotspotId ?? ""}
                  onChange={(event) => {
                    setSelectedHotspotId(event.target.value);
                    revealPreview("campus-preview");
                  }}
                >
                  <option value="" disabled>Select a zone</option>
                  {TEMPLE_HOTSPOTS.map(hs => (
                    <option key={hs.id} value={hs.id}>{hs.labels[language]}</option>
                  ))}
                </select>
              </label>
              <div className="hidden space-y-2 lg:block">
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
                      <span className="flex items-center gap-2 min-w-0">
                        <MapPin
                          className="w-3.5 h-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="truncate">{hs.labels[language]}</span>
                      </span>
                      <span className="opacity-75 text-[11px] max-w-[130px] sm:max-w-[165px] text-right line-clamp-2 shrink-0 hidden min-[380px]:inline">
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
                className="hidden lg:inline-flex w-full rounded-xl min-h-[44px] cursor-pointer"
              >
                <MapIcon className="w-4 h-4 mr-2" aria-hidden="true" />
                Open Full 2D &amp; 3D Map
              </Button>
            </div>

            <div id="campus-preview" className="lg:col-span-8 min-w-0 scroll-mt-44">
              <Temple3D
                variant="interactive"
                selectedHotspotId={selectedHotspotId}
                onSelectHotspot={(hs) => setSelectedHotspotId(hs?.id ?? null)}
                className="h-[420px] sm:h-[440px] lg:h-[490px]"
              />
              <Button
                variant="outline"
                onClick={() => enterUserPortal("temple-map")}
                className="mt-4 w-full min-h-11 rounded-xl lg:hidden"
              >
                <MapIcon aria-hidden="true" />
                Open Full 2D &amp; 3D Map
              </Button>
            </div>
          </div>
        </motion.section>

        <section aria-labelledby="auth-heading" className="darshan-close">
          <h2 id="auth-heading">
            {["Ready for darshan?", "दर्शन के लिए तैयार हैं?", "દર્શન માટે તૈયાર છો?"][language]}
          </h2>
          <motion.img
            src={templeDusk.src}
            alt={["A sandstone temple in the last light of sunset", "सूर्यास्त की सुनहरी रोशनी में मंदिर", "સૂર્યાસ્તના સોનેરી પ્રકાશમાં મંદિર"][language]}
            width={2172}
            height={724}
            loading="lazy"
            decoding="async"
            initial={reducedMotion ? false : { opacity: 0.65, scale: 1.035 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: reducedMotion ? 0 : 1.1, ease: [0.22, 1, 0.36, 1] }}
          />
          <div className="closing-actions">
            <Button className="rounded-full min-h-12 px-6" onClick={() => user ? enterUserPortal("queue-management") : setAuthDialogOpen(true)}>
              {user ? copy.ctaQueue : ["Sign in to get a pass", "पास के लिए लॉगिन करें", "પાસ માટે લૉગિન કરો"][language]}
              <ArrowRight size={17} aria-hidden="true" />
            </Button>
            <Button className="rounded-full min-h-12 px-6" variant="outline" onClick={() => enterAdminPortal()}>
              <Shield size={16} aria-hidden="true" />
              {["Staff console", "स्टाफ कंसोल", "સ્ટાફ કન્સોલ"][language]}
            </Button>
          </div>
        </section>
      </main>

      <footer className="dusk-credit">
        <span>SomPath Pilgrimage Platform / {copy.heroEyebrow}</span>
        <span>Built by <strong>NAIVEDHYA JAIN</strong></span>
      </footer>

      <Dialog open={authDialogOpen} onOpenChange={setAuthDialogOpen}>
        <DialogContent className="max-w-md p-0 bg-transparent border-none shadow-none rounded-3xl">
          <DialogHeader className="sr-only">
            <DialogTitle>Sign in to SomPath</DialogTitle>
            <DialogDescription>
              Sign in with your assigned mobile number and PIN.
            </DialogDescription>
          </DialogHeader>
          <AuthForm onAuthenticated={() => setAuthDialogOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LandingPage;
