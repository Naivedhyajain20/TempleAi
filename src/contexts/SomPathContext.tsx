import { toast } from "sonner";
import { useLiveUpdates } from "./useLiveUpdates";
import { useRouter } from "next/router";
import { useVisitQueue } from "./useVisitQueue";
import type { SiteLanguage } from "@/lib/i18n";
import { api } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";

export type PortalMode = "landing" | "user" | "admin";

export type SectionId =
  | "staff-map"
  | "home"
  | "problems"
  | "crowd-prediction"
  | "queue-management"
  | "emergency-alerts"
  | "traffic-management"
  | "tech-stack"
  | "temple-map"
  | "special-assistance"
  | "mobile-app"
  | "contact"
  | "admin-overview";

export const ALL_SECTION_IDS: SectionId[] = [
  "staff-map",
  "home",
  "problems",
  "crowd-prediction",
  "queue-management",
  "emergency-alerts",
  "traffic-management",
  "tech-stack",
  "temple-map",
  "special-assistance",
  "mobile-app",
  "contact",
  "admin-overview",
];

export interface SomPathUser {
  id: string;
  name: string;
  username?: string;
  phone?: string;
  role: "devotee" | "admin";
  demo?: boolean;
  authMethod: "username" | "phone";
}

export interface ActiveQueueSummary {
  number: number;
  label: string;
  stage: "waiting" | "called" | "served";
  waitMinutes: number;
}

interface SomPathContextValue {
  portalMode: PortalMode;
  setPortalMode: (mode: PortalMode) => void;
  activeSection: SectionId;
  navigateToSection: (
    section: string,
    options?: { facilityId?: string; forcePortal?: PortalMode },
  ) => void;
  selectedFacilityId: string | null;
  setSelectedFacilityId: (id: string | null) => void;
  language: SiteLanguage;
  setLanguage: (lang: SiteLanguage) => void;
  activeQueueSummary: ActiveQueueSummary | null;
  queue: ReturnType<typeof useVisitQueue>;
  connection: ReturnType<typeof useLiveUpdates>;

  user: SomPathUser | null;
  isAuthLoading: boolean;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  signInStaff: (
    username: string,
    password: string,
  ) => Promise<{ error?: string }>;
  requestPhoneOtp: (
    phone: string,
  ) => Promise<{ error?: string; demoCode?: string }>;
  signInDemo: (phone: string, token: string) => Promise<{ error?: string }>;
  verifyPhoneOtp: (
    phone: string,
    token: string,
    name?: string,
  ) => Promise<{ error?: string }>;
  enterUserPortal: (section?: SectionId) => void;
  enterAdminPortal: (section?: SectionId) => void;
  signOut: () => Promise<void>;
}

function clearOfflinePass() {
  try {
    localStorage.removeItem("sompath.offline");
  } catch {
    /* Storage disabled */
  }
}

const isSectionId = (value: string): value is SectionId =>
  ALL_SECTION_IDS.includes(value as SectionId);

const ADMIN_DEFAULT_SECTIONS: SectionId[] = [
  "staff-map",
  "admin-overview",
  "emergency-alerts",
  "crowd-prediction",
];

const SomPathContext = createContext<SomPathContextValue | null>(null);

