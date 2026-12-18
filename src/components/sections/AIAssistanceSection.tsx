import { timings, accessInfo, trustFAQ } from "../visitInfo";
import Temple3D from "../Temple3D";
import { matchPlaces } from "../twin/places";
import { useState, useRef, useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  MessageCircle,
  Send,
  Clock3,
  MapPin,
  Accessibility,
  Mic,
  MicOff,
  ArrowRight,
  CarFront,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SPRING_SNAPPY } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useSomPath, SectionId } from "@/contexts/SomPathContext";

interface GuideMessage {
  facilityId?:string;
  type: "ai" | "user";
  content: string;
  suggestions?: string[];
  linkSection?: SectionId;
  linkLabel?: string;
}

interface KnowledgeEntry {
  keywords: string[];
  content: string;
  suggestions: string[];
  linkSection?: SectionId;
  linkLabel?: string;
}

const TEMPLE_KNOWLEDGE: KnowledgeEntry[] = [
  {
    keywords: ["aarti", "prayer", "pooja", "puja", "shringar", "timing", "timings", "darshan", "hours"],
    content: timings,
    suggestions: ["Queue wait time", "Parking", "Step-free access"],
    linkSection: "queue-management",
    linkLabel: "Check Queue System",
  },
  {
    keywords: ["step-free", "wheelchair", "ramp", "senior", "elderly", "accessible", "disability", "assist"],
    content: accessInfo,
    suggestions: ["Darshan timings", "Facilities"],
    linkSection: "special-assistance",
    linkLabel: "Open Assistance Checklist",
  },
  {
    keywords: ["washroom", "toilet", "restroom", "water", "prasad", "facilities", "facility", "locker"],
    content: "Explore water, washrooms and prasad in the illustrative map. Confirm their locations with staff.",
    suggestions: ["Parking", "Step-free access"],
    linkSection: "temple-map",
    linkLabel: "Locate on Temple Map",
  },
  {
    keywords: ["parking", "park", "car", "bike", "vehicle", "shuttle", "bus", "gate", "traffic"],
    content: "The parking screen uses sample zones. Check posted signs for current access and availability.",
    suggestions: ["Facilities", "Darshan timings"],
    linkSection: "traffic-management",
    linkLabel: "Open Traffic & Parking",
  },
  {
    keywords: ["history", "somnath", "jyotirlinga", "chalukya", "patel", "story"],
    content:
      "Shree Somnath is the first of the 12 Jyotirlingas, built in the Chalukya (Kailash Mahameru Prasad) architectural style on the Arabian Sea coast.",
    suggestions: ["Darshan timings", "Facilities"],
    linkSection: "temple-map",
    linkLabel: "Explore 3D Temple",
  },
  {
    keywords: ["doctor", "medical", "hospital", "ambulance", "emergency", "help"],
    content: "Ask on-site staff for immediate assistance. The map does not show verified emergency locations.",
    suggestions: ["Step-free access", "Facilities"],
    linkSection: "special-assistance",
    linkLabel: "Open Help Directory",
  },
];

const STARTER_QUESTIONS = [
  { label: "Darshan timings", icon: Clock3 },
  { label: "Parking", icon: CarFront },
  { label: "Facilities", icon: MapPin },
  { label: "Step-free access", icon: Accessibility },
];

