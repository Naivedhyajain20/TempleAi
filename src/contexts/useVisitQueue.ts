import { useEffect, useRef } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";

export interface Pass {
  number: number;
  label: string;
  partySize: number;
  lane: string;
  created: number;
  qr: string;
  stage: "waiting" | "called" | "served" | "skipped" | "cancelled";
}
interface Snapshot {
  viewer: string | null;
  passes: Pass[];
  line: Pass[];
  called?: number;
  paused: boolean;
  notice: string;
  count: number;
  ahead: number;
}
export function useVisitQueue(owner: string | undefined, live: boolean) {
  const query = useQuery({
    queryKey: ["queue", owner],
    queryFn: () => api<Snapshot>("queue"),
    refetchInterval: live ? 30000 : 4000,
    retry: 1,
  });
  const sessionChanged = !!query.data && query.data.viewer !== (owner ?? null);
  const data = sessionChanged ? undefined : query.data;
  const current = data?.passes[0];
  const waitMinutes = (data?.ahead ?? 0) * 2;
  const summary =
    current && (current.stage === "called" || current.stage === "waiting")
      ? { ...current, stage: current.stage, waitMinutes }
      : null;
  useEffect(() => {
    if (owner && data && !summary) {
      try {
        localStorage.removeItem("sompath.offline");
      } catch {
        /* Storage disabled */
      }
    }
  }, [owner, data, summary]);
  const last = useRef("");
  useEffect(() => {
    const msg = [
      data?.notice,
      current?.stage === "called" ? "Your turn • #" + current.number : "",
      data?.paused ? "Queue paused" : "",
    ]
      .filter(Boolean)
      .join(" · ");
    if (msg && last.current !== msg) toast.info(msg);
    last.current = msg;
  }, [data, current]);
  const mutation = useMutation({
    mutationFn: ({ path, body }: { path: string; body: object }) =>
      api(path, body),
    onSuccess: () => query.refetch().then(() => {}),
    networkMode: "always",
    onError: (e) => {
      toast.error(e.message);
      void query.refetch();
    },
  });
  return {
    data,
    summary,
    waitMinutes,
    error: query.isError,
    sessionChanged,
    updatedAt: query.dataUpdatedAt,
    busy: mutation.isPending || query.isPaused || query.isError,
    send: (path: string, body: object) => mutation.mutate({ path, body }),
  };
}
