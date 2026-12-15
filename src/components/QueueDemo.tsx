import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Ticket,
  Clock3,
  Users,
  CheckCircle2,
  RotateCcw,
  FastForward,
} from "lucide-react";
import { toast } from "sonner";
import { useSomPath } from "@/contexts/SomPathContext";
import { SPRING_SNAPPY, SPRING_GENTLE } from "@/lib/motion";
import { cn } from "@/lib/utils";

import type { DemoToken } from "@/contexts/useVisitQueue";

const QueueDemo = () => {
  const { queue } = useSomPath();
  const { currentServing, myToken, setMyToken, tokenStage, advanceDemoQueue } =
    queue;
  const [partyLabel, setPartyLabel] = useState("");
  const [partySize, setPartySize] = useState(2);
  const [lane, setLane] = useState<"General" | "Senior Priority">("General");
  const visitorsAhead = myToken
    ? queue.ahead
    : lane === "Senior Priority"
      ? 3
      : 6;
  const estimatedWaitMins = myToken ? queue.waitMinutes : visitorsAhead * 2;

  const issueDemoToken = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = partyLabel.trim() || "Pilgrim Party";
    const offset = lane === "Senior Priority" ? 3 : 6;
    const tokenNumber = currentServing + offset;

    const nextToken: DemoToken = {
      started: Date.now(),
      id: `DEMO-${tokenNumber}`,
      number: tokenNumber,
      label: cleaned,
      partySize,
      lane,
      issuedAtServing: currentServing,
      targetServing: tokenNumber,
    };

    setMyToken(nextToken);
    toast.success(`Demo Token #${nextToken.number} issued`, {
      description: `Simulated pass for ${nextToken.label} (${nextToken.lane}).`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Compact Coherent Status Strip */}
      <div className="liquid-glass-frosted rounded-3xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-data">
        <div className="flex items-center gap-3.5 sm:border-r sm:border-border/60 sm:pr-4">
          <div className="liquid-icon-tile" aria-hidden="true">
            <Ticket className="w-5 h-5 text-primary" />
          </div>
          <div>
            <div className="text-xs text-muted-foreground font-medium">
              Now serving
            </div>
            <div className="text-2xl sm:text-3xl font-bold text-primary">
              #{currentServing}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3.5 sm:border-r sm:border-border/60 sm:pr-4">
          <div className="liquid-icon-tile" aria-hidden="true">
            <Clock3 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-muted-foreground font-medium">
              Estimated wait
            </div>
            <div className="text-2xl sm:text-3xl font-bold">
              {tokenStage === "served" ? "0m" : `~${estimatedWaitMins}m`}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3.5">
          <div className="liquid-icon-tile" aria-hidden="true">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-muted-foreground font-medium">
              Groups ahead
            </div>
            <div className="text-2xl sm:text-3xl font-bold">
              {visitorsAhead}
            </div>
          </div>
        </div>
      </div>

      {/* Form + Apple Wallet Boarding Pass */}
      <div className="grid lg:grid-cols-12 gap-6 items-stretch">
        <form
          onSubmit={issueDemoToken}
          className="lg:col-span-5 liquid-glass-dense rounded-3xl p-5 sm:p-6 space-y-4 flex flex-col justify-between"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-bold">Issue a demo pass</h3>
              <Badge variant="outline" className="text-[11px]">
                Simulated Demo
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Use a nickname. Your demo pass stays in this browser for one day
              or until reset. The line advances every two minutes.
            </p>

            <div>
              <label
                htmlFor="demo-party-label"
                className="text-xs font-medium block mb-1.5"
              >
                Party label (optional)
              </label>
              <Input
                id="demo-party-label"
                placeholder="e.g., Family Group or Pilgrim"
                value={partyLabel}
                onChange={(e) => setPartyLabel(e.target.value)}
                maxLength={40}
                className="bg-background/60"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="demo-party-size"
                  className="text-xs font-medium block mb-1.5"
                >
                  Visitors
                </label>
                <select
                  id="demo-party-size"
                  value={partySize}
                  onChange={(e) => setPartySize(Number(e.target.value))}
                  className="w-full h-10 rounded-md border border-input bg-background/60 px-3 text-sm tabular-data"
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? "Devotee" : "Devotees"}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="demo-lane"
                  className="text-xs font-medium block mb-1.5"
                >
                  Lane
                </label>
                <select
                  id="demo-lane"
                  value={lane}
                  onChange={(e) =>
                    setLane(e.target.value as "General" | "Senior Priority")
                  }
                  className="w-full h-10 rounded-md border border-input bg-background/60 px-3 text-sm"
                >
                  <option value="General">General</option>
                  <option value="Senior Priority">Senior Priority</option>
                </select>
              </div>
            </div>
          </div>

          <Button
            disabled={!!myToken && tokenStage !== "served"}
            type="submit"
            size="lg"
            className="w-full rounded-xl font-semibold cursor-pointer"
          >
            <Ticket className="w-4 h-4 mr-2" aria-hidden="true" />
            {myToken && tokenStage !== "served"
              ? "Pass active"
              : myToken
                ? "Issue New Demo Pass"
                : "Issue Demo Pass"}
          </Button>
        </form>

        {/* Apple Wallet Style Pass */}
        <div className="lg:col-span-7">
          <AnimatePresence mode="wait">
            {myToken ? (
              <motion.div
                key={myToken.id}
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: -8 }}
                transition={SPRING_GENTLE}
                className="relative h-full liquid-glass-frosted rounded-3xl overflow-hidden flex flex-col justify-between"
              >
                {/* Top Pass Header */}
                <div className="p-6 sm:p-7 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="text-[11px] font-semibold text-muted-foreground">
                        SomPath Wallet Pass · {myToken.lane}
                      </div>
                      <div className="text-5xl font-bold text-primary tabular-data mt-1.5 tracking-tight">
                        #{myToken.number}
                      </div>
                      <div className="text-sm font-medium mt-1">
                        {myToken.label} · {myToken.partySize}{" "}
                        {myToken.partySize === 1 ? "visitor" : "visitors"}
                      </div>
                    </div>

                    <Badge
                      className={cn(
                        "px-3.5 py-1.5 text-xs font-semibold rounded-full",
                        tokenStage === "served"
                          ? "bg-success text-success-foreground"
                          : tokenStage === "called"
                            ? "bg-primary text-primary-foreground"
                            : "bg-background/60 text-foreground border border-border",
                      )}
                    >
                      {tokenStage === "waiting" && "Waiting in Queue"}
                      {tokenStage === "called" && "Called · Demo turn"}
                      {tokenStage === "served" && "Darshan Completed"}
                    </Badge>
                  </div>

                  {/* Timeline */}
                  <div
                    className="grid grid-cols-3 gap-2.5 text-xs sm:text-sm"
                    aria-label="Token progress timeline"
                  >
                    <div
                      className={cn(
                        "rounded-2xl p-3 border text-center font-semibold transition-colors",
                        tokenStage === "waiting"
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-success/15 text-success border-success/35",
                      )}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        {tokenStage !== "waiting" && (
                          <CheckCircle2
                            className="w-4 h-4"
                            aria-hidden="true"
                          />
                        )}
                        Waiting
                      </span>
                    </div>

                    <div
                      className={cn(
                        "rounded-2xl p-3 border text-center font-semibold transition-colors",
                        tokenStage === "called"
                          ? "bg-primary text-primary-foreground border-primary"
                          : tokenStage === "served"
                            ? "bg-success/15 text-success border-success/35"
                            : "liquid-glass-clear text-muted-foreground",
                      )}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        {tokenStage === "served" && (
                          <CheckCircle2
                            className="w-4 h-4"
                            aria-hidden="true"
                          />
                        )}
                        Called
                      </span>
                    </div>

                    <div
                      className={cn(
                        "rounded-2xl p-3 border text-center font-semibold transition-colors",
                        tokenStage === "served"
                          ? "bg-success text-success-foreground border-success"
                          : "liquid-glass-clear text-muted-foreground",
                      )}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        {tokenStage === "served" && (
                          <CheckCircle2
                            className="w-4 h-4"
                            aria-hidden="true"
                          />
                        )}
                        Served
                      </span>
                    </div>
                  </div>
                </div>

                {/* Perforated Wallet Cutout Divider */}
                <div className="relative flex items-center px-6">
                  <div className="w-4 h-8 rounded-r-full bg-background/90 -ml-6 border-r border-y border-border/50" />
                  <div className="flex-1 border-t-2 border-dashed border-border/80 mx-2" />
                  <div className="w-4 h-8 rounded-l-full bg-background/90 -mr-6 border-l border-y border-border/50" />
                </div>

                {/* Bottom Tear-off Controls */}
                <div className="p-5 sm:px-7 bg-background/25 flex flex-wrap items-center justify-between gap-3 text-xs tabular-data">
                  <div className="text-muted-foreground">
                    {tokenStage === "served"
                      ? "Demo pass completed."
                      : `Ahead: ${visitorsAhead} · Est. wait: ~${estimatedWaitMins} min`}
                  </div>
                  <div className="flex items-center gap-2">
                    {tokenStage !== "served" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={advanceDemoQueue}
                        className="rounded-xl text-xs cursor-pointer"
                      >
                        <FastForward
                          className="w-3.5 h-3.5 mr-1.5"
                          aria-hidden="true"
                        />
                        Step Next Stage
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setMyToken(null)}
                      className="rounded-xl text-xs cursor-pointer"
                    >
                      <RotateCcw
                        className="w-3.5 h-3.5 mr-1.5"
                        aria-hidden="true"
                      />
                      Reset
                    </Button>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="empty-token"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={SPRING_SNAPPY}
                className="h-full liquid-glass-frosted rounded-3xl border-2 border-dashed border-border p-8 flex flex-col items-center justify-center text-center space-y-3"
              >
                <div className="liquid-icon-tile" aria-hidden="true">
                  <Ticket className="w-6 h-6 text-primary" />
                </div>
                <h4 className="text-lg font-bold">
                  Your Wallet Pass appears here
                </h4>
                <p className="text-sm text-muted-foreground max-w-sm">
                  Issue a demo pass to see your number, place in line and
                  estimated wait here.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default QueueDemo;
