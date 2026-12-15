import { Ticket } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import QueueDemo from "@/components/QueueDemo";

const QueueManagementSection = () => {
  return (
    <section id="queue-management" className="py-10 sm:py-14">
      <div className="container mx-auto px-4 sm:px-6 space-y-8">
        <div className="queue-intro space-y-3">
          <div className="flex items-center gap-3">
            <span className="liquid-icon-tile" aria-hidden="true">
              <Ticket className="w-5 h-5" />
            </span>
            <Badge variant="outline" className="text-xs font-semibold">
              Simulated Virtual Queue
            </Badge>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Check the queue & follow your digital darshan token
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground">
            Try a demo pass and follow your turn while exploring SomPath. This pass does not reserve temple entry.
          </p>
        </div>

        <QueueDemo />
      </div>
    </section>
  );
};

export default QueueManagementSection;
