import { useEffect, useMemo, useState } from "react";
import { interval, simulate, start } from "./observations";

const getTick = () => Math.floor((Date.now() - start) / interval);

export function useSimulation() {
  const [tick, setTick] = useState(getTick);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function update() {
      clearTimeout(timer);
      setTick(getTick());
      timer = setTimeout(update, interval - ((Date.now() - start) % interval));
    }
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return useMemo(() => simulate(tick), [tick]);
}
