import { useState, useRef, useEffect } from "react";
import { Upload, Camera, ScanLine, Users, Download } from "lucide-react";
import { Switcher, VisitPage } from "../VisitPage";
import sample from "@/assets/ai-prediction.jpg";
import { toast } from "sonner";
import { pipeline, env } from "@xenova/transformers";

interface Detection {
  bbox: [number, number, number, number];
  class: string;
  score: number;
  source?: string;
}

const CrowdDensityAnalyzer = () => {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isEngineReady, setIsEngineReady] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [detailLevel, setDetailLevel] = useState<
    "Summary" | "Detailed" | "Technical"
  >("Summary");

  const [analysisResults, setAnalysisResults] = useState({
    totalCount: 0,
    confidence: 0,
    density: "Low" as "Low" | "Medium" | "High",
    riskLevel: "Safe" as "Safe" | "Moderate" | "High",
    detectedObjects: [] as Detection[],
    mergedObjects: [] as Detection[],
    finalObjects: [] as Detection[],
    analysisMode: "Real-time" as "Real-time" | "Statistical",
    countType: "Direct Count" as "Direct Count" | "Estimated Count",
    errorMessage: null as string | null,
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const modelRef = useRef<any>(null);
  const isMountedRef = useRef(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [issue, setIssue] = useState("");
  const [boxes, setBoxes] = useState(true);
  const [densityOverlay, setDensityOverlay] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);
  const cameraRequest = useRef(0);
  const imageRef = useRef<HTMLImageElement>(null);
  const uploadUrl = useRef("");
  const initializeEngine = async () => {
    try {
      setIsEngineReady(false);
      setAnalysisResults((prev) => ({ ...prev, errorMessage: null }));

      // Configure transformers.js for browser environment
      env.allowLocalModels = false;
      env.useBrowserCache = true;

      // Load Lightweight YOLO Transformer (YOLOS-Tiny)
      const detector = await pipeline("object-detection", "Xenova/yolos-tiny");

      if (!isMountedRef.current) { await detector.dispose(); return; }
      modelRef.current = detector;
      setIsEngineReady(true);
      console.log("Lightweight YOLO Engine (Grid-Scanning Ready) initialized successfully");
    } catch (err) {
      if (!isMountedRef.current) return;
      setIsEngineReady(false);
      setAnalysisResults((prev) => ({
        ...prev,
        errorMessage: "Engine Load Error",
      }));
      toast.error("Unable to load detection engine. Please try refreshing.");
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    initializeEngine();
    return () => {
      isMountedRef.current = false;
      cameraRequest.current++;
      streamRef.current?.getTracks().forEach(track=>track.stop());
      URL.revokeObjectURL(uploadUrl.current);
      void modelRef.current?.dispose();
    };
  }, []);

  const calculateBoxOverlap = (bbox1: number[], bbox2: number[]) => {
    const [x1, y1, w1, h1] = bbox1;
    const [x2, y2, w2, h2] = bbox2;
    const x_overlap = Math.max(
      0,
      Math.min(x1 + w1, x2 + w2) - Math.max(x1, x2),
    );
    const y_overlap = Math.max(
      0,
      Math.min(y1 + h1, y2 + h2) - Math.max(y1, y2),
    );
    const overlap_area = x_overlap * y_overlap;
    const area1 = w1 * h1;
    const area2 = w2 * h2;
    const union = area1 + area2 - overlap_area;
    return union > 0 ? overlap_area / union : 0;
  };

  const removeRedundantBoxes = (
    detections: Detection[],
    overlapThreshold = 0.45,
  ) => {
    const sorted = [...detections].sort((a, b) => b.score - a.score);
    const selected: Detection[] = [];
    const active = new Array(sorted.length).fill(true);

    for (let i = 0; i < sorted.length; i++) {
      if (active[i]) {
        selected.push(sorted[i]);
        for (let j = i + 1; j < sorted.length; j++) {
          if (active[j]) {
            const overlap = calculateBoxOverlap(sorted[i].bbox, sorted[j].bbox);
            if (overlap > overlapThreshold) active[j] = false;
          }
        }
      }
    }
    return selected;
  };

  const normalizeBox = (
    bbox: [number, number, number, number],
    width: number,
    height: number,
  ): [number, number, number, number] => {
    const [x, y, w, h] = bbox;
    const nx = Math.max(0, x);
    const ny = Math.max(0, y);
    const nw = Math.max(0, Math.min(w, width - nx));
    const nh = Math.max(0, Math.min(h, height - ny));
    return [nx, ny, nw, nh];
  };

  const detectPeople = async (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    detector: any,
    canvas: HTMLCanvasElement,
    source: string,
    minConfidence = 0.15,
  ) => {
    // Transformers.js takes an image URL or image data
    const imageUrl = canvas.toDataURL("image/jpeg");
    const output = await detector(imageUrl, { threshold: minConfidence, percentage: false });

    // Output format: [{ score, label, box: { xmin, ymin, xmax, ymax } }]
    return output
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .filter((d: any) => d.label === "person")
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .map((d: any) => {
        const { xmin, ymin, xmax, ymax } = d.box;
        return {
          bbox: [xmin, ymin, xmax - xmin, ymax - ymin],
          class: "person",
          score: d.score,
          source,
        };
      }) as Detection[];
  };

  const fuseDetections = (detections: Detection[], overlapThreshold = 0.55) => {
    if (!detections.length) return [];

    const sorted = [...detections].sort((a, b) => b.score - a.score);
    const clusters: Detection[][] = [];

    for (const detection of sorted) {
      let targetCluster: Detection[] | null = null;
      let bestOverlap = 0;

      for (const cluster of clusters) {
        const clusterHead = cluster[0];
        const overlap = calculateBoxOverlap(clusterHead.bbox, detection.bbox);
        if (overlap > overlapThreshold && overlap > bestOverlap) {
          bestOverlap = overlap;
          targetCluster = cluster;
        }
      }

      if (!targetCluster) {
        clusters.push([detection]);
      } else {
        targetCluster.push(detection);
      }
    }

    return clusters.map((cluster) => {
      const totalScore = cluster.reduce((acc, d) => acc + d.score, 0) || 1;
      const fusedBox: [number, number, number, number] = [0, 0, 0, 0];

      cluster.forEach((d) => {
        fusedBox[0] += d.bbox[0] * d.score;
        fusedBox[1] += d.bbox[1] * d.score;
        fusedBox[2] += d.bbox[2] * d.score;
        fusedBox[3] += d.bbox[3] * d.score;
      });

      fusedBox[0] /= totalScore;
      fusedBox[1] /= totalScore;
      fusedBox[2] /= totalScore;
      fusedBox[3] /= totalScore;

      const maxScore = Math.max(...cluster.map((d) => d.score));
      const strengthBoost = Math.min(0.12, (cluster.length - 1) * 0.03);

      return {
        bbox: fusedBox,
        class: "person",
        score: Math.min(0.98, maxScore + strengthBoost),
        source: "Merged",
      } as Detection;
    });
  };

  const calculateIntersection = (a: number[], b: number[]) => {
    const [ax, ay, aw, ah] = a;
    const [bx, by, bw, bh] = b;
    const ix = Math.max(0, Math.min(ax + aw, bx + bw) - Math.max(ax, bx));
    const iy = Math.max(0, Math.min(ay + ah, by + bh) - Math.max(ay, by));
    return ix * iy;
  };

  const filterContainedBoxes = (detections: Detection[], threshold = 0.72) => {
    const sorted = [...detections].sort((a, b) => b.score - a.score);
    const kept: Detection[] = [];

    for (const candidate of sorted) {
      const shouldRemove = kept.some((picked) => {
        const overlapArea = calculateIntersection(candidate.bbox, picked.bbox);
        const candidateArea = candidate.bbox[2] * candidate.bbox[3];
        const pickedArea = picked.bbox[2] * picked.bbox[3];
        const smallerArea = Math.max(1, Math.min(candidateArea, pickedArea));
        const containment = overlapArea / smallerArea;
        return containment > threshold;
      });

      if (!shouldRemove) kept.push(candidate);
    }

    return kept;
  };

  const deduplicateByCenter = (
    detections: Detection[],
    centerThreshold = 0.18,
  ) => {
    const sorted = [...detections].sort((a, b) => b.score - a.score);
    const selected: Detection[] = [];

    for (const d of sorted) {
      const [x, y, w, h] = d.bbox;
      const cx = x + w / 2;
      const cy = y + h / 2;
      const diagonal = Math.sqrt(w * w + h * h);

      const hasNearDuplicate = selected.some((s) => {
        const [sx, sy, sw, sh] = s.bbox;
        const scx = sx + sw / 2;
        const scy = sy + sh / 2;
        const distance = Math.hypot(cx - scx, cy - scy);
        const normalizedDist =
          distance /
          Math.max(1, Math.min(diagonal, Math.sqrt(sw * sw + sh * sh)));
        return normalizedDist < centerThreshold;
      });

      if (!hasNearDuplicate) selected.push(d);
    }

    return selected;
  };

  const analyzeImage = async (
    imageElement: HTMLImageElement | HTMLVideoElement,
  ) => {
    if (!modelRef.current) {
      toast.error("Detection engine is not ready");
      return;
    }
    if (!canvasRef.current) return;
    setIsAnalyzing(true);
    setShowResults(false);

    try {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) throw new Error("Canvas unavailable");

      const w =
        imageElement instanceof HTMLVideoElement
          ? imageElement.videoWidth
          : imageElement.naturalWidth || imageElement.width;
      const h =
        imageElement instanceof HTMLVideoElement
          ? imageElement.videoHeight
          : imageElement.naturalHeight || imageElement.height;
      if (!w || !h) {
        toast.error("Invalid image source");
        setIsAnalyzing(false);
        return;
      }

      // Grid-Scanning Pipeline (SAHI) Architecture
      const detectionScale = 640 / w;
      canvas.width = 640;
      canvas.height = h * detectionScale;
      ctx.drawImage(imageElement, 0, 0, canvas.width, canvas.height);

      // Phase 1: Global Scan (Lightweight YOLO Transformer)
      const baseDetections = await detectPeople(
        modelRef.current,
        canvas,
        "Global",
        0.15,
      );
      const allDetections: Detection[] = [...baseDetections];

      // Removed Grid-Scanning Pipeline because YOLOS natively handles the density
      // and multiple passes cause severe latency and duplicate box issues in simple scenes.

      // Phase 3: Smart Stitching (Non-Maximum Suppression)
      const normalizedDetections = allDetections
        .map((d) => ({
          ...d,
          bbox: normalizeBox(d.bbox, canvas.width, canvas.height),
        }))
        .filter((d) => d.bbox[2] > 0 && d.bbox[3] > 0);

      // NMS to remove duplicates caused by overlapping grids
      const fusedDetections = fuseDetections(normalizedDetections, 0.45);
      const cleanedDetections = removeRedundantBoxes(
        fusedDetections,
        0.35,
      );
      const filteredDetections = filterContainedBoxes(
        cleanedDetections,
        0.6,
      );
      const finalDetections = deduplicateByCenter(
        filteredDetections,
        0.15,
      );

      // Final validation filtering
      const validatedDetections = finalDetections.filter((d) => {
        const [x, y, bw, bh] = d.bbox;
        const aspectRatio = bw / bh;
        return d.score > 0.2 && aspectRatio > 0.1 && aspectRatio < 2.5 && bw >= 4 && bh >= 8;
      });

      // Determine count and analysis mode
      let finalCount = validatedDetections.length;
      let mode: "Real-time" | "Statistical" = "Real-time";
      let countType: "Direct Count" | "Estimated Count" = "Direct Count";

      if (finalCount > 30) {
        mode = "Statistical";
        countType = "Estimated Count";
        const hiddenCount =
          normalizedDetections.length - filteredDetections.length;
        finalCount += Math.round(hiddenCount * 0.25);
      }

      const avgConfidence =
        validatedDetections.length > 0
          ? Math.round(
            (validatedDetections.reduce((acc, d) => acc + d.score, 0) /
              validatedDetections.length) *
            100,
          )
          : 0;

      let riskStatus: "Safe" | "Moderate" | "High" = "Safe";
      if (finalCount > 40) riskStatus = "High";
      else if (finalCount >= 20) riskStatus = "Moderate";

      if (!isMountedRef.current) return;
      setAnalysisResults({
        totalCount: finalCount,
        confidence: avgConfidence,
        density: finalCount > 40 ? "High" : finalCount > 20 ? "Medium" : "Low",
        riskLevel: riskStatus,
        detectedObjects: normalizedDetections,
        mergedObjects: filteredDetections,
        finalObjects: validatedDetections,
        analysisMode: mode,
        countType: countType,
        errorMessage: null,
      });

      setIsAnalyzing(false);
      setShowResults(true);
    } catch (err) {
      if (!isMountedRef.current) return;
      setIssue("Analysis failed. Try a different image or run the analysis again.");
      setIsAnalyzing(false);
    }
  };

  function stopCamera() {
    cameraRequest.current++;
    streamRef.current?.getTracks().forEach(track=>track.stop());
    streamRef.current=null;
    setIsCameraActive(false);setCameraReady(false);
  }
  async function startCamera() {
    const request=++cameraRequest.current;
    setIssue("");setIsCameraActive(true);
    try {
      const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}});
      if(request!==cameraRequest.current || !isMountedRef.current) {
        stream.getTracks().forEach(track=>track.stop());return;
      }
      streamRef.current=stream;
      if(videoRef.current)videoRef.current.srcObject=stream;
    } catch {
      if(request===cameraRequest.current){stopCamera();setIssue("Camera unavailable. Allow camera access or choose an image.");}
    }
  }
  function choose(source:string|null) {
    stopCamera();setShowResults(false);setIssue("");setImagePreview(source);
    if(uploadUrl.current!==source){URL.revokeObjectURL(uploadUrl.current);uploadUrl.current="";}
  }
  function capture() {
    const video=videoRef.current;
    if(!video?.videoWidth)return;
    const frame=document.createElement("canvas");
    frame.width=video.videoWidth;frame.height=video.videoHeight;
    frame.getContext("2d")?.drawImage(video,0,0);
    choose(frame.toDataURL("image/jpeg"));
  }
  function download() {
    const link=document.createElement("a");
    link.href=URL.createObjectURL(new Blob([JSON.stringify(analysisResults,null,2)],{type:"application/json"}));
    link.download="sompath-crowd-estimate.json";link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }
  const result=analysisResults;
  return <VisitPage id="crowd-detection" icon={ScanLine} title="Analyse a crowd image" description="Choose a photo or capture a frame. Person counts and density are browser-based estimates.">
    <div className="visit-grid"><section><div className="bg-slate-950 text-slate-100 rounded-2xl overflow-hidden flex items-center justify-center min-h-[300px]">
      <canvas ref={canvasRef} hidden/>
      {isCameraActive?<video autoPlay muted playsInline ref={videoRef} onLoadedData={()=>setCameraReady(true)} className="max-h-[62vh]"/>:imagePreview?
        <div className="relative"><img ref={imageRef} src={imagePreview} alt="Image selected for crowd analysis" className="block max-h-[62vh] w-auto" onError={()=>{choose(null);setIssue("This image could not be opened. Choose a JPEG, PNG or WebP image.")}}/>
        {showResults && (boxes||densityOverlay) && result.finalObjects.map((d,i)=>{
          const [x,y,w,h]=d.bbox, canvas=canvasRef.current!;
          return <span key={i} aria-hidden="true" className="absolute pointer-events-none" style={{left:x/canvas.width*100+"%",top:y/canvas.height*100+"%",width:w/canvas.width*100+"%",height:h/canvas.height*100+"%",border:boxes?"2px solid #54afff":undefined,background:densityOverlay?"radial-gradient(#53aaff80, transparent 80%)":undefined}}/>;
        })}</div>:<div className="text-center p-6"><ScanLine className="mx-auto mb-3" size={34}/><h2>Choose a crowd image</h2><p>Upload a photo or try the temple sample.</p></div>}</div>
      <input ref={fileInputRef} hidden type="file" accept="image/*" aria-label="Upload image" onChange={e=>{
        const f=e.target.files?.[0];e.target.value="";
        if(!f)return;
        if(!f.type.startsWith("image/")){setIssue("Choose an image file.");return}
        const url=URL.createObjectURL(f);choose(url);uploadUrl.current=url;
      }}/>
      <div className="visit-tools mt-3">{isCameraActive?<><button className="visit-action" onClick={capture} disabled={!cameraReady}>Capture frame</button><button className="visit-link" onClick={stopCamera}>Stop camera</button></>:<>
      <button className="visit-link" disabled={isAnalyzing} onClick={()=>fileInputRef.current?.click()}><Upload size={17}/>Upload image</button>
      <button className="visit-link" disabled={isAnalyzing} onClick={startCamera}><Camera size={17}/>Camera</button>
      <button className="visit-link" disabled={isAnalyzing} onClick={()=>choose(sample)}>Use sample photo</button>{imagePreview && <button className="visit-link" disabled={isAnalyzing} onClick={()=>choose(null)}>Clear image</button>}</>}</div>
      {issue && <p role="alert">{issue}</p>}</section>
      <aside className="visit-panel"><Users/><h2 className="mt-2">Analysis results</h2>
      <p role="status" className="visit-note mb-4">{result.errorMessage?"Detector could not load. Check your connection and retry.":isAnalyzing?"Analysing the image…":!isEngineReady?"Loading the detector…":showResults?"Analysis complete.":"Detector ready."}</p>
      {result.errorMessage && <button className="visit-link" onClick={initializeEngine}>Retry detector</button>}
      <button className="visit-action" disabled={!isEngineReady||!imagePreview||isAnalyzing||isCameraActive} onClick={()=>{if(imageRef.current){setIssue("");void analyzeImage(imageRef.current)}}}><ScanLine size={18}/>Analyse image</button>
      {showResults && <div className="visit-stack mt-5"><Switcher choices={["Summary","Detailed","Technical"]} value={detailLevel} onChange={v=>setDetailLevel(v as typeof detailLevel)}/>
      <div><div className="visit-number">{result.totalCount}</div><p>Estimated people · {result.countType}</p></div>
      {!result.totalCount && <p>No people detected. Try a clearer or closer image.</p>}
      {detailLevel!=="Summary" && <p>Density: {result.density} · Average confidence: {result.confidence}%</p>}
      {detailLevel==="Technical" && <p>{result.analysisMode} mode · {result.detectedObjects.length} raw detections · {result.finalObjects.length} retained boxes.</p>}
      <div className="visit-tools"><button className="visit-link" aria-pressed={boxes} onClick={()=>setBoxes(!boxes)}>{boxes?"Hide":"Show"} boxes</button><button className="visit-link" aria-pressed={densityOverlay} onClick={()=>setDensityOverlay(!densityOverlay)}>{densityOverlay?"Hide":"Show"} density</button></div>
      <button className="visit-link" onClick={download}><Download size={18}/>Download estimate</button></div>}</aside></div>
  </VisitPage>;
};
export default CrowdDensityAnalyzer;
