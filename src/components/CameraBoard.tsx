import { useEffect, useRef, useState } from "react";
import { Camera, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "./ui/button";

type Feed = { id: string; label: string; stream: MediaStream };
function stop(feed: Feed) {
  feed.stream.getTracks().forEach((track) => track.stop());
}

export default function CameraBoard({
  onCapture,
  disabled,
}: {
  onCapture: (canvas: HTMLCanvasElement) => void;
  disabled: boolean;
}) {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [feeds, setFeeds] = useState<Feed[]>([]);
  const streams = useRef(new Map<string, Feed>());
  const live = useRef(false);
  const panel = useRef<HTMLDetailsElement>(null);
  const [opening, setOpening] = useState(false);
  useEffect(() => {
    live.current = true;
    const current = streams.current;
    return () => {
      live.current = false;
      current.forEach(stop);
      current.clear();
    };
  }, []);
  function close(id: string) {
    const feed = streams.current.get(id);
    streams.current.delete(id);
    if (feed) stop(feed);
    setFeeds([...streams.current.values()]);
  }
  async function add(id?: string) {
    setOpening(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: id ? { deviceId: { exact: id } } : true,
      });
      const track = stream.getVideoTracks()[0];
      const key = track.getSettings().deviceId || id || "default";
      const feed = { id: key, stream, label: track.label || "Device camera" };
      if (!live.current || !panel.current?.open || streams.current.has(key)) {
        stop(feed);
        return;
      }
      streams.current.set(key, feed);
      track.onended = () => close(key);
      setFeeds([...streams.current.values()]);
      setDevices(
        (await navigator.mediaDevices.enumerateDevices()).filter(
          (d) => d.kind === "videoinput",
        ),
      );
    } catch {
      toast.error(
        "Camera unavailable. Check browser permissions or upload a snapshot.",
      );
    } finally {
      setOpening(false);
    }
  }
  function capture(video: HTMLVideoElement | null) {
    if (!video?.videoWidth) {
      toast.info("Waiting for camera…");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")!.drawImage(video, 0, 0);
    onCapture(canvas);
  }
  return (
    <details ref={panel}
      className="visit-sheet"
      onToggle={(e) => {
        if (!e.currentTarget.open) {
          streams.current.forEach(stop);
          streams.current.clear();
          setFeeds([]);
        }
      }}
    >
      <summary>
        Device cameras {feeds.length > 0 && "(" + feeds.length + " active)"}
      </summary>
      <p className="text-sm">
        Connect local cameras for side-by-side review. Select a frame for the
        detector. Closing this panel stops all feeds.
      </p>
      {!feeds.length ? (
        <Button disabled={opening || disabled} onClick={() => add()}>
          <Camera />
          Connect camera
        </Button>
      ) : (
        <div className="flex flex-wrap gap-2">
          {devices
            .filter((d) => !streams.current.has(d.deviceId))
            .map((d) => (
              <Button
                key={d.deviceId}
                variant="outline"
                disabled={opening || disabled}
                onClick={() => add(d.deviceId)}
              >
                Add {d.label || "camera"}
              </Button>
            ))}
        </div>
      )}
      <div className="grid sm:grid-cols-2 gap-4">
        {feeds.map((f) => (
          <div key={f.id} className="space-y-2">
            <video
              aria-label={f.label}
              ref={(el) => {
                if (el && el.srcObject !== f.stream) el.srcObject = f.stream;
              }}
              autoPlay
              muted
              playsInline
              className="aspect-video w-full rounded-xl bg-black object-contain"
            />
            <p className="text-sm">{f.label}</p>
            <div className="flex flex-wrap gap-2">
              <Button
                disabled={disabled}
                onClick={(e) =>
                  capture(
                    e.currentTarget
                      .closest(".space-y-2")
                      ?.querySelector("video") ?? null,
                  )
                }
              >
                Analyze frame
              </Button>
              <Button variant="outline" onClick={() => close(f.id)}>
                <X />
                Stop
              </Button>
            </div>
          </div>
        ))}
      </div>
    </details>
  );
}
