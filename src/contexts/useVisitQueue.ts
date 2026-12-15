import { useEffect, useState } from "react";

export interface DemoToken {
  id: string;
  number: number;
  label: string;
  partySize: number;
  lane: "General" | "Senior Priority";
  issuedAtServing: number;
  targetServing: number;
  started: number;
}
const step = 120_000;
export function useVisitQueue(owner: string) {
  const key = "sompath.queue.v2." + owner;
  const [now, tick] = useState(Date.now);
  const [revision, refresh] = useState(0);
  useEffect(() => {
    const sync = () => refresh((n) => n + 1);
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const read = (): DemoToken | null => {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "null");
      return typeof value?.label === "string" &&
        Number.isFinite(value.started) &&
        Number.isInteger(value.number) &&
        now - value.started < 86400000
        ? value
        : null;
    } catch {
      return null;
    }
  };
  const myToken = read();
  const elapsed = myToken ? Math.max(0, now - myToken.started) : 0;
  const currentServing = myToken
    ? myToken.issuedAtServing + Math.floor(elapsed / step)
    : 142;
  const tokenStage = !myToken
    ? null
    : currentServing < myToken.number
      ? ("waiting" as const)
      : currentServing === myToken.number
        ? ("called" as const)
        : ("served" as const);
  const ahead = myToken ? Math.max(0, myToken.number - currentServing) : 0;
  const waitMinutes = Math.max(
    0,
    Math.ceil((ahead * step - (elapsed % step)) / 60000),
  );
  useEffect(() => {
    if (!tokenStage || tokenStage === "served") return;
    const timer = window.setInterval(() => tick(Date.now()), 5000);
    return () => window.clearInterval(timer);
  }, [tokenStage, revision]);
  function setMyToken(next: DemoToken | null) {
    if (next) localStorage.setItem(key, JSON.stringify(next));
    else localStorage.removeItem(key);
    tick(Date.now());
    refresh((n) => n + 1);
  }
  function advanceDemoQueue() {
    if (!myToken) return;
    const steps =
      myToken.number -
      myToken.issuedAtServing +
      Number(tokenStage === "called");
    setMyToken({ ...myToken, started: Date.now() - step * steps });
  }
  const summary =
    myToken && tokenStage
      ? {
          number: myToken.number,
          label: myToken.label,
          stage: tokenStage,
          waitMinutes,
        }
      : null;
  return {
    myToken,
    setMyToken,
    currentServing,
    tokenStage,
    ahead,
    waitMinutes,
    advanceDemoQueue,
    summary,
  };
}
