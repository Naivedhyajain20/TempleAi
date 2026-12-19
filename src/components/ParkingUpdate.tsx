import { useState } from "react";
import { CarFront, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { useReadings } from "./twin/useReadings";
import {
  countTime,
  crowdSites,
  parkingLots,
  freshMinutes,
} from "./twin/observations";

type Updates = ReturnType<typeof useReadings>;

function CountForm({
  updates,
  parking = false,
}: {
  updates: Updates;
  parking?: boolean;
}) {
  const sites = parking ? parkingLots : crowdSites;
  const [index, setIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const site = sites[index];
  const current = updates.zones.find((zone) => zone.id === site.id);
  const last = updates.readings.find((row) => row.zone === site.id);
  const max = parking ? site.capacity : 100000;
  const Icon = parking ? CarFront : Users;
  const noun = parking ? "occupied spaces" : "people";

  return (
    <form
      className="visit-sheet"
      onSubmit={async (event) => {
        event.preventDefault();
        if (saving) return;
        const form = event.currentTarget;
        const people = Number(new FormData(form).get("count"));
        setSaving(true);
        try {
          await updates.publish({ zone: site.id, people });
          form.reset();
          toast.success(`${site.place} · ${people} ${noun} published`);
        } catch (e) {
          toast.error(
            e instanceof Error ? e.message : "Could not publish count.",
          );
        } finally {
          setSaving(false);
        }
      }}
    >
      <h3 className="flex gap-2 items-center text-xl font-semibold">
        <Icon size={21} aria-hidden="true" />
        {parking ? "Parking update" : "Manual crowd count"}
      </h3>
      <label>
        {parking ? "Parking area" : "Campus zone"}
        <select
          disabled={saving}
          value={index}
          onChange={(event) => setIndex(Number(event.target.value))}
        >
          {sites.map((item, i) => (
            <option key={item.id} value={i}>
              {item.place}
            </option>
          ))}
        </select>
      </label>
      <p role="status" className="text-sm text-muted-foreground">
        {updates.error ? (
          "Updates unavailable. Reconnecting…"
        ) : updates.pending ? (
          "Checking updates…"
        ) : last ? (
          <>
            {current ? "Latest" : "Expired"} · {last.people} {noun} ·{" "}
            {countTime(last.captured_at)}
          </>
        ) : (
          "No count published for this location."
        )}
      </p>
      <label>
        {parking
          ? `Occupied spaces (out of ${site.capacity})`
          : "People counted"}
        <input
          key={site.id}
          name="count"
          required
          type="number"
          disabled={saving}
          min={0}
          max={max}
          step={1}
          inputMode="numeric"
          placeholder="Enter a verified count"
        />
      </label>
      <p className="text-sm text-muted-foreground">
        {parking
          ? "Visitors see the number of free spaces"
          : "Visitors see the count on the map"}{" "}
        for {freshMinutes} minutes.
      </p>
      <Button
        disabled={saving || updates.error || updates.pending}
        className="w-full"
      >
        {saving
          ? "Publishing…"
          : parking
            ? "Publish parking count"
            : "Publish crowd count"}
      </Button>
    </form>
  );
}

export default function ParkingUpdate({ updates }: { updates: Updates }) {
  return (
    <div className="visit-grid">
      <CountForm updates={updates} />
      <CountForm updates={updates} parking />
    </div>
  );
}
