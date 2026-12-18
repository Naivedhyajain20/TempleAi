import { demoPhones } from "@/lib/demoPhones.mjs";
import { useState, useId } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Mail,
  Phone,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { useSomPath } from "@/contexts/SomPathContext";
import { SPRING_SNAPPY, SECTION_TRANSITION } from "@/lib/motion";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface AuthFormProps {
  staff?: boolean;
  onAuthenticated?: () => void;
}

const AuthForm: React.FC<AuthFormProps> = ({
  onAuthenticated,
  staff = false,
}) => {
  const layoutScope = useId();
  const {
    language,
    signInEmail,
    signUpEmail,
    requestPhoneOtp,
    verifyPhoneOtp,
    isAuthLoading,
  } = useSomPath();

  const [channel, setChannel] = useState<"phone" | "email">(
    staff ? "email" : "phone",
  );
  const [mode, setMode] = useState<"login" | "signup">("login");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [countryCode, setCountryCode] = useState("+91");
  const [phoneDigits, setPhoneDigits] = useState("");
  const [otpStep, setOtpStep] = useState<"request" | "verify">("request");
  const [otpCode, setOtpCode] = useState("");
  const [demoHint, setDemoHint] = useState<string | null>(null);
  const [formNotice, setFormNotice] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormNotice(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setFormNotice({
        type: "error",
        text: "Please enter a valid email address.",
      });
      return;
    }
    if (password.length < 6) {
      setFormNotice({
        type: "error",
        text: "Password must be at least 6 characters.",
      });
      return;
    }
    if (mode === "signup" && !fullName.trim()) {
      setFormNotice({
        type: "error",
        text: "Please enter your name to create an account.",
      });
      return;
    }

    if (mode === "login") {
      const res = await signInEmail(trimmedEmail, password);
      if (res.error) {
        setFormNotice({ type: "error", text: res.error });
        return;
      }
      toast.success("Signed in to SomPath");
      onAuthenticated?.();
    } else {
      const res = await signUpEmail(fullName.trim(), trimmedEmail, password);
      if (res.error) {
        setFormNotice({ type: "error", text: res.error });
        return;
      }
      toast.success("Account created and signed in");
      onAuthenticated?.();
    }
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormNotice(null);
    setDemoHint(null);

    if (phoneDigits.length < 10) {
      setFormNotice({
        type: "error",
        text: "Enter a valid 10-digit mobile number.",
      });
      return;
    }
    if (mode === "signup" && !fullName.trim()) {
      setFormNotice({
        type: "error",
        text: "Please enter your name for your profile.",
      });
      return;
    }

    const fullPhone = `${countryCode}${phoneDigits}`;
    const res = await requestPhoneOtp(fullPhone);
    if (res.demoCode) {
      setDemoHint(res.demoCode);
      setOtpCode("");
      setOtpStep("verify");
      setFormNotice({
        type: "success",
        text: [
          "Demo only. Expires in 2 minutes. No SMS sent.",
          "डेमो कोड 2 मिनट के लिए मान्य है। SMS नहीं भेजा गया।",
          "ડેમો કોડ 2 મિનિટ માટે માન્ય છે. SMS મોકલ્યો નથી.",
        ][language],
      });
      return;
    }
    if (res.error) {
      setFormNotice({ type: "error", text: res.error });
      return;
    }
    setOtpStep("verify");
    setFormNotice({
      type: "success",
      text: `6-digit verification code sent to ${fullPhone}.`,
    });
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormNotice(null);
    if (otpCode.length !== 6) {
      setFormNotice({ type: "error", text: "Enter the complete 6-digit OTP." });
      return;
    }

    const fullPhone = `${countryCode}${phoneDigits}`;
    const res = await verifyPhoneOtp(fullPhone, otpCode, fullName || "Devotee");
    if (res.error) {
      setFormNotice({ type: "error", text: res.error });
      return;
    }
    toast.success(
      demoHint ? "Local demo started" : "Phone verified · Welcome to SomPath",
    );
    onAuthenticated?.();
  };

  return (
    <div className="liquid-glass-dense rounded-3xl p-4 sm:p-6 space-y-5 text-foreground">
      <div className="pr-8">
        <h2 className="text-xl font-bold tracking-tight">
          {staff
            ? ["Staff sign in", "स्टाफ लॉगिन", "સ્ટાફ લૉગિન"][language]
            : mode === "login"
              ? [
                  "Sign in to SomPath",
                  "SomPath में लॉगिन करें",
                  "SomPath માં લૉગિન કરો",
                ][language]
              : [
                  "Create your SomPath account",
                  "SomPath खाता बनाएँ",
                  "SomPath ખાતું બનાવો",
                ][language]}
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          {staff
            ? [
                "Use your assigned temple operations account.",
                "अपने स्टाफ खाते का उपयोग करें।",
                "તમારા સ્ટાફ ખાતાનો ઉપયોગ કરો.",
              ][language]
            : [
                "Sign in or register by phone or email.",
                "फ़ोन या ईमेल से लॉगिन करें।",
                "ફોન અથવા ઈમેલથી લૉગિન કરો.",
              ][language]}
        </p>
      </div>

      {/* Login / Signup Switch */}
      <div
        className={
          staff ? "hidden" : "grid grid-cols-2 border-b border-border text-sm"
        }
      >
        {(["login", "signup"] as const).map((tab) => {
          const active = mode === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setMode(tab);
                setOtpStep("request");
                setDemoHint(null);
                setOtpCode("");
                setFormNotice(null);
              }}
              className={cn(
                "relative pb-2.5 font-semibold transition-colors cursor-pointer",
                active
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab === "login"
                ? ["Log In", "लॉगिन", "લૉગિન"][language]
                : ["Sign Up", "खाता बनाएं", "ખાતું બનાવો"][language]}
              {active && (
                <motion.span
                  layoutId={`auth-mode-bar-${layoutScope}`}
                  transition={SPRING_SNAPPY}
                  className="absolute bottom-0 inset-x-0 h-0.5 bg-primary rounded-full"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Gliding Phone OTP / Email Method Switch */}
      <div
        className={
          staff
            ? "hidden"
            : "liquid-glass-clear rounded-xl p-1 grid grid-cols-2 gap-1 text-xs"
        }
        role="tablist"
        aria-label="Authentication method"
      >
        <button
          type="button"
          role="tab"
          aria-selected={channel === "phone"}
          onClick={() => {
            setChannel("phone");
            setFormNotice(null);
          }}
          className={cn(
            "relative flex items-center justify-center gap-2 py-2 rounded-lg font-semibold transition-colors cursor-pointer",
            channel === "phone"
              ? "text-primary-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {channel === "phone" && (
            <motion.span
              layoutId={`auth-channel-pill-${layoutScope}`}
              transition={SPRING_SNAPPY}
              className="absolute inset-0 rounded-lg bg-primary shadow-sm"
            />
          )}
          <span className="relative z-10 inline-flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5" aria-hidden="true" />
            {["Phone Number", "फ़ोन", "ફોન"][language]}
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={channel === "email"}
          onClick={() => {
            setChannel("email");
            setFormNotice(null);
          }}
          className={cn(
            "relative flex items-center justify-center gap-2 py-2 rounded-lg font-semibold transition-colors cursor-pointer",
            channel === "email"
              ? "text-primary-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {channel === "email" && (
            <motion.span
              layoutId={`auth-channel-pill-${layoutScope}`}
              transition={SPRING_SNAPPY}
              className="absolute inset-0 rounded-lg bg-primary shadow-sm"
            />
          )}
          <span className="relative z-10 inline-flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5" aria-hidden="true" />
            {["Email Address", "ईमेल", "ઈમેલ"][language]}
          </span>
        </button>
      </div>

      <AnimatePresence mode="wait">
        {formNotice && (
          <motion.div
            key={formNotice.text}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
            role="status"
            className={cn(
              "rounded-xl px-3.5 py-2.5 text-xs border",
              formNotice.type === "error"
                ? "bg-destructive/10 border-destructive/30 text-destructive"
                : "bg-success/10 border-success/30 text-success",
            )}
          >
            {formNotice.text}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {channel === "phone" ? (
          otpStep === "request" ? (
            <motion.form
              key="phone-request"
              variants={SECTION_TRANSITION}
              initial="initial"
              animate="animate"
              exit="exit"
              onSubmit={handleRequestOtp}
              className="space-y-3.5"
            >
              {mode === "signup" && (
                <div>
                  <label
                    htmlFor="phone-fullname"
                    className="text-xs font-medium block mb-1.5"
                  >
                    {["Full Name", "पूरा नाम", "પૂરું નામ"][language]}
                  </label>
                  <Input
                    id="phone-fullname"
                    placeholder="Enter your name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    maxLength={80}
                    className="bg-background/80"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="phone-number-input"
                  className="text-xs font-medium block mb-1.5"
                >
                  {["Mobile Number", "मोबाइल नंबर", "મોબાઇલ નંબર"][language]}
                </label>
                <div className="flex flex-col min-[360px]:flex-row gap-2">
                  <select
                    aria-label="Country code"
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="h-10 rounded-md border border-input bg-background/80 px-2.5 text-sm tabular-data"
                  >
                    <option value="+91">+91</option>
                    <option value="+1">+1</option>
                    <option value="+44">+44</option>
                  </select>
                  <Input
                    id="phone-number-input"
                    type="tel"
                    inputMode="numeric"
                    placeholder="10-digit mobile number"
                    value={phoneDigits}
                    onChange={(e) =>
                      setPhoneDigits(
                        e.target.value.replace(/\D/g, "").slice(0, 10),
                      )
                    }
                    className="bg-background/80 tabular-data"
                  />
                </div>
                <select
                  aria-label="Demo visitor number"
                  className="mt-2 w-full rounded-md border border-input bg-background/80 px-3 py-2 text-sm"
                  value={demoPhones.has(countryCode + phoneDigits) ? countryCode + phoneDigits : ""}
                  onChange={(event) => {
                    setCountryCode("+91");
                    setPhoneDigits(event.target.value.slice(3));
                    setFormNotice(null);
                  }}
                >
                  <option value="">{["Choose a demo number", "डेमो नंबर चुनें", "ડેમો નંબર પસંદ કરો"][language]}</option>
                  {Array.from(demoPhones.keys(), (phone) => (
                    <option key={phone} value={phone}>+91 {phone.slice(3)}</option>
                  ))}
                </select>
              </div>

              <Button
                type="submit"
                disabled={isAuthLoading}
                className="w-full h-11 font-semibold cursor-pointer"
              >
                {isAuthLoading ? (
                  <>
                    <Loader2
                      className="w-4 h-4 mr-2 animate-spin"
                      aria-hidden="true"
                    />
                    Sending OTP...
                  </>
                ) : (
                  <>
                    <KeyRound className="w-4 h-4 mr-2" aria-hidden="true" />
                    {mode === "login"
                      ? ["Send Login OTP", "लॉगिन कोड पाएँ", "લૉગિન કોડ મેળવો"][
                          language
                        ]
                      : ["Send Verification OTP", "कोड पाएँ", "કોડ મેળવો"][
                          language
                        ]}
                  </>
                )}
              </Button>
            </motion.form>
          ) : (
            <motion.form
              key="phone-verify"
              variants={SECTION_TRANSITION}
              initial="initial"
              animate="animate"
              exit="exit"
              onSubmit={handleVerifyOtp}
              className="space-y-4"
            >
              <div className="space-y-1">
                <div className="text-xs font-medium">
                  {
                    [
                      "Enter 6-digit OTP for",
                      "छह अंकों का कोड दर्ज करें",
                      "છ અંકનો કોડ દાખલ કરો",
                    ][language]
                  }{" "}
                  <span className="tabular-data font-semibold">
                    {countryCode} {phoneDigits}
                  </span>
                </div>
                {demoHint && (
                  <div className="text-xs text-muted-foreground">
                    {
                      ["Demo verification code:", "डेमो कोड", "ડેમો કોડ"][
                        language
                      ]
                    }{" "}
                    <span className="font-mono font-bold text-foreground">
                      {demoHint}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex justify-center py-1">
                <InputOTP
                  aria-label="One-time code"
                  maxLength={6}
                  value={otpCode}
                  onChange={setOtpCode}
                >
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                    <InputOTPSlot index={3} />
                    <InputOTPSlot index={4} />
                    <InputOTPSlot index={5} />
                  </InputOTPGroup>
                </InputOTP>
              </div>

              <div className="flex flex-col min-[360px]:flex-row gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setOtpStep("request");
                    setOtpCode("");
                  }}
                  className="flex-1 cursor-pointer"
                >
                  {["Change number", "नंबर बदलें", "નંબર બદલો"][language]}
                </Button>
                <Button
                  type="submit"
                  disabled={isAuthLoading}
                  className="flex-1 font-semibold cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 mr-2" aria-hidden="true" />
                  {["Verify", "पुष्टि करें", "ચકાસો"][language]}
                </Button>
              </div>
              <button
                type="button"
                className="w-full py-2 text-sm underline"
                disabled={isAuthLoading}
                onClick={handleRequestOtp}
              >
                {["Resend code", "नया कोड पाएँ", "નવો કોડ મેળવો"][language]}
              </button>
            </motion.form>
          )
        ) : (
          <motion.form
            key="email-form"
            variants={SECTION_TRANSITION}
            initial="initial"
            animate="animate"
            exit="exit"
            onSubmit={handleEmailSubmit}
            className="space-y-3.5"
          >
            {mode === "signup" && (
              <div>
                <label
                  htmlFor="email-fullname"
                  className="text-xs font-medium block mb-1.5"
                >
                  {["Full Name", "पूरा नाम", "પૂરું નામ"][language]}
                </label>
                <Input
                  id="email-fullname"
                  placeholder="Enter your name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  maxLength={80}
                  className="bg-background/80"
                />
              </div>
            )}
            <div>
              <label
                htmlFor="email-address-input"
                className="text-xs font-medium block mb-1.5"
              >
                {["Email Address", "ईमेल", "ઈમેલ"][language]}
              </label>
              <Input
                id="email-address-input"
                type="email"
                placeholder="devotee@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-background/80"
              />
            </div>
            <div>
              <label
                htmlFor="email-password-input"
                className="text-xs font-medium block mb-1.5"
              >
                {["Password", "पासवर्ड", "પાસવર્ડ"][language]}
              </label>
              <Input
                id="email-password-input"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                type="password"
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-background/80"
              />
            </div>
            <Button
              type="submit"
              disabled={isAuthLoading}
              className="w-full h-11 font-semibold cursor-pointer"
            >
              {isAuthLoading ? (
                <>
                  <Loader2
                    className="w-4 h-4 mr-2 animate-spin"
                    aria-hidden="true"
                  />
                  Please wait...
                </>
              ) : (
                <>
                  {mode === "login"
                    ? ["Sign In with Email", "ईमेल से लॉगिन", "ઈમેલથી લૉગિન"][
                        language
                      ]
                    : [
                        "Create Account with Email",
                        "ईमेल से खाता बनाएँ",
                        "ઈમેલથી ખાતું બનાવો",
                      ][language]}
                  <ArrowRight className="w-4 h-4 ml-2" aria-hidden="true" />
                </>
              )}
            </Button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AuthForm;
