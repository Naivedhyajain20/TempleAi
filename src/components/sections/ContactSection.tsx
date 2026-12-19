import { useSomPath } from "@/contexts/SomPathContext";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Mail, Building2, MapPin, Send, CircleCheck, Phone, FileEdit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {api} from "@/lib/api";
import { SECTION_TRANSITION } from "@/lib/motion";
import { toast } from "sonner";
import { z } from "zod";

const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Name must be less than 100 characters"),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .max(255, "Email must be less than 255 characters"),
  organizationType: z.string().min(1),
  enquiryTopic: z.string().min(1),
  message: z
    .string()
    .trim()
    .min(5, "Please provide a short message (at least 5 characters)")
    .max(1000, "Message must be less than 1000 characters"),
});

const ContactSection = () => {
  const {user, setAuthModalOpen} = useSomPath();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    organizationType: "Temple Authority",
    enquiryTopic: "Campus Walkthrough",
    message: "",
  });
  const [step, setStep] = useState<"edit" | "review" | "sent">("edit");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const prefillWalkthroughDraft = () => {
    setFormData((prev) => ({
      ...prev,
      organizationType: "Temple Authority",
      enquiryTopic: "Campus Walkthrough",
      message:
        "We would like to schedule a walkthrough of SomPath's pilgrim queue, 3D campus map, and staff crowd monitoring workflow.",
    }));
    setStep("edit");
    setValidationError(null);
    toast.info("Walkthrough draft loaded — add your name and email to review.");
  };

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    const result = contactSchema.safeParse(formData);
    if (!result.success) {
      setValidationError(result.error.errors[0].message);
      return;
    }
    setStep("review");
  };

  const handleConfirmSend = async () => {
    if (isSubmitting) return;
    if (!user) { setAuthModalOpen(true); return; }
    setValidationError(null);

    const parsed = contactSchema.safeParse(formData);
    if (!parsed.success) {
      setValidationError(parsed.error.errors[0].message);
      setStep("edit");
      return;
    }

    try {
      setIsSubmitting(true);
      const formattedMessage = `[Topic: ${parsed.data.enquiryTopic}]\n${parsed.data.message}`;

      await api("contact",{...parsed.data,message:formattedMessage});
      toast.success("Enquiry submitted", {
        description: "Your message has been saved to the staff inbox.",
      });
      setStep("sent");
    } catch (error) {
      // Preserve draft so user never loses typed details on network/backend error
      setStep("edit");
      const msg = error instanceof Error ? error.message :
        "The enquiry service is unavailable. Your draft is still here. Retry later or copy it before leaving.";
      setValidationError(msg);
      toast.error("Failed to send message", {
        description: "Your draft has been kept intact so you can retry.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForAnother = () => {
    setFormData({
      name: "",
      email: "",
      organizationType: "Temple Authority",
      enquiryTopic: "Campus Walkthrough",
      message: "",
    });
    setStep("edit");
    setValidationError(null);
  };

  return (
    <section id="contact" className="py-10 sm:py-14">
      <div className="container mx-auto px-4 sm:px-6 space-y-8">
        <div className="max-w-3xl space-y-2">
          <div className="flex items-center gap-3">
            <span className="liquid-icon-tile" aria-hidden="true">
              <Mail className="w-5 h-5" />
            </span>
            <Badge variant="outline" className="text-xs font-semibold">
              Temple enquiries
            </Badge>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Contact & Temple Walkthrough
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground">
            Reach out for temple deployments, accessibility coordination, or a guided walkthrough.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Dense Readable Form */}
          <div className="lg:col-span-7 liquid-glass-dense rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
              <h3 className="text-lg font-bold">
                {step === "review"
                  ? "Review before sending"
                  : step === "sent"
                    ? "Enquiry received"
                    : "Send an enquiry"}
              </h3>
              {step !== "sent" && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={prefillWalkthroughDraft}
                  className="rounded-xl text-xs"
                >
                  <FileEdit className="w-3.5 h-3.5 mr-1.5" aria-hidden="true" />
                  Walkthrough Draft
                </Button>
              )}
            </div>

            {validationError && (
              <div
                role="alert"
                className="rounded-xl bg-destructive/10 border border-destructive/30 px-4 py-3 text-xs text-destructive font-medium"
              >
                {validationError}
              </div>
            )}

            <AnimatePresence mode="wait">
            {step === "edit" && (
              <motion.form
                key="contact-edit"
                variants={SECTION_TRANSITION}
                initial="initial"
                animate="animate"
                exit="exit"
                onSubmit={handleReview}
                className="space-y-4"
              >
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-name" className="text-xs font-medium block mb-1.5">
                      Your Name
                    </label>
                    <Input
                      id="contact-name"
                      placeholder="Enter your name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                      maxLength={100}
                      className="bg-background/80"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="text-xs font-medium block mb-1.5">
                      Email Address
                    </label>
                    <Input
                      id="contact-email"
                      type="email"
                      placeholder="your@email.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                      maxLength={255}
                      className="bg-background/80"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-org" className="text-xs font-medium block mb-1.5">
                      Organization Type
                    </label>
                    <select
                      id="contact-org"
                      className="w-full h-10 px-3 rounded-md border border-input bg-background/80 text-sm"
                      value={formData.organizationType}
                      onChange={(e) =>
                        setFormData({ ...formData, organizationType: e.target.value })
                      }
                    >
                      <option>Temple Authority</option>
                      <option>Government Department</option>
                      <option>Security Team</option>
                      <option>Pilgrim / Devotee</option>
                      <option>Technology Partner</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="contact-topic" className="text-xs font-medium block mb-1.5">
                      Enquiry Topic
                    </label>
                    <select
                      id="contact-topic"
                      className="w-full h-10 px-3 rounded-md border border-input bg-background/80 text-sm"
                      value={formData.enquiryTopic}
                      onChange={(e) =>
                        setFormData({ ...formData, enquiryTopic: e.target.value })
                      }
                    >
                      <option>Campus Walkthrough</option>
                      <option>Queue & Crowd System</option>
                      <option>Accessibility Support</option>
                      <option>General Feedback</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-message" className="text-xs font-medium block mb-1.5">
                    Message
                  </label>
                  <Textarea
                    id="contact-message"
                    placeholder="Share your visit questions or deployment requirements..."
                    rows={4}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    required
                    maxLength={1000}
                    className="bg-background/80"
                  />
                </div>

                <Button type="submit" size="lg" className="w-full rounded-xl font-semibold">
                  Review Details
                </Button>
              </motion.form>
            )}

            {step === "review" && (
              <motion.div
                key="contact-review"
                variants={SECTION_TRANSITION}
                initial="initial"
                animate="animate"
                exit="exit"
                className="space-y-4"
              >
                <dl className="rounded-2xl border border-border bg-background/60 p-4 space-y-2.5 text-sm">
                  <div className="flex flex-col min-[420px]:flex-row min-[420px]:justify-between gap-0.5 min-[420px]:gap-4">
                    <dt className="text-muted-foreground">Name</dt>
                    <dd className="font-semibold min-[420px]:text-right">{formData.name}</dd>
                  </div>
                  <div className="flex flex-col min-[420px]:flex-row min-[420px]:justify-between gap-0.5 min-[420px]:gap-4">
                    <dt className="text-muted-foreground">Email</dt>
                    <dd className="font-semibold min-[420px]:text-right">{formData.email}</dd>
                  </div>
                  <div className="flex flex-col min-[420px]:flex-row min-[420px]:justify-between gap-0.5 min-[420px]:gap-4">
                    <dt className="text-muted-foreground">Organization</dt>
                    <dd className="font-semibold min-[420px]:text-right">{formData.organizationType}</dd>
                  </div>
                  <div className="flex flex-col min-[420px]:flex-row min-[420px]:justify-between gap-0.5 min-[420px]:gap-4">
                    <dt className="text-muted-foreground">Topic</dt>
                    <dd className="font-semibold min-[420px]:text-right">{formData.enquiryTopic}</dd>
                  </div>
                  <div className="pt-2 border-t border-border">
                    <dt className="text-muted-foreground text-xs mb-1">Message</dt>
                    <dd className="text-sm whitespace-pre-line">{formData.message}</dd>
                  </div>
                </dl>

                <div className="flex flex-col sm:flex-row gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep("edit")}
                    disabled={isSubmitting}
                    className="flex-1 rounded-xl"
                  >
                    Edit Draft
                  </Button>
                  <Button
                    type="button"
                    onClick={handleConfirmSend}
                    disabled={isSubmitting}
                    className="flex-1 rounded-xl font-semibold"
                  >
                    <Send className="w-4 h-4 mr-2" aria-hidden="true" />
                    {isSubmitting ? "Sending..." : "Confirm & Send"}
                  </Button>
                </div>
              </motion.div>
            )}

            {step === "sent" && (
              <motion.div
                key="contact-sent"
                variants={SECTION_TRANSITION}
                initial="initial"
                animate="animate"
                exit="exit"
                className="p-6 rounded-2xl bg-success/10 border border-success/30 space-y-3 text-center"
              >
                <CircleCheck className="w-10 h-10 text-success mx-auto" aria-hidden="true" />
                <h4 className="text-lg font-bold">Message Sent</h4>
                <p className="text-sm text-muted-foreground">
                  Thank you, {formData.name}. Your enquiry has been recorded.
                </p>
                <Button type="button" variant="outline" onClick={resetForAnother} className="rounded-xl">
                  Send Another Message
                </Button>
              </motion.div>
            )}
            </AnimatePresence>
          </div>

          {/* Frosted Contact & Walkthrough Panel */}
          <div className="lg:col-span-5 liquid-glass-frosted rounded-3xl p-6 space-y-4">
            <div className="liquid-glass-dense rounded-2xl p-4 flex items-start gap-3.5">
              <Mail className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h4 className="font-semibold text-sm">Temple enquiries</h4>
                <a href="https://somnath.org/faq/" className="underline text-sm">Shree Somnath Trust FAQ</a>
                <p className="text-xs mt-2">The SomPath form is separate from the Trust.</p>
              </div>
            </div>
            <div className="liquid-glass-dense rounded-2xl p-4 flex items-start gap-3.5">
              <Building2 className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h4 className="font-semibold text-sm">Walkthrough Scope</h4>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  Covers virtual queue tokens, 3D/2D campus wayfinding, browser crowd estimation, and staff drill workflows.
                </p>
              </div>
            </div>

            <div className="liquid-glass-dense rounded-2xl p-4 flex items-start gap-3.5">
              <MapPin className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h4 className="font-semibold text-sm">Showcase Campus</h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Shree Somnath, Gujarat — onboarding available for any temple
                  or shrine campus
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ContactSection;
