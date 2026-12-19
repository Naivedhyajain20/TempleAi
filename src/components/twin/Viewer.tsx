import { useCallback, useState, useRef, useEffect, Suspense, useMemo } from "react";
import { useSimulation } from "./useSimulation";
import { countTime, freshMinutes } from "./observations";
import { useReadings } from "./useReadings";
import { Canvas } from "@react-three/fiber";
import { useProgress } from "@react-three/drei";
import { useReducedMotion } from "motion/react";
import {
  Layers,
  MapPin,
  Maximize,
  Minimize,
  Search,
  RotateCcw,
  Orbit,
  Plus,
  Minus,
  Sun,
  Moon,
  Landmark,
  X,
  ChartColumn,
  Pause,
  Play,
  Eye,
  Scan,
  Camera,
} from "lucide-react";
import type { Temple3DProps } from "../Temple3D";
import { useSomPath } from "@/contexts/SomPathContext";
import type { SiteLanguage } from "@/lib/i18n";
import { categories, places, matchPlaces, type Place } from "./places";
import Scene, { presets, lights, type Flight } from "./Scene";
import { density, snapshot } from "./crowd";
import "./viewer.css";
const panels = ["Places", "Layers", "Views", "Crowds"];
const defaults = () => categories.map(() => true);
function Loading() {
  const progress = useProgress((s) => s.progress);
  return (
    <div className="tw-loading" role="status">
      Loading courtyard {Math.round(progress)}%
    </div>
  );
}
export default function Viewer({
  selectedHotspotId,
  onSelectHotspot,
  dashboard,
}: Temple3DProps) {
  const { activeQueueSummary, language, setLanguage } = useSomPath();
  const root = useRef<HTMLDivElement>(null);
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);
  const [tab, setTab] = useState(-1),
    [query, setQuery] = useState(""),
    [full, setFull] = useState(false);
  const lang = language;
  const setLang = (next: number) =>
    setLanguage((next === 1 || next === 2 ? next : 0) as SiteLanguage);
  const [selected, setSelected] = useState<Place | undefined>(() =>
    dashboard ? places.find((p) => p.id === selectedHotspotId) : undefined,
  );
  const [flight, fly] = useState<Flight>({ index: 0, place: selected });
  const { zones, error, pending } = useReadings(Boolean(dashboard));
  const simulation = useSimulation(!dashboard);
  const { history } = simulation;
  const [layers, setLayers] = useState(defaults),
    [labels, setLabels] = useState(true),
    [heat, setHeat] = useState(Boolean(dashboard)),
    [people, setPeople] = useState(false);
  const [time, setTime] = useState(0),
    [rotate, setRotate] = useState(false),
    [moving, setMoving] = useState(!useReducedMotion());
  const [quality, setQuality] = useState(
      navigator.hardwareConcurrency <= 4 || innerWidth < 360 ? 0 : innerWidth < 720 || navigator.hardwareConcurrency < 6 ? 1 : 2,
    ),
    [loaded, setLoaded] = useState(false);
  const [festival, setFestival] = useState(false),
    [hour, setHour] = useState(2);
  const crowd = useMemo(
    () => snapshot(hour, festival, simulation, dashboard ? zones : undefined),
    [hour, festival, simulation, dashboard, zones],
  );
  const countStatus = error ? "Counts unavailable" : pending ? "Checking updates…" :
    crowd.zones.length ? "Staff counts" : "No recent counts";
  const results = matchPlaces(query);
  const visible = places
    .filter((p) => layers[p.category])
    .sort((a, b) => Number(b === selected) - Number(a === selected));
  const ready = useCallback(() => setLoaded(true), []);
  const select = useCallback((p?: Place) => {
    setSelected(p);
    onSelectHotspot?.(p ?? null);
    setRotate(false);
    setTab(-1);
    if (p) {
      setLayers((old) => old.map((v, i) => i === p.category || v));
      setLabels(true);
    }
    fly({ index: 0, place: p });
  }, [onSelectHotspot]);
  useEffect(() => {
    if (selectedHotspotId && selectedHotspotId !== selected?.id) {
      const p = places.find((p) => p.id === selectedHotspotId);
      if (p) select(p);
    }
  }, [selectedHotspotId, selected?.id, select]);
  useEffect(() => {
    function exit(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setFull(false);
        setTab(-1);
      }
    }
    document.addEventListener("keydown", exit);
    const original = document.body.style.overflow;
    if (full) document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", exit);
      if (full) document.body.style.overflow = original;
    };
  }, [full]);
  function preset(i: number) {
    setRotate(false);
    setSelected(undefined);
    onSelectHotspot?.(null);
    fly({ index: i });
    setTab(-1);
    if (i === 0) setLayers((old) => old.map((v, j) => j === 0 || v));
    if (i === 7) {
      setHeat(true);
      setPeople(!dashboard);
    }
    if (i === 10) setLayers((old) => old.map((v, j) => j < 2 || v));
  }
  function reset() {
    setLayers(defaults());
    setHeat(false);
    setPeople(false);
    setLabels(true);
    setTime(0);
    setFestival(false);
    setHour(2);
    setQuery("");
    preset(0);
  }
  function toggle(i: number) {
    setTab(tab === i ? -1 : i);
  }
  const zone = crowd.zones.find((z) => z.p === selected);
  const icon = (
    title: string,
    Icon: typeof X,
    click: () => void,
    pressed?: boolean,
  ) => (
    <button
      key={title}
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={pressed}
      onClick={click}
    >
      <Icon size={18} />
      {panels.includes(title) && <span>{title}</span>}
    </button>
  );
  const check = (name: string, value: boolean, change: () => void) => (
    <label key={name}>
      <input type="checkbox" checked={value} onChange={change} />
      {name}
    </label>
  );
  const tools = (
    <div className="tw-tools">
      {icon("Zoom in", Plus, () => fly({ ...flight, zoom: 0.72 }))}
      {icon("Zoom out", Minus, () => fly({ ...flight, zoom: 1.4 }))}
      {icon("Rotate", Orbit, () => setRotate(!rotate), rotate)}
      {icon("Reset view", RotateCcw, () => preset(0))}
      {icon("Top view", Scan, () => preset(8))}
      {icon("Perspective", Eye, () => preset(2))}
      {icon(
        "Day or night",
        time === 2 ? Sun : Moon,
        () => setTime(time === 2 ? 0 : 2),
        time === 2,
      )}
      {icon(
        "Heatmap",
        ChartColumn,
        () => {
          setHeat(!heat);
          if (!heat) setTab(3);
        },
        heat,
      )}
      {icon(
        moving ? "Pause motion" : "Resume motion",
        moving ? Pause : Play,
        () => {
          setMoving(!moving);
          setRotate(false);
        },
      )}
      {icon(
        full ? "Exit full screen" : "Full screen",
        full ? Minimize : Maximize,
        () => setFull(!full),
      )}
    </div>
  );
  return (
    <div
      ref={root}
      className={
        "twin " +
        (full ? "tw-full " : "") +
        (dashboard || full ? "tw-large" : "tw-preview")
      }
    >
      {(dashboard || full) && (
        <div className="tw-head">
          <strong>
            <Landmark size={20} />
            SomPath
          </strong>
          <h2>Somnath Temple Digital Twin</h2>
          <button onClick={() => setTab(0)}>
            <Search size={16} />
            Search
          </button>
          <select
            aria-label="Label language"
            value={lang}
            onChange={(e) => setLang(+e.target.value)}
          >
            <option value={0}>English</option>
            <option value={1}>हिन्दी</option>
            <option value={2}>ગુજરાતી</option>
          </select>
          {icon(
            full ? "Close expanded view" : "Expand viewer",
            full ? Minimize : Maximize,
            () => setFull(!full),
          )}
        </div>
      )}
      <div className="tw-stage">
        <Canvas
          camera={{ position: [69, 40, 91], fov: 43, near: 0.15, far: 1200 }}
          shadows={quality > 0}
          dpr={[1, [1, 1.15, 1.5, 2][quality]]}
          gl={{ antialias: true, alpha: false }}
          fallback={<p>WebGL unavailable. Use the 2D map.</p>}
        >
          <Suspense fallback={null}>
            <Scene
              {...{
                panel,
                selected,
                visible,
                flight,
                rotate,
                moving,
                layers,
                quality,
                labels,
                lang,
                time,
                heat,
                people,
                crowd,
              }}
              pick={select}
              stop={() => setRotate(false)}
              lower={() => setQuality((q) => Math.max(0, q - 1))}
              ready={ready}
            />
          </Suspense>
        </Canvas>
        {!loaded && <Loading />}
        <div className="tw-state">{dashboard ? countStatus : "Simulation"} / Illustrative map</div>
        <div className="tw-pins" ref={setPanel}>
          {labels &&
            visible.map((p) => (
              <button
                hidden
                key={p.id}
                data-place={p.id}
                aria-label={p.labels[lang]}
                title={p.labels[lang]}
                aria-pressed={selected === p}
                style={{ color: p.color }}
                onClick={() => select(p)}
              >
                <p.icon size={16} />
                <span>{p.labels[lang]}</span>
              </button>
            ))}
        </div>
        <nav className="tw-rail" aria-label="Map panels">
          {[MapPin, Layers, Camera, ChartColumn].map((I, i) =>
            icon(panels[i], I, () => toggle(i), tab === i),
          )}
        </nav>
        {tools}
        {tab >= 0 && (
          <aside className="tw-panel">
            <header>
              <strong>{panels[tab]}</strong>
              {icon("Close panel", X, () => setTab(-1))}
            </header>
            {tab === 0 && (
              <>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (results.length) select(results[0]);
                  }}
                >
                  <input
                    autoFocus
                    placeholder="Ask or find a place"
                    aria-label="Ask or find a place"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </form>
                <p>
                  Explore the shrine, visitor services and surrounding town.
                  Positions are approximate.
                </p>
                {!results.length && (
                  <p>No matches. Try water, prasad or hotel.</p>
                )}
                {results.map((p) => (
                  <button key={p.id} onClick={() => select(p)}>
                    <p.icon size={16} />
                    {p.labels[lang]}
                  </button>
                ))}
              </>
            )}
            {tab === 1 && (
              <>
                {categories.map((name, i) =>
                  check(name, layers[i], () => {
                    if (selected?.category === i) select();
                    setLayers((old) => old.map((v, j) => (i === j ? !v : v)));
                  }),
                )}
                {check("Crowd heatmap", heat, () => setHeat(!heat))}
                {!dashboard && check("Simulated devotees", people, () => setPeople(!people))}
                {check("3D labels", labels, () => setLabels(!labels))}
                {check("Night lighting", time === 2, () =>
                  setTime(time === 2 ? 0 : 2),
                )}
                <button onClick={reset}>Reset filters</button>
              </>
            )}
            {tab === 2 && (
              <>
                <label>
                  Lighting
                  <select
                    aria-label="Lighting"
                    value={time}
                    onChange={(e) => setTime(+e.target.value)}
                  >
                    {lights.map(([name], i) => (
                      <option key={name} value={i}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Graphics
                  <select
                    aria-label="Graphics"
                    value={quality}
                    onChange={(e) => setQuality(+e.target.value)}
                  >
                    {["Low", "Medium", "High", "Ultra"].map((name, i) => (
                      <option value={i} key={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
                {presets.map(([name], i) => (
                  <button key={name} onClick={() => preset(i)}>
                    {name}
                  </button>
                ))}
              </>
            )}
            {tab === 3 && (
              <>
                {check("Heatmap", heat, () => setHeat(!heat))}
                {dashboard ? <>
                  <p>{countStatus} · Last {freshMinutes} minutes. Capacities are illustrative.</p>
                  {activeQueueSummary && <strong>Your queue estimate · {activeQueueSummary.waitMinutes} min</strong>}
                </> : <>
                <p>Simulated day / {history[hour].time}</p>
                <input
                  type="range"
                  min="0"
                  max="8"
                  aria-label="Time of day"
                  value={hour}
                  onChange={(e) => setHour(+e.target.value)}
                />
                {check("Festival scenario", festival, () => {
                  setFestival(!festival);
                  setPeople(true);
                  setHeat(true);
                })}
                {check("Show visitors", people, () => setPeople(!people))}
                <strong>Daily trend</strong>
                <div className="tw-trend">
                  {history.map((h, i) => (
                    <button
                      key={h.time}
                      title={h.time + " / " + h.visitors}
                      aria-label={h.time}
                      aria-pressed={i === hour}
                      style={{ height: h.visitors / 90 }}
                      onClick={() => setHour(i)}
                    />
                  ))}
                </div>
                <p>
                  {history[hour].visitors} baseline visitors.{" "}
                  {hour < 8
                    ? "Next hour estimate " +
                      crowd.forecast +
                      " (demo regression)."
                    : "End of sample day."}
                </p>
                <strong>
                  Queue estimate {activeQueueSummary?.waitMinutes ?? crowd.wait}{" "}
                  min
                </strong>
                <p>
                  {activeQueueSummary
                    ? "Current demo token"
                    : "Assumes 12 people per minute"}
                </p>
                </>}
                {crowd.zones.map(({ p, color, count, capacity, capturedAt }) => (
                  <button
                    key={p.id}
                    style={{ borderLeft: "4px solid " + color }}
                    onClick={() => select(p)}
                  >
                    <span>
                      {p.labels[lang]} · {count}/{capacity}{p.zone === "parking-north" && " occupied spaces"}
                      <small className="block">{capturedAt ? countTime(capturedAt) : "Sample"}</small>
                    </span>
                  </button>
                ))}
                <p>
                  {crowd.zones.some((z) => z.load > 0.85)
                    ? "High estimated occupancy. Allow extra time and ask staff about assisted access."
                    : "Follow posted routes and keep accessible paths clear."}
                </p>
              </>
            )}
          </aside>
        )}
        {heat && (
          <div className="tw-key">
            {["Low", "Moderate", "High", "Very high", "Unknown"].map((t, i) => (
              <span key={t} style={{ borderBottom: "4px solid " + density[i] }}>
                {t}
              </span>
            ))}
          </div>
        )}
      </div>
      {selected && tab < 0 && (
        <aside className="tw-panel tw-details" aria-live="polite">
          <header>
            <strong>{selected.labels[lang]}</strong>
            {icon("Close details", X, () => select())}
          </header>
          <small>{categories[selected.category]}</small>
          <p>{selected.description}</p>
          {dashboard && selected.zone && !zone && <p>No recent count for this location.</p>}
          {zone && (
            <strong>
              {zone.capturedAt ? countTime(zone.capturedAt) : "Simulation"} · {zone.count} / {zone.capacity}
              {zone.p.zone === "parking-north" ? " occupied spaces" : " people"}
            </strong>
          )}
          <p>
            Availability, distance and step-free access require local
            confirmation.
          </p>
          {selected.source ? (
            <a target="_blank" rel="noreferrer" href={selected.source}>
              {selected.category === 7
                ? "Booking & contact"
                : "Public reference"}
            </a>
          ) : (
            <small>Illustrative location and service</small>
          )}
          <p>Not for emergency navigation.</p>
        </aside>
      )}
    </div>
  );
}