const AIAssistanceSection = () => {
  const { navigateToSection } = useSomPath();
  const [guidePlace,setGuidePlace]=useState<string|null>(null);
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState<GuideMessage[]>([
    {
      type: "ai",
      content:
        "Namaste! I am the SomPath Visitor Guide. Ask about daily darshan timings, parking zones, campus facilities, or step-free access.",
      suggestions: ["Darshan timings", "Parking", "Facilities", "Step-free access"],
    },
  ]);
  const [isSpeechSupported, setIsSpeechSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const SpeechRec =
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRec) {
      setIsSpeechSupported(true);
    }
    return () => {
      recognitionRef.current?.stop?.();
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages]);

  const getGuideResponse = (userQuery: string): GuideMessage => {
    const lower = userQuery.toLowerCase();
    if (/medical|urgent|emergency|ambulance|first[ -]?aid/.test(lower)) return { type: "ai", content: TEMPLE_KNOWLEDGE[5].content };
    const place = matchPlaces(lower)[0]
    if(place && !/darshan|aarti|timing|schedule|hours|queue wait|wheelchair|step-free|accessible/.test(lower)) return {
      type:"ai", content:place.label+"\n"+place.description+"\nThe 3D map is illustrative. Confirm directions with staff.",
      facilityId:place.id,linkSection:"temple-map",linkLabel:"Show in 3D",suggestions:["Darshan timings","Facilities"]
    }
    if (/queue wait/.test(lower)) return { type:"ai", content:"Open your queue pass to see the current demo wait.", linkSection:"queue-management", linkLabel:"View queue" };
    let best: KnowledgeEntry | null = null;
    let maxMatches = 0;

    for (const entry of TEMPLE_KNOWLEDGE) {
      let score = 0;
      for (const kw of entry.keywords) {
        if (lower.includes(kw)) score += 1;
      }
      if (score > maxMatches) {
        maxMatches = score;
        best = entry;
      }
    }

    if (best && maxMatches > 0) {
      return {
        type: "ai",
        content: best.content,
        suggestions: best.suggestions,
        linkSection: best.linkSection,
        linkLabel: best.linkLabel,
      };
    }

    return {
      type: "ai",
      content:
        "I could not find an exact match in the Temple Guide FAQ. Try asking about darshan timings, parking, washrooms & water facilities, or step-free access — or open the Campus Map directly.",
      suggestions: ["Darshan timings", "Parking", "Facilities", "Step-free access"],
      linkSection: "temple-map",
      linkLabel: "Open Temple Map",
    };
  };

  const submitQuestion = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setMessages((prev) => [...prev, { type: "user", content: trimmed }]);
    setQuery("");

    setTimeout(() => {
      const reply = getGuideResponse(trimmed);
      setGuidePlace(reply.facilityId??null);
      setMessages((prev) => [...prev, reply]);
    }, 220);
  };

  const toggleVoiceInput = () => {
    const SpeechRec =
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) return;

    if (isListening) {
      recognitionRef.current?.stop?.();
      setIsListening(false);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = "en-IN";
    rec.interimResults = false;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rec.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) submitQuestion(transcript);
      setIsListening(false);
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  return (
    <section id="ai-assistance" className="py-10 sm:py-14">
      <div className="container mx-auto px-4 sm:px-6 space-y-8">
        <div className="max-w-3xl space-y-2">
          <div className="flex items-center gap-3">
            <span className="liquid-icon-tile" aria-hidden="true">
              <MessageCircle className="w-5 h-5" />
            </span>
            <Badge variant="outline" className="text-xs font-semibold">
              Temple Guide FAQ
            </Badge>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Visitor Concierge
          </h2>
            <p className="text-sm">{timings} <a className="underline" href={trustFAQ} target="_blank" rel="noreferrer">Shree Somnath Trust FAQ</a></p>
          <p className="text-sm sm:text-base text-muted-foreground">
            Tap a common question or type your own. Responses come from the curated SomPath Temple Guide.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Apple Messages Style Conversation Sheet */}
          <div className="lg:col-span-8 liquid-glass-frosted rounded-3xl overflow-hidden flex flex-col min-h-[500px] max-h-[640px]">
            <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-border/70 liquid-glass-clear flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-primary/15 border border-primary/30 flex items-center justify-center text-primary font-bold">
                  ॐ
                </span>
                <div>
                  <div className="font-semibold text-sm">SomPath Temple Guide</div>
                  <div className="text-[11px] text-muted-foreground">FAQ-backed visitor concierge</div>
                </div>
              </div>
              <Badge variant="outline" className="text-[11px]">
                Instant Guide
              </Badge>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3.5">
              <AnimatePresence initial={false}>
                {messages.map((msg, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={SPRING_SNAPPY}
                    className={cn(
                      "flex flex-col",
                      msg.type === "user" ? "items-end" : "items-start",
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm",
                        msg.type === "user"
                          ? "bg-primary text-primary-foreground rounded-br-sm font-medium"
                          : "liquid-glass-dense rounded-bl-sm",
                      )}
                    >
                      {msg.type === "ai" && (
                        <div className="text-[10px] font-semibold text-primary mb-1">
                          Temple Guide
                        </div>
                      )}
                      <div className="whitespace-pre-line">{msg.content}</div>

                      {msg.type === "ai" && msg.linkSection && msg.linkLabel && (
                        <div className="mt-2.5 pt-2 border-t border-border/70">
                          <button
                            type="button"
                            onClick={() => navigateToSection(msg.linkSection!,{facilityId:msg.facilityId})}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline cursor-pointer"
                          >
                            {msg.linkLabel}
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
              <div ref={chatEndRef} />
            </div>

            {/* Floating Quick Chips Above Composer */}
            <div className="px-4 pt-2 pb-1 flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
              {STARTER_QUESTIONS.map((q) => (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => submitQuestion(q.label)}
                  className="liquid-glass-clear px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap hover:border-primary/50 transition-colors cursor-pointer"
                >
                  {q.label}
                </button>
              ))}
            </div>

            {/* Compact Glass Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitQuestion(query);
              }}
              className="p-3 sm:p-4 border-t border-border/70 liquid-glass-clear"
            >
              <div className="flex items-center gap-2 rounded-2xl bg-background/85 border border-border px-3 py-1.5">
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Ask about darshan timings, parking, facilities, or step-free access..."
                  aria-label="Ask the Temple Guide"
                  className="min-w-0 flex-1 bg-transparent text-sm py-2 outline-none placeholder:text-muted-foreground"
                />
                {isSpeechSupported && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={toggleVoiceInput}
                    aria-label={isListening ? "Stop voice input" : "Start voice input"}
                    className="rounded-xl shrink-0"
                  >
                    {isListening ? (
                      <MicOff className="w-4 h-4 text-destructive" aria-hidden="true" />
                    ) : (
                      <Mic className="w-4 h-4" aria-hidden="true" />
                    )}
                  </Button>
                )}
                <Button type="submit" size="icon" aria-label="Send question" className="rounded-xl shrink-0">
                  <Send className="w-4 h-4" aria-hidden="true" />
                </Button>
              </div>
            </form>
          </div>

          {/* Starter Questions & Quick Section Links */}
          <div className="lg:col-span-4 space-y-4 min-w-0">
            {guidePlace && <Temple3D selectedHotspotId={guidePlace} onSelectHotspot={p=>setGuidePlace(p?.id??null)} className="h-[280px] sm:h-[360px] lg:h-[430px]" />}
            <div className="liquid-glass-dense rounded-3xl p-5 space-y-3">
              <h3 className="text-sm font-bold">Popular Visitor Questions</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                {STARTER_QUESTIONS.map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    onClick={() => submitQuestion(q.label)}
                    className="w-full text-left p-3 rounded-xl border border-border bg-background/60 hover:border-primary/50 hover:bg-primary/5 transition-colors flex items-center gap-3 text-sm font-medium"
                  >
                    <q.icon className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                    <span>{q.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="liquid-glass-dense rounded-3xl p-5 space-y-3 text-xs">
              <h3 className="text-sm font-bold">Need Live Tools?</h3>
              <p className="text-muted-foreground leading-relaxed">
                Jump directly to the interactive sections for queue passes, maps, and accessibility checklists.
              </p>
              <div className="flex flex-col gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => navigateToSection("queue-management")}
                  className="justify-between rounded-xl"
                >
                  <span>Queue System</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => navigateToSection("temple-map")}
                  className="justify-between rounded-xl"
                >
                  <span>Temple Map & 3D</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AIAssistanceSection;
