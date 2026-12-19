import { api } from "@/lib/api";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

const changes: Record<string, string[]> = {
  sync: ["queue", "readings", "report", "drills"],
  queue: ["queue", "report"],
  readings: ["readings", "report"],
  drills: ["drills", "report"],
  report: ["report"],
};

export function useLiveUpdates(owner?: string) {
  const cache = useQueryClient();
  const [status, setStatus] = useState<"connecting" | "live" | "retrying">(
    "connecting",
  );
  useEffect(() => {
    let stream: EventSource | undefined;
    let retry: number | undefined;
    let watchdog: number | undefined;
    let stopped = false;
    // An update can race a first query or another device's write. Coalesce
    // bursts, but always refetch once after an already-running request.
    const pending = new Set<string>();
    const fetching = new Set<string>();
    async function refresh(key: string) {
      if (fetching.has(key)) {
        pending.add(key);
        return;
      }
      fetching.add(key);
      const queryKey = [key];
      const busy = cache.isFetching({ queryKey });
      await cache.invalidateQueries({ queryKey }, { cancelRefetch: false });
      fetching.delete(key);
      if (!stopped && (pending.delete(key) || busy))
        await cache.invalidateQueries({ queryKey });
    }
    function update(topic: string) {
      for (const key of changes[topic] ?? []) void refresh(key);
    }
    if (process.env.NEXT_PUBLIC_SOMPATH_POLL === "1") {
      let previous: Record<string, string> | undefined;
      let busy = false;
      async function poll() {
        window.clearTimeout(retry);
        if (stopped || busy || document.hidden) return;
        if (!navigator.onLine) {
          setStatus("retrying");
          return;
        }
        busy = true;
        try {
          const revisions = await api<Record<string, string>>("sync");
          if (stopped) return;
          if (!previous) update("sync");
          else
            for (const key of Object.keys(revisions)) {
              if (previous[key] !== revisions[key]) update(key);
            }
          previous = revisions;
          setStatus("live");
        } catch {
          previous = undefined;
          if (!stopped) setStatus("retrying");
        } finally {
          busy = false;
          if (!stopped && !document.hidden)
            retry = window.setTimeout(poll, previous ? 3000 : 6000);
        }
      }
      function resumePolling() {
        previous = undefined;
        void poll();
      }
      void poll();
      window.addEventListener("online", resumePolling);
      window.addEventListener("offline", resumePolling);
      document.addEventListener("visibilitychange", resumePolling);
      return () => {
        stopped = true;
        window.clearTimeout(retry);
        window.removeEventListener("online", resumePolling);
        window.removeEventListener("offline", resumePolling);
        document.removeEventListener("visibilitychange", resumePolling);
      };
    }
    function close() {
      stream?.close();
      stream = undefined;
      window.clearTimeout(retry);
      window.clearTimeout(watchdog);
    }
    function reconnect() {
      close();
      if (stopped) return;
      setStatus("retrying");
      if (navigator.onLine) retry = window.setTimeout(connect, 2500);
    }
    function watch() {
      window.clearTimeout(watchdog);
      watchdog = window.setTimeout(reconnect, 40000);
    }
    function connect() {
      close();
      if (stopped) return;
      if (!navigator.onLine || !window.EventSource) {
        setStatus("retrying");
        return;
      }
      stream = new EventSource("/api/events");
      stream.onerror = reconnect;
      stream.onmessage = ({ data }) => {
        watch();
        if (data === "ping") return;
        if (data === "sync") setStatus("live");
        update(data);
      };
      watch();
    }
    function resume() {
      if (document.visibilityState !== "visible") return;
      update("sync");
      if (!stream || stream.readyState !== EventSource.OPEN) connect();
    }
    connect();
    window.addEventListener("offline", reconnect);
    window.addEventListener("online", connect);
    window.addEventListener("pageshow", resume);
    window.addEventListener("pagehide", close);
    document.addEventListener("visibilitychange", resume);
    return () => {
      stopped = true;
      close();
      window.removeEventListener("offline", reconnect);
      window.removeEventListener("online", connect);
      window.removeEventListener("pageshow", resume);
      window.removeEventListener("pagehide", close);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [cache, owner]);
  return status;
}
