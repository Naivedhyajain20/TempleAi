import { Ticket } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import QueueDemo from "@/components/QueueDemo";
import { useSomPath } from "@/contexts/SomPathContext";
import { SITE_COPY } from "@/lib/i18n";

const QueueManagementSection = () => {
  const { language } = useSomPath();
  const copy = SITE_COPY[language];

  return (
    <section id="queue-management" className="py-10 sm:py-14">
      <div className="container mx-auto px-4 sm:px-6 space-y-8">
        <div className="queue-intro space-y-3">
          <div className="flex items-center gap-3">
            <span className="liquid-icon-tile" aria-hidden="true">
              <Ticket className="w-5 h-5" />
            </span>
            <Badge variant="outline" className="text-xs font-semibold">
              {copy.timingsSummary}
            </Badge>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
            {copy.queueHeading}
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground">
            {copy.queueSubtitle}
          </p>
        </div>

        <QueueDemo />
      </div>
    </section>
  );
};

export default QueueManagementSection;
