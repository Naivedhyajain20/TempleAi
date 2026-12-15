import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { places, type Place } from "./twin/places";
import { cn } from "@/lib/utils";
export type TempleHotspot = Place;
export const TEMPLE_HOTSPOTS = places.slice(0, 5);
const Viewer = lazy(() => import("./twin/Viewer"));
export interface Temple3DProps {
  variant?: "interactive" | "backdrop";
  selectedHotspotId?: string | null;
  onSelectHotspot?: (h: Place | null) => void;
  className?: string;
  dashboard?: boolean;
}
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="p-6" role="alert">
        3D view unavailable. Check WebGL or open the 2D map.{" "}
        <button onClick={() => this.setState({ failed: false })}>Retry</button>
      </div>
    ) : (
      this.props.children
    );
  }
}
export default function Temple3D(props: Temple3DProps) {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(!!props.dashboard);
  useEffect(() => {
    if (!root.current || props.variant === "backdrop") return;
    const observer = new IntersectionObserver(
      ([entry]) => setActive(entry.isIntersecting),
      { rootMargin: "160px" },
    );
    observer.observe(root.current);
    return () => observer.disconnect();
  }, [props.variant]);
  if (props.variant === "backdrop")
    return (
      <div
        aria-hidden="true"
        className="h-full w-full opacity-30 bg-cover bg-center"
        style={{ backgroundImage: "url(/somnath-preview.jpg)" }}
      />
    );
  return (
    <div ref={root} className={cn("relative w-full min-w-0", props.className)}>
      <Boundary>
        <Suspense fallback={<p role="status">Preparing temple viewer…</p>}>
          {active && <Viewer {...props} />}
        </Suspense>
      </Boundary>
    </div>
  );
}