export const SomPathProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const { pathname, asPath, push } = useRouter();
  const navigate = useCallback(
    (path: string) => {
      void push(path, undefined, { scroll: false });
    },
    [push],
  );
  const [id, setId] = useState("");
  useEffect(() => {
    const sync = () => setId(window.location.hash.slice(1));
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [asPath]);
  const activeSection = isSectionId(id)
    ? id
    : pathname === "/admin"
      ? "admin-overview"
      : "queue-management";
  const portalMode: PortalMode = ADMIN_DEFAULT_SECTIONS.includes(activeSection)
    ? "admin"
    : isSectionId(id)
      ? "user"
      : "landing";
  const [selectedFacilityId, setSelectedFacilityId] = useState<string | null>(
    null,
  );
  const [language, setLanguageState] = useState<SiteLanguage>(0);
  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem("sompath.lang.v1"));
      if (saved === 1 || saved === 2) setLanguageState(saved);
    } catch {
      /* Storage is optional. */
    }
  }, []);
  useEffect(() => {
    document.documentElement.lang = ["en", "hi", "gu"][language];
  }, [language]);
  const setLanguage = useCallback((lang: SiteLanguage) => {
    setLanguageState(lang);
    try {
      localStorage.setItem("sompath.lang.v1", String(lang));
    } catch {
      // Ignore storage errors
    }
  }, []);
  const [user, setUser] = useState<SomPathUser | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const cache = useQueryClient();
  const connection = useLiveUpdates(user?.id);
  const queue = useVisitQueue(user?.id, connection === "live");
  const sessionVersion = React.useRef(0);
  useEffect(() => {
    if (!queue.sessionChanged) return;
    let active = true;
    const version = sessionVersion.current;
    api<SomPathUser | null>("me")
      .then((value) => {
        if (active && sessionVersion.current === version) {
          if (user) {
            cache.clear();
            clearOfflinePass();
          }
          setUser(value);
        }
      })
      .catch(() => {
        /* Retry when the next queue snapshot arrives. */
      });
    return () => {
      active = false;
    };
  }, [cache, queue.sessionChanged, queue.updatedAt, user]);
  const activeQueueSummary = queue.summary;
  const navigateToSection = useCallback(
    (
      section: string,
      options?: { facilityId?: string; forcePortal?: PortalMode },
    ) => {
      const target = isSectionId(section) ? section : "queue-management";
      if (options?.facilityId) setSelectedFacilityId(options.facilityId);
      navigate(
        (ADMIN_DEFAULT_SECTIONS.includes(target) ? "/admin" : "/") +
          "#" +
          target,
      );
      window.scrollTo(0, 0);
    },
    [navigate],
  );
  const enterUserPortal = (section: SectionId = "queue-management") =>
    navigateToSection(section);
  const enterAdminPortal = (section: SectionId = "admin-overview") =>
    navigateToSection(section);
  const setPortalMode = (mode: PortalMode) => {
    if (mode === "landing") {
      navigate("/");
      window.scrollTo(0, 0);
    } else if (mode === "admin") enterAdminPortal();
    else enterUserPortal();
  };

  async function authenticate(
    path: string,
    body: object,
  ): Promise<{ error?: string; demoCode?: string }> {
    setIsAuthLoading(true);
    try {
      if (path === "otp") return await api<{ demoCode: string }>(path, body);
      sessionVersion.current++;
      const next = await api<SomPathUser>(path, body);
      clearOfflinePass();
      cache.clear();
      setUser(next);
      setAuthModalOpen(false);
      if (next.role !== "admin" && portalMode === "landing") enterUserPortal();
      return {};
    } catch (e) {
      return { error: e instanceof Error ? e.message : "Sign in unavailable" };
    } finally {
      setIsAuthLoading(false);
    }
  }
  const requestPhoneOtp = (phone: string) => authenticate("otp", { phone });
  const verifyPhoneOtp = (phone: string, token: string, name?: string) =>
    authenticate("verify", { phone, token, name });
  const signInStaff = (username: string, password: string) =>
    authenticate("admin", { username, password });
  async function signOut() {
    sessionVersion.current++;
    clearOfflinePass();
    try {
      await api("logout");
    } catch {
      toast.error("Could not sign out. Reconnect and try again.");
      return;
    }
    cache.clear();
    setUser(null);
    setPortalMode("landing");
  }
  return (
    <SomPathContext.Provider
      value={{
        portalMode,
        setPortalMode,
        activeSection,
        navigateToSection,
        selectedFacilityId,
        setSelectedFacilityId,
        language,
        setLanguage,
        activeQueueSummary,
        queue,
        connection,

        user,
        isAuthLoading,
        authModalOpen,
        setAuthModalOpen,
        signInStaff,

        requestPhoneOtp,
        signInDemo: (phone, token) => authenticate("demo", { phone, token }),
        verifyPhoneOtp,
        enterUserPortal,
        enterAdminPortal,
        signOut,
      }}
    >
      {children}
    </SomPathContext.Provider>
  );
};

export const useSomPath = () => {
  const ctx = useContext(SomPathContext);
  if (!ctx) throw new Error("useSomPath must be used inside SomPathProvider");
  return ctx;
};
