import { useSomPath } from "@/contexts/SomPathContext";
import { SITE_COPY } from "@/lib/i18n";

const Footer = () => {
  const { navigateToSection, enterAdminPortal, enterUserPortal, setPortalMode, language } = useSomPath();
  const t = SITE_COPY[language].nav;

  const userLinks = [
    { id: "queue-management", label: t.queue },
    { id: "tech-stack", label: t.guide },
    { id: "temple-map", label: t.map },
  ];

  const supportLinks = [
    { id: "traffic-management", label: t.traffic },
    { id: "special-assistance", label: t.assistance },
    { id: "contact", label: t.contact },
  ];

  return (
    <footer className="mt-16 border-t border-border liquid-glass-dense">
      <div className="container mx-auto px-4 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-8 mb-8">
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setPortalMode("landing")}
              className="text-left font-bold text-lg tracking-tight"
            >
              SomPath
            </button>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Pilgrimage queue, campus navigation, and temple operations platform.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-sm mb-3">Devotee Tools</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {userLinks.map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => enterUserPortal(link.id as never)}
                    className="hover:text-foreground transition-colors text-left"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-sm mb-3">Visit Support</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              {supportLinks.map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => navigateToSection(link.id, { forcePortal: "user" })}
                    className="hover:text-foreground transition-colors text-left"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-sm mb-3">Admin Operations</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <button
                  type="button"
                  onClick={() => enterAdminPortal("admin-overview")}
                  className="hover:text-foreground transition-colors text-left"
                >
                  Place Crowd &amp; Time Alerts
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => enterAdminPortal("crowd-prediction")}
                  className="hover:text-foreground transition-colors text-left"
                >
                  CCTV Analyzer
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => enterAdminPortal("emergency-alerts")}
                  className="hover:text-foreground transition-colors text-left"
                >
                  Safety Alerts
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <p>
            SomPath · Built by <span className="font-semibold text-foreground">NAIVEDHYA JAIN</span>
          </p>
          <p>Visitor tools and queue times are illustrative. Follow on-site guidance.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
