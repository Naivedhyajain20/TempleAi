import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Compass, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import Temple3D from "@/components/Temple3D";
import Footer from "@/components/Footer";
import { SPRING_GENTLE } from "@/lib/motion";

const NotFound = () => {
  const location = useRouter();

  const [path, setPath] = useState("");
  useEffect(() => {
    setPath(location.asPath.split(/[?#]/)[0]);
  }, [location.asPath]);

  return (
    <div className="relative flex flex-col min-h-dvh bg-background text-foreground overflow-x-hidden">
      <div className="fixed inset-0 z-0 opacity-35 pointer-events-none">
        <Temple3D variant="backdrop" />
      </div>
      <div className="fixed inset-0 z-0 pointer-events-none sompath-ambient-tint" />

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-16">
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={SPRING_GENTLE}
          className="liquid-glass-dense rounded-3xl p-8 sm:p-10 max-w-md w-full text-center space-y-5"
        >
          <div className="liquid-icon-tile mx-auto" aria-hidden="true">
            <Compass className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold text-primary tabular-data">
              404 · Route Not Found
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              This temple path isn’t on the map
            </h1>
            <p className="text-sm text-muted-foreground">
              The page <span className="font-mono text-foreground">{path}</span>{" "}
              does not exist. Return to the main SomPath companion to plan your
              visit.
            </p>
          </div>
          <Button asChild size="lg" className="w-full rounded-xl font-semibold">
            <Link href="/">
              <ArrowLeft className="w-4 h-4 mr-2" aria-hidden="true" />
              Back to Home
            </Link>
          </Button>
        </motion.div>
      </main>

      <div className="relative z-10">
        <Footer />
      </div>
    </div>
  );
};

export default NotFound;
