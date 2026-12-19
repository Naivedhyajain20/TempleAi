import type { AppProps } from "next/app";
import Head from "next/head";
import { useEffect, useState } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { SomPathProvider } from "@/contexts/SomPathContext";
import "@/index.css";
import "@/components/twin/viewer.css";
import "leaflet/dist/leaflet.css";

export default function App({ Component, pageProps }: AppProps) {
  const [client] = useState(() => new QueryClient());
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator)
      navigator.serviceWorker
        .register("/sw.js")
        .catch(() => console.warn("Offline pass support unavailable"));
  }, []);
  return (
    <MotionConfig reducedMotion="user">
      <Head>
        <title>SomPath — Smart Pilgrimage &amp; Temple Operations</title>
        <meta
          name="description"
          content="Manage temple crowds with AI, explore a 3D temple map and try the digital darshan queue."
        />
        <meta name="author" content="SomPath" />
        <meta property="og:title" content="SomPath — Smart Temple Management" />
        <meta
          property="og:description"
          content="AI crowd management for temples, darshan queues and a 3D campus map."
        />
        <meta property="og:type" content="website" />
        <link rel="icon" href="/sompath.svg" />
        <link rel="manifest" href="/manifest.webmanifest" />
        <meta name="theme-color" content="#402d24" />
      </Head>
      <QueryClientProvider client={client}>
        <TooltipProvider>
          <SomPathProvider>
            <Toaster />
            <Sonner />
            <Component {...pageProps} />
          </SomPathProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
}
