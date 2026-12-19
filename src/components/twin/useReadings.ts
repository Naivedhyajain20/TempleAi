import { useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSomPath } from "@/contexts/SomPathContext";
import { api } from "@/lib/api";
import { currentCounts, type Reading } from "./observations";

const empty: Reading[] = [];
const queryKey = ["readings"];

export function useReadings(enabled = true) {
  const { user, portalMode } = useSomPath();
  const staff = portalMode === "admin" && user?.role === "admin";
  const cache = useQueryClient();
  const query = useQuery({
    enabled,
    queryKey,
    retry: 0,
    refetchInterval: 30000,
    queryFn: () => api<Reading[]>("readings"),
  });
  const readings = query.data ?? empty;
  const { dataUpdatedAt, isError } = query;
  const zones = useMemo(
    () => (isError ? [] : currentCounts(readings, dataUpdatedAt)),
    [readings, dataUpdatedAt, isError],
  );

  async function publish(
    row: Omit<Reading, "captured_at"> & { captured_at?: string },
  ) {
    if (!staff || query.isError || query.isPending)
      throw Error("Readings unavailable. Check your connection and retry.");
    await api("publish", row);
    await cache.invalidateQueries({ queryKey });
  }

  return {
    zones,
    readings,
    publish,
    error: isError,
    pending: query.isPending,
    dataUpdatedAt,
  };
}
