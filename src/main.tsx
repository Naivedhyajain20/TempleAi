import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import 'leaflet/dist/leaflet.css';

createRoot(document.getElementById("root")!).render(<App />);

if(import.meta.env.PROD && "serviceWorker" in navigator)
 navigator.serviceWorker.register("/sw.js").catch(()=>console.warn("Offline pass support unavailable"))
