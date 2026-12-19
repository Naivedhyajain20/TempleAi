import { demoPhones } from "@/lib/demoPhones.mjs";
import { useEffect, useId, useState, type FormEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSomPath } from "@/contexts/SomPathContext";
import { SECTION_TRANSITION } from "@/lib/motion";
import { toast } from "sonner";

interface AuthFormProps {
  staff?: boolean;
  onAuthenticated?: () => void;
}

function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.length === 12 && digits.startsWith("91")
    ? digits.slice(2)
    : digits;
}

export default function AuthForm({
  onAuthenticated,
  staff = false,
}: AuthFormProps) {
  const {
    language,
    signInStaff,
    requestPhoneOtp,
    verifyPhoneOtp,
    signInDemo,
    isAuthLoading,
  } = useSomPath();
  const id = useId();
  const [username, setUsername] = useState("");
  const [phoneDigits, setPhoneDigits] = useState("");
  const [verify, setVerify] = useState(false);
  const [credential, setCredential] = useState("");
  const [show, setShow] = useState(false);
  const [examples, setExamples] = useState<string[]>([]);
  const [localDemo, setLocalDemo] = useState(false);
  const reduced = useReducedMotion();
  const [error, setError] = useState("");
  const phone = "+91" + phoneDigits;

  const demoPin = !staff ? demoPhones.get(phone) : undefined;
  useEffect(() => {
    if (process.env.NODE_ENV === "development" && !staff)
      setExamples([...demoPhones.keys()]);
  }, [staff]);

  const resetPin = () => {
    setCredential("");
    setShow(false);
    setError("");
    setLocalDemo(false);
  };

  const start = async (fill = false) => {
    if (!/^\d{10}$/.test(phoneDigits)) {
      setError(
        [
          "Enter a 10-digit mobile number.",
          "10 अंकों का मोबाइल नंबर डालें।",
          "10 અંકનો મોબાઇલ નંબર લખો.",
        ][language],
      );
      return;
    }
    const res = await requestPhoneOtp(phone);
    if (res.error) {
      setError(res.error);
      return;
    }
    resetPin();
    setLocalDemo(!!res.demoCode);
    if (fill && demoPin) setCredential(demoPin);
    setVerify(true);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (isAuthLoading) return;
    setError("");
    if (!staff && !verify) return start();
    const res = staff
      ? await signInStaff(username.trim(), credential)
      : !localDemo && credential === demoPin
        ? await signInDemo(phone, credential)
        : await verifyPhoneOtp(phone, credential);
    if (res.error) {
      setCredential("");
      setError(res.error);
      return;
    }
    toast.success(
      [
        "Signed in to SomPath",
        "SomPath में लॉगिन हो गया",
        "SomPath માં લૉગિન થઈ ગયું",
      ][language],
    );
    onAuthenticated?.();
  };

  const secretLabel = staff
    ? ["Password", "पासवर्ड", "પાસવર્ડ"][language]
    : ["6-digit PIN", "6 अंकों का पिन", "6 અંકનો પિન"][language];

  return (
    <div className="liquid-glass-dense rounded-3xl p-4 sm:p-6 space-y-5 text-foreground">
      {demoPin && (
        <motion.div
          key={phone}
          initial={reduced ? false : { opacity: 0, y: -24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.26, ease: "easeOut" }}
          className="mr-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary/40 bg-primary/10 px-3 py-2 shadow-sm"
        >
          <div role="status" aria-live="polite" aria-atomic="true">
            <p className="text-xs font-medium text-muted-foreground">
              {["Demo PIN", "डेमो पिन", "ડેમો પિન"][language]} · ••••{" "}
              {phoneDigits.slice(-4)}
            </p>
            <strong className="font-mono text-xl tracking-[.15em]">
              {demoPin}
            </strong>
          </div>
          <Button
            type="button"
            disabled={isAuthLoading}
            className="h-11 rounded-xl px-3"
            onClick={() => {
              if (!verify) return void start(true);
              setCredential(demoPin);
              setError("");
              document.getElementById(id + "-credential")?.focus();
            }}
          >
            {["Use demo PIN", "डेमो पिन भरें", "ડેમો પિન ભરો"][language]}
          </Button>
          <p className="basis-full text-xs text-muted-foreground">
            {
              [
                "Demo only. Use your private PIN for your real pass.",
                "असली पास के लिए अपना निजी पिन डालें।",
                "અસલ પાસ માટે તમારો ખાનગી પિન લખો.",
              ][language]
            }
          </p>
        </motion.div>
      )}
      <div className="pr-7 space-y-2">
        {staff ? (
          <ShieldCheck aria-hidden="true" className="text-primary" />
        ) : (
          <Smartphone aria-hidden="true" className="text-primary" />
        )}
        <h2 className="text-xl font-bold tracking-tight">
          {staff
            ? ["Staff sign in", "स्टाफ लॉगिन", "સ્ટાફ લૉગિન"][language]
            : [
                "Sign in to SomPath",
                "SomPath में लॉगिन करें",
                "SomPath માં લૉગિન કરો",
              ][language]}
        </h2>
        <p className="text-sm text-muted-foreground">
          {staff
            ? [
                "Use your temple operations username and password.",
                "अपना स्टाफ यूज़रनेम और पासवर्ड डालें।",
                "તમારું સ્ટાફ વપરાશકર્તા નામ અને પાસવર્ડ લખો.",
              ][language]
            : verify
              ? [
                  "Use your assigned PIN within two minutes. No SMS is sent.",
                  "दो मिनट में अपना पिन डालें। SMS नहीं भेजा जाएगा।",
                  "બે મિનિટમાં તમારો પિન લખો. SMS મોકલવામાં આવશે નહીં.",
                ][language]
              : [
                  "Enter your assigned mobile number.",
                  "अपना निर्धारित मोबाइल नंबर डालें।",
                  "તમને ફાળવેલો મોબાઇલ નંબર લખો.",
                ][language]}
        </p>
      </div>

      <motion.form
        key={verify ? "pin" : "signin"}
        variants={SECTION_TRANSITION}
        initial="initial"
        animate="animate"
        onSubmit={submit}
        className="space-y-4"
      >
        {staff ? (
          <div className="space-y-1.5">
            <label htmlFor={id + "-username"} className="text-sm font-medium">
              {["Username", "यूज़रनेम", "વપરાશકર્તા નામ"][language]}
            </label>
            <Input
              id={id + "-username"}
              name="username"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              maxLength={64}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="h-11 text-base bg-background/80"
            />
          </div>
        ) : !verify ? (
          <div className="space-y-2">
            <label htmlFor="phone-number-input" className="text-sm font-medium">
              {["Mobile number", "मोबाइल नंबर", "મોબાઇલ નંબર"][language]}
            </label>
            <div className="flex items-center gap-2">
              <span className="tabular-data rounded-md border border-input bg-background/80 px-3 py-2.5">
                +91
              </span>
              <Input
                id="phone-number-input"
                type="tel"
                name="phone"
                disabled={isAuthLoading}
                autoComplete="tel-national"
                inputMode="numeric"
                required
                value={phoneDigits}
                onChange={(e) => {
                  setPhoneDigits(normalizePhone(e.target.value));
                  setError("");
                }}
                className="h-11 min-w-0 bg-background/80 text-base tabular-data"
              />
            </div>
            {examples.length > 0 && (
              <select
                aria-label="Demo visitor number"
                disabled={isAuthLoading}
                className="w-full h-11 rounded-md border border-input bg-background/80 px-3 text-base"
                value={examples.includes(phone) ? phone : ""}
                onChange={(e) => {
                  setPhoneDigits(e.target.value.slice(3));
                  setError("");
                }}
              >
                <option value="">
                  {
                    ["Choose a demo number", "डेमो नंबर चुनें", "ડેમો નંબર પસંદ કરો"][
                      language
                    ]
                  }
                </option>
                {examples.map((number) => (
                  <option key={number} value={number}>
                    +91 {number.slice(3)}
                  </option>
                ))}
              </select>
            )}
          </div>
        ) : (
          <div className="space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="tabular-data font-semibold">
                +91 {phoneDigits}
              </span>
              <Button
                variant="link"
                type="button"
                className="px-0"
                disabled={isAuthLoading}
                onClick={() => {
                  resetPin();
                  setVerify(false);
                }}
              >
                {["Change number", "नंबर बदलें", "નંબર બદલો"][language]}
              </Button>
            </div>
          </div>
        )}
        {(staff || verify) && (
          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor={id + "-credential"}>
              {secretLabel}
            </label>
            <div className="relative">
              <Input
                id={id + "-credential"}
                type={show ? "text" : "password"}
                name={staff ? "password" : "pin"}
                inputMode={staff ? "text" : "numeric"}
                autoComplete={staff ? "current-password" : "off"}
                autoFocus={verify}
                required
                maxLength={staff ? 128 : 6}
                minLength={staff ? 1 : 6}
                value={credential}
                onChange={(e) =>
                  setCredential(
                    staff ? e.target.value : e.target.value.replace(/\D/g, ""),
                  )
                }
                className="h-11 pr-12 bg-background/80 text-base"
              />
              <button
                type="button"
                className="absolute right-0 top-0 h-11 w-11 grid place-items-center text-muted-foreground"
                aria-label={
                  show
                    ? ["Hide", "छिपाएँ", "છુપાવો"][language]
                    : ["Show", "दिखाएँ", "બતાવો"][language]
                }
                onClick={() => setShow(!show)}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-xl border border-destructive/30 p-3 text-sm"
          >
            {error}
          </p>
        )}
        <Button
          type="submit"
          disabled={isAuthLoading}
          className="w-full h-11 font-semibold"
        >
          {staff
            ? ["Sign in", "लॉगिन करें", "લૉગિન કરો"][language]
            : verify
              ? ["Verify", "पुष्टि करें", "ચકાસો"][language]
              : ["Continue", "आगे बढ़ें", "આગળ વધો"][language]}
          {isAuthLoading ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <ArrowRight aria-hidden="true" />
          )}
        </Button>
        {verify && (
          <Button
            variant="link"
            type="button"
            disabled={isAuthLoading}
            className="w-full"
            onClick={() => start()}
          >
            {
              [
                "Restart the two-minute timer",
                "दो मिनट फिर से शुरू करें",
                "ફરીથી બે મિનિટ શરૂ કરો",
              ][language]
            }
          </Button>
        )}
      </motion.form>
    </div>
  );
}
