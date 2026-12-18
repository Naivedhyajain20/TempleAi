import test from "node:test";
import assert from "node:assert/strict";
import {
  simulate,
  nextDeparture,
} from "../src/components/twin/observations.ts";

test("sample scenarios change over time while keeping parking and zone levels consistent", () => {
  assert.notDeepEqual(simulate(0, 5), simulate(1, 5));
  assert.notDeepEqual(simulate(0, 5), simulate(0, 6));
  for (let tick = 0; tick < 200; tick++) {
    const { zones, parking, history } = simulate(tick, 7);
    assert.equal(
      parking[0],
      zones.find((z) => z.id === "parking-north").currentCount,
    );
    parking.forEach((value, i) =>
      assert.ok(value >= 0 && value <= [500, 240, 60][i]),
    );
    for (const zone of zones) {
      const load = zone.currentCount / zone.capacity;
      assert.ok(load >= 0 && load <= 1);
      assert.equal(
        zone.status,
        load >= 0.85 ? "High Alert" : load >= 0.65 ? "Busy" : "Normal",
      );
    }
    assert.ok(history.every((point) => point.visitors > 0));
  }
});

test("sample shuttle uses IST and rolls over after the last trip", () => {
  const schedule = [330, 1290, 15];
  assert.equal(nextDeparture(0, schedule), "05:30 IST · now");
  assert.equal(nextDeparture(60000, schedule), "05:45 IST · in 14 min");
  assert.equal(nextDeparture(961 * 60000, schedule), "05:30 IST tomorrow");
});
