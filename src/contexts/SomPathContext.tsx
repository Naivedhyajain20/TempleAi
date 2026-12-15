import { useLocation, useNavigate } from "react-router-dom";
import { useVisitQueue } from "./useVisitQueue";
import type { User } from "@supabase/supabase-js";
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { supabase } from "@/integrations/supabase/client";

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
  email?: string;
  phone?: string;
  role: "devotee" | "admin";
  authMethod: "supabase-email" | "supabase-phone" | "demo-otp" | "guest";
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
  activeQueueSummary: ActiveQueueSummary | null;
  queue: ReturnType<typeof useVisitQueue>;
  openStaffDemo: () => void;
  user: SomPathUser | null;
  isAuthLoading: boolean;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  signInEmail: (email: string, password: string) => Promise<{ error?: string }>;
  signUpEmail: (
    name: string,
    email: string,
    password: string,
  ) => Promise<{ error?: string; needsConfirmation?: boolean }>;
  requestPhoneOtp: (
    phone: string,
  ) => Promise<{ error?: string; demoCode?: string }>;
  verifyPhoneOtp: (
    phone: string,
    token: string,
    name?: string,
  ) => Promise<{ error?: string }>;
  enterUserPortal: (section?: SectionId) => void;
  enterAdminPortal: (section?: SectionId) => void;
  signOut: () => Promise<void>;
}

const SESSION_STORAGE_KEY = "sompath_portal_session_v1";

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

  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const id = hash.slice(1);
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
  const [demoStaff, setDemoStaff] = useState(false);
  const [visitor, setUser] = useState<SomPathUser | null>(() => {
    const demoId =
      import.meta.env.DEV && sessionStorage.getItem("sompath.visitorDemo");
    return demoId
      ? { id: demoId, name: "Devotee", role: "devotee", authMethod: "demo-otp" }
      : null;
  });
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const user: SomPathUser | null =
    import.meta.env.DEV && demoStaff && portalMode === "admin"
      ? {
          id: "demo-staff",
          role: "admin",
          name: "Demo staff",
          authMethod: "guest",
        }
      : visitor;
  const queue = useVisitQueue(visitor?.id ?? "guest");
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

  function profile(account: User): SomPathUser {
    return {
      id: account.id,
      email: account.email,
      phone: account.phone,
      name:
        account.user_metadata?.full_name ||
        account.email?.split("@")[0] ||
        "Devotee",
      role: account.app_metadata?.role === "admin" ? "admin" : "devotee",
      authMethod: account.phone ? "supabase-phone" : "supabase-email",
    };
  }
  useEffect(() => {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    let generation = 0;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      const current = ++generation;
      if (!session) {
        if (event === "SIGNED_OUT") setUser(null);
        return;
      }
      supabase.auth
        .getUser(session.access_token)
        .then(({ data }) => {
          if (generation === current)
            setUser(data.user ? profile(data.user) : null);
        })
        .catch(() => {
          if (generation === current) setUser(null);
        });
    });
    return () => {
      generation++;
      data.subscription.unsubscribe();
    };
  }, []);
  const openStaffDemo = () => {
    if (import.meta.env.DEV) setDemoStaff(true);
  };
  function signedIn(account: User) {
    const next = profile(account);
    setUser(next);
    if (portalMode === "admin" && next.role !== "admin")
      return { error: "This account has no staff assignment." };
    if (portalMode !== "admin") enterUserPortal();
    return {};
  }
  async function authenticate<T>(
    action: () => Promise<T>,
  ): Promise<T | { error: string }> {
    setIsAuthLoading(true);
    try {
      return await action();
    } catch {
      return { error: "Sign-in service unavailable. Please try again later." };
    } finally {
      setIsAuthLoading(false);
    }
  }
  const signInEmail = (email: string, password: string) =>
    authenticate(async () => {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      return error ? { error: error.message } : signedIn(data.user);
    });
  const signUpEmail = (name: string, email: string, password: string) =>
    authenticate(async () => {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: name } },
      });
      if (error) return { error: error.message };
      if (!data.session) return { needsConfirmation: true };
      return signedIn(data.session.user);
    });
  const requestPhoneOtp = (phone: string) =>
    authenticate(async () => {
      if (import.meta.env.DEV && portalMode !== "admin")
        return { demoCode: "123456" };
      const { error } = await supabase.auth.signInWithOtp({
        phone,
        options: { shouldCreateUser: portalMode !== "admin" },
      });
      return error ? { error: error.message } : {};
    });
  const verifyPhoneOtp = (phone: string, token: string, name = "Devotee") =>
    authenticate(async () => {
      if (import.meta.env.DEV && portalMode !== "admin") {
        if (token !== "123456") return { error: "Incorrect demo code." };
        const id = "demo-" + crypto.randomUUID();
        sessionStorage.setItem("sompath.visitorDemo", id);
        setUser({ id, name, phone, role: "devotee", authMethod: "demo-otp" });
        enterUserPortal();
        return {};
      }
      const { data, error } = await supabase.auth.verifyOtp({
        phone,
        token,
        type: "sms",
      });
      return data.user
        ? signedIn(data.user)
        : { error: error?.message || "Verification failed." };
    });
  const signOut = async () => {
    setDemoStaff(false);
    setUser(null);
    sessionStorage.removeItem("sompath.visitorDemo");
    setPortalMode("landing");
    await supabase.auth.signOut({ scope: "local" });
  };

  return (
    <SomPathContext.Provider
      value={{
        portalMode,
        setPortalMode,
        activeSection,
        navigateToSection,
        selectedFacilityId,
        setSelectedFacilityId,
        activeQueueSummary,
        queue,
        openStaffDemo,
        user,
        isAuthLoading,
        authModalOpen,
        setAuthModalOpen,
        signInEmail,
        signUpEmail,
        requestPhoneOtp,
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
