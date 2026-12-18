import CameraBoard from "../CameraBoard";
import { useState, useRef, useEffect, useCallback } from "react";
import { motion } from "motion/react";
import {
  Upload,
  Camera,
  ScanLine,
  Users,
  Download,
  AlertCircle,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SPRING_SNAPPY } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { presets, type Detection, type Mode } from "@/lib/crowd/count";

import { useReadings } from "../twin/useReadings";
import { useSomPath } from "@/contexts/SomPathContext";

function localTime(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 19);
}
interface Scan {
  width: number;
  height: number;
  mode: Mode;
  passes: number;
  raw: Detection[];
  merged: Detection[];
}

const CrowdPredictionSection = () => {
  const { zones, publish } = useReadings();
  const { navigateToSection } = useSomPath();
  const [zone, setZone] = useState("");
  const [captured, setCaptured] = useState("");
  const [saving, setSaving] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isEngineReady, setIsEngineReady] = useState(false);

  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [detailLevel, setDetailLevel] = useState<
    "Summary" | "Detailed" | "Technical"
  >("Summary");

  const [mode, setMode] = useState<Mode>("Dense");
  const [threshold, setThreshold] = useState(presets.Dense.threshold);
  const [scan, setScan] = useState<Scan | null>(null);
  const [zoom, setZoom] = useState(1);
  const [progress, setProgress] = useState("");
  const [engineError, setEngineError] = useState("");
  const workerRef = useRef<Worker | null>(null);
  const showResults = !!scan;
  const finalObjects = scan?.merged.filter((d) => d.score >= threshold) ?? [];
  const analysisResults = {
    detectedObjects: scan?.raw ?? [],
    mergedObjects: scan?.merged ?? [],
    finalObjects,
    totalCount: finalObjects.length,
    countType: scan
      ? presets[scan.mode].label + " · " + scan.passes + " passes"
      : "Awaiting image",
    confidence: Math.round(
      (100 * finalObjects.reduce((sum, d) => sum + d.score, 0)) /
        (finalObjects.length || 1),
    ),
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const objectUrlRef = useRef<string | null>(null);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  }, []);

  const initializeEngine = useCallback(() => {
    workerRef.current?.terminate();
    setIsEngineReady(false);
    setEngineError("");
    const worker = new Worker(
      new URL("../../lib/crowd/scan.worker.ts", import.meta.url),
      { type: "module" },
    );
    workerRef.current = worker;
    const fail = () => {
      if (workerRef.current !== worker) return;
      worker.terminate();
      workerRef.current = null;
      setIsEngineReady(false);
      setIsAnalyzing(false);
      setScan(null);
      setEngineError(
        "Unable to run the local detector. Retry or use a recent browser.",
      );
      setImagePreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    };
    worker.onerror = fail;
    worker.onmessage = ({ data }) => {
      if (worker !== workerRef.current) return;
      if (data.type === "ready") setIsEngineReady(true);
      else if (data.type === "progress")
        setProgress("Scanning section " + data.current + " of " + data.total);
      else if (data.type === "done") {
        setScan(data);
        setIsAnalyzing(false);
      } else fail();
    };
    worker.postMessage({
      url: new URL(
        import.meta.env.BASE_URL + "models/head-detector-small.onnx",
        location.origin,
      ).href,
    });
  }, []);

  useEffect(() => {
    initializeEngine();
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
      stopCameraStream();
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, [initializeEngine, stopCameraStream]);

  const analyzeImage = async (
    source: Blob | HTMLCanvasElement,
    nextMode = mode,
  ) => {
    const worker = workerRef.current;
    if (!worker || !isEngineReady) return;
    setScan(null);
    setZoom(1);
    setProgress("Preparing image…");
    setIsAnalyzing(true);
    setUploadError(null);
    try {
      const bitmap = await createImageBitmap(source);
      if (workerRef.current !== worker) {
        bitmap.close();
        return;
      }
      worker.postMessage({ bitmap, mode: nextMode }, [bitmap]);
    } catch {
      if (workerRef.current !== worker) return;
      setUploadError(
        "Image could not be decoded. Try another JPG, PNG or WebP.",
      );
      setImagePreview(null);
      setIsAnalyzing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };
  const sourceRef = useRef<Blob | HTMLCanvasElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);

    if (!["image/jpeg", "image/webp", "image/png"].includes(file.type)) {
      setUploadError(
        "Unsupported file type. Please upload a PNG, JPG, or WebP image.",
      );
      toast.error("Invalid file type");
      return;
    }

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    setCaptured("");
    setZone("");
    setImagePreview(url);

    sourceRef.current = file;
    analyzeImage(file);
  };

  const startLiveCapture = async () => {
    setCameraError(null);
    setUploadError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera capture is not supported in this browser.");
      toast.error("Camera unavailable");
      return;
    }
    try {
      setIsCameraActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "environment",
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
      });
      if (!videoRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch {
      setCameraError(
        "Camera permission was denied or no camera device was found.",
      );
      toast.error("Unable to access camera");
      stopCameraStream();
    }
  };

  const takeCameraSnapshot = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    if (!video.videoWidth || !video.videoHeight) {
      toast.error("Camera stream is still initializing.");
      return;
    }
    const snapshotCanvas = document.createElement("canvas");
    snapshotCanvas.width = video.videoWidth;
    snapshotCanvas.height = video.videoHeight;
    snapshotCanvas.getContext("2d")?.drawImage(video, 0, 0);
    setCaptured(localTime(new Date()));
    setZone("");
    setImagePreview(snapshotCanvas.toDataURL("image/jpeg"));
    sourceRef.current = snapshotCanvas;
    analyzeImage(snapshotCanvas);
    stopCameraStream();
  };

  const handleExportReport = () => {
    if (!showResults) return;
    const report = {
      generatedAt: new Date().toISOString(),
      model: "tinylens/head-detector-small (int8)",
      detailLevel,
      estimatedCount: analysisResults.totalCount,
      countType: analysisResults.countType,
      threshold,
      mode: scan.mode,
      passes: scan.passes,
      imageSize: [scan.width, scan.height],
      heads: finalObjects,
      averageConfidencePct: analysisResults.confidence,
      rawDetections: analysisResults.detectedObjects.length,
      filteredDetections: analysisResults.finalObjects.length,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sompath-crowd-estimate-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Crowd estimate report exported (JSON)");
  };

  const clearAnalysis = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setImagePreview(null);
    sourceRef.current = null;
    setScan(null);
    if (isAnalyzing) {
      setIsAnalyzing(false);
      initializeEngine();
    }
    setUploadError(null);
    setCameraError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <section id="crowd-prediction" className="py-10 sm:py-14">
      <div className="container mx-auto px-4 sm:px-6 space-y-6">
        {/* Header + Compact Glass Toolbar */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-3">
              <span className="liquid-icon-tile-slate" aria-hidden="true">
                <ScanLine className="w-5 h-5" />
              </span>
              <Badge
                variant="outline"
                className="text-xs font-semibold tabular-data"
              >
                {isEngineReady
                  ? "Head detector ready · On device"
                  : engineError
                    ? "Model unavailable"
                    : "Loading detection model…"}
              </Badge>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              CCTV crowd analyzer
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Export a JPG, PNG or WebP snapshot from your existing CCTV system.
              Estimate visible people in a snapshot or a frame from a connected device camera.
            </p>
          </div>

          {/* Compact External Glass Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="liquid-glass-clear w-full sm:w-auto rounded-xl p-1 flex items-center gap-1 text-xs"
              role="group"
              aria-label="Bounding box detail level"
            >
              {(["Summary", "Detailed", "Technical"] as const).map((level) => {
                const active = detailLevel === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setDetailLevel(level)}
                    className={cn(
                      "relative flex-1 px-1 sm:px-3 min-h-10 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer",
                      active
                        ? "text-primary-foreground"
                        : "text-foreground/80 hover:text-foreground",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="crowd-detail-pill"
                        transition={SPRING_SNAPPY}
                        className="absolute inset-0 rounded-lg bg-primary"
                      />
                    )}
                    <span className="relative z-10">{level}</span>
                  </button>
                );
              })}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!showResults}
              onClick={handleExportReport}
              className="rounded-xl h-9 text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
              Export Estimate
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Scan mode"
            className="inline-flex flex-wrap gap-1 rounded-xl bg-muted p-1"
          >
            {(Object.keys(presets) as Mode[]).map((option) => (
              <Button
                key={option}
                className="px-2 sm:px-4 text-xs sm:text-sm"
                type="button"
                variant={mode === option ? "default" : "ghost"}
                aria-pressed={mode === option}
                disabled={isAnalyzing || saving}
                onClick={() => {
                  if (mode === option) return;
                  setMode(option);
                  setThreshold(presets[option].threshold);
                  if (sourceRef.current && imagePreview)
                    analyzeImage(sourceRef.current, option);
                }}
              >
                {presets[option].label}
              </Button>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">
            {presets[mode].description}
          </p>
        </div>
        <CameraBoard disabled={!isEngineReady||isAnalyzing||saving||isCameraActive}
          onCapture={canvas=>{
           if(objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
           objectUrlRef.current=null
           setCaptured(localTime(new Date()))
           setZone("")
           setImagePreview(canvas.toDataURL("image/jpeg"))
           sourceRef.current=canvas
           analyzeImage(canvas)
          }}/>
        {/* Workspace Grid: Image-First Dark Neutral Canvas + Results Beside/Below */}
        <div className="grid xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-8">
            <div className="relative rounded-3xl overflow-hidden bg-slate-950 text-slate-50 border border-white/15 min-h-[320px] sm:min-h-[460px] lg:min-h-[500px] shadow-2xl flex flex-col">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                accept="image/*"
              />
              {!imagePreview && !isCameraActive ? (
                <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-10 text-center space-y-5">
                  <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center">
                    <ScanLine
                      className="w-7 h-7 text-slate-200"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="space-y-1.5 max-w-md">
                    <h3 className="text-lg font-bold">
                      Analyze a CCTV snapshot
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Images stay on your device. Detections and headcounts are
                      model estimates, not certified counts.
                    </p>
                  </div>

                  {(uploadError || cameraError || engineError) && (
                    <div
                      role="alert"
                      className="max-w-md rounded-xl bg-red-500/15 border border-red-400/40 px-4 py-2.5 text-xs text-red-200 flex items-center gap-2"
                    >
                      <AlertCircle
                        className="w-4 h-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{uploadError || cameraError || engineError}</span>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row flex-wrap justify-center gap-3 w-full">
                    <Button
                      type="button"
                      disabled={!isEngineReady}
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded-xl font-semibold h-11 px-6"
                    >
                      <Upload className="w-4 h-4 mr-2" aria-hidden="true" />
                      Upload snapshot
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={!isEngineReady}
                      onClick={startLiveCapture}
                      className="rounded-xl border-white/25 bg-white/10 text-white hover:bg-white/20 font-medium h-11 px-6"
                    >
                      <Camera className="w-4 h-4 mr-2" aria-hidden="true" />
                      Use device camera
                    </Button>
                    {engineError && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={initializeEngine}
                        className="rounded-xl border-amber-400/50 text-amber-200 hover:bg-amber-500/20 h-11 px-5"
                      >
                        Retry Engine
                      </Button>
                    )}
                  </div>
                </div>
              ) : isCameraActive ? (
                <div className="relative flex-1 min-h-[320px] h-[clamp(20rem,56dvh,32rem)] sm:min-h-[460px] lg:min-h-[500px] bg-black">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute bottom-4 inset-x-4 flex justify-center gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={stopCameraStream}
                      className="rounded-xl bg-black/70 border-white/25 text-white hover:bg-black"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      onClick={takeCameraSnapshot}
                      className="rounded-xl font-semibold px-6"
                    >
                      <Camera className="w-4 h-4 mr-2" aria-hidden="true" />
                      Capture Snapshot
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="relative flex-1 min-h-[320px] h-[clamp(20rem,56dvh,32rem)] sm:min-h-[460px] lg:min-h-[500px] bg-black">
                  <div className="absolute inset-0 overflow-auto">
                    <div
                      className="relative"
                      style={{
                        width: zoom * 100 + "%",
                        height: zoom * 100 + "%",
                      }}
                    >
                      <img
                        src={imagePreview!}
                        alt="Crowd analysis input"
                        className="absolute inset-0 w-full h-full object-contain"
                      />

                      {isAnalyzing && (
                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-30">
                          <div className="rounded-2xl bg-slate-950/90 border border-white/15 px-6 py-5 flex flex-col items-center gap-3">
                            <div className="w-8 h-8 border-2 border-white/80 border-t-transparent rounded-full animate-spin" />
                            <span
                              role="status"
                              className="text-xs font-medium text-slate-200"
                            >
                              {progress}
                            </span>
                          </div>
                        </div>
                      )}

                      {showResults && (
                        <svg
                          aria-hidden="true"
                          className="absolute inset-0 w-full h-full pointer-events-none z-20"
                          viewBox={`0 0 ${scan.width} ${scan.height}`}
                          preserveAspectRatio="xMidYMid meet"
                        >
                          {detailLevel === "Detailed" &&
                            analysisResults.detectedObjects.map((d, i) => (
                              <rect
                                key={`raw-${i}`}
                                x={d.bbox[0]}
                                y={d.bbox[1]}
                                width={d.bbox[2]}
                                height={d.bbox[3]}
                                fill="none"
                                stroke="rgba(96,165,250,0.35)"
                                strokeWidth="1"
                                strokeDasharray="3 3"
                              />
                            ))}

                          {detailLevel === "Technical" &&
                            analysisResults.mergedObjects.map((d, i) => (
                              <rect
                                key={`merged-${i}`}
                                x={d.bbox[0]}
                                y={d.bbox[1]}
                                width={d.bbox[2]}
                                height={d.bbox[3]}
                                fill="none"
                                stroke="rgba(59,130,246,0.55)"
                                strokeWidth="1.5"
                              />
                            ))}

                          {analysisResults.finalObjects.map((d, i) => (
                            <g key={`final-${i}`}>
                              <rect
                                x={d.bbox[0]}
                                y={d.bbox[1]}
                                width={d.bbox[2]}
                                height={d.bbox[3]}
                                fill="rgba(59,130,246,0.12)"
                                stroke="#3b82f6"
                                strokeWidth="1.3"
                                vectorEffect="non-scaling-stroke"
                              />
                              <circle
                                cx={d.bbox[0] + d.bbox[2] / 2}
                                cy={d.bbox[1] + d.bbox[3] / 2}
                                r={Math.min(d.bbox[2], d.bbox[3]) * 0.12}
                                fill="#60a5fa"
                              />
                            </g>
                          ))}
                        </svg>
                      )}
                    </div>
                  </div>
                  <div className="absolute top-3 right-3 z-30 flex gap-2">
                    {showResults && (
                      <Button
                        type="button"
                        size="sm"
                        className="rounded-xl bg-black/70 text-white hover:bg-black"
                        onClick={() => setZoom((z) => (z === 4 ? 1 : z * 2))}
                      >
                        Zoom {zoom === 4 ? 1 : zoom * 2}×
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={clearAnalysis}
                      disabled={saving}
                      className="rounded-xl bg-black/70 border-white/25 text-white hover:bg-black text-xs"
                    >
                      <X className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
                      Clear
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Results Panel: Alongside on Desktop, Below on Mobile */}
          <div className="xl:col-span-4 space-y-4">
            <div className="liquid-glass-dense rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap gap-2 items-center justify-between">
                <h3 className="font-bold text-base flex items-center gap-2">
                  <Users
                    className="w-4 h-4 text-foreground"
                    aria-hidden="true"
                  />
                  Estimated Results
                </h3>
                <Badge variant="outline" className="text-[11px]">
                  {analysisResults.countType}
                </Badge>
              </div>

              {showResults && analysisResults.totalCount === 0 ? (
                <div className="p-4 rounded-2xl border border-border bg-muted/50 text-xs space-y-1">
                  <div className="font-semibold">
                    No people detected (0 estimate)
                  </div>
                  <p className="text-muted-foreground">
                    Try a clearer photo with visible subjects or better
                    lighting.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 tabular-data">
                  <div className="p-3 sm:p-4 rounded-2xl border border-border bg-background/65">
                    <div className="text-xs text-muted-foreground">
                      Estimated Headcount
                    </div>
                    <div className="text-2xl sm:text-3xl font-bold mt-1">
                      {showResults ? analysisResults.totalCount : "—"}
                    </div>
                  </div>
                  <div className="p-3 sm:p-4 rounded-2xl border border-border bg-background/65">
                    <div className="text-xs text-muted-foreground">
                      Mean detection score
                    </div>
                    <div className="text-2xl sm:text-3xl font-bold mt-1">
                      {showResults ? `${analysisResults.confidence}%` : "—"}
                    </div>
                  </div>
                </div>
              )}

              <details className="space-y-3"><summary className="cursor-pointer py-2 text-sm font-semibold">Detection settings &amp; breakdown</summary>
              {showResults && (
                <div className="space-y-2 text-sm">
                  <label
                    htmlFor="min-score"
                    className="flex justify-between font-semibold"
                  >
                    Minimum detection score{" "}
                    <span>{Math.round(threshold * 100)}%</span>
                  </label>
                  <input
                    className="w-full accent-orange-500"
                    type="range"
                    id="min-score"
                    min=".15"
                    max=".85"
                    step=".05"
                    value={threshold}
                    disabled={saving}
                    onChange={(e) => setThreshold(+e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Lower to include more possible heads. Raise to remove false
                    detections. Scores describe detections, not count accuracy.
                    Hidden heads may be missed.
                  </p>
                </div>
              )}
              <div className="p-4 rounded-2xl border border-border bg-background/50 space-y-2 text-xs tabular-data">
                <div className="font-semibold text-muted-foreground text-[11px]">
                  Pipeline Breakdown
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Head candidates</span>
                  <span className="font-semibold">
                    {analysisResults.detectedObjects.length}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">
                    After duplicate removal
                  </span>
                  <span className="font-semibold">
                    {analysisResults.mergedObjects.length}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Above threshold</span>
                  <span className="font-semibold">
                    {analysisResults.finalObjects.length}
                  </span>
                </div>
              </div>

              </details>
              {showResults && (
                <form
                  className="grid gap-3 text-sm"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (new Date(captured).getTime() > Date.now()) {
                      toast.error("Capture time must be in the past.");
                      return;
                    }
                    setSaving(true);
                    try {
                      await publish({
                        zone,
                        captured_at: new Date(captured).toISOString(),
                        people: analysisResults.totalCount,
                      });
                      toast.success("Zone updated");
                      navigateToSection("admin-overview");
                    } catch (error) {
                      toast.error(
                        error instanceof Error
                          ? error.message
                          : "Unable to save.",
                      );
                    } finally {
                      setSaving(false);
                    }
                  }}
                >
                  <label>
                    Zone
                    <select
                      className="block w-full rounded-xl p-3 bg-background"
                      value={zone}
                      required
                      onChange={(e) => setZone(e.target.value)}
                    >
                      <option value="">Select one zone</option>
                      {zones
                        .filter(
                          (z) => !["washrooms", "parking-north"].includes(z.id),
                        )
                        .map((z) => (
                          <option key={z.id} value={z.id}>
                            {z.place}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label>
                    Capture time (local)
                    <input
                      type="datetime-local"
                      required
                      step="1"
                      className="block w-full max-w-full min-w-0 rounded-xl p-3 bg-background"
                      value={captured}
                      onChange={(e) => setCaptured(e.target.value)}
                    />
                  </label>
                  <p>
                    Confirm the full zone is visible. This replaces its last
                    estimate. Only the count and review details are saved.
                  </p>
                  <Button disabled={saving || !captured}>
                    Confirm {analysisResults.totalCount} people and update
                  </Button>
                </form>
              )}
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={
                    !imagePreview || !isEngineReady || isAnalyzing || saving
                  }
                  onClick={() => {
                    if (!imagePreview) return;
                    if (sourceRef.current) analyzeImage(sourceRef.current);
                  }}
                  className="flex-1 rounded-xl text-xs font-semibold"
                >
                  <ScanLine className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
                  Re-scan
                </Button>
                <Button
                  type="button"
                  disabled={!showResults}
                  onClick={handleExportReport}
                  className="flex-1 rounded-xl text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
                  Export JSON
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CrowdPredictionSection;
