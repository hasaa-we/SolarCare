import {
  Users,
  ClipboardList,
  CalendarCheck,
  Smartphone,
  FileText,
  RefreshCw,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";

const features: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: Users,
    title: "Customers and systems",
    text: "Keep customer details and their panels, inverter and batteries together.",
  },
  {
    icon: ClipboardList,
    title: "Maintenance plans",
    text: 'Set the visit schedule and duration for each maintenance plan.',
  },
  {
    icon: CalendarCheck,
    title: "Automatic visits",
    text: "Generate visits automatically when a plan starts, without duplicates.",
  },
  {
    icon: Smartphone,
    title: "Built for technicians",
    text: "Give technicians their assigned visits, checklists and photos on their phones.",
  },
  {
    icon: FileText,
    title: "Customer reports",
    text: "Share a secure, read-only report link. Homeowners need no account.",
  },
  {
    icon: RefreshCw,
    title: "Renewals",
    text: "See which plans are nearing their end and follow up with customers.",
  },
];

export default function Features() {
  return (
    <section id="features" tabIndex={-1} className="scroll-mt-20 bg-background px-4 py-20 sm:px-6 lg:px-8 lg:py-32">
      <div className="mx-auto max-w-7xl">
        {/* Section label */}
        <div className="mb-12 grid gap-5 md:mb-16 md:grid-cols-[1fr_0.6fr] md:items-end md:gap-16">
          <div><p className="mb-4 text-xs font-semibold uppercase tracking-widest text-[var(--landing-label)]">
            Features
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            Everything you need to stay on top of maintenance
          </h2></div>
          <p className="max-w-sm text-base leading-7 text-muted-foreground sm:text-lg">
            From the first plan to the next renewal, keep your team and customers connected.
          </p>
        </div>

        {/* Cards grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <Card
              key={title}
              className="group relative min-h-56 gap-0 rounded-2xl border border-border bg-muted/30 p-6 ring-0 transition-[border-color,background-color,box-shadow,translate] duration-500 ease-out hover:border-[#337418]/40 hover:bg-muted/60 hover:shadow-lg hover:shadow-[#0f0f0f]/5 motion-safe:hover:-translate-y-0.5 sm:p-8"
            >
              {/* Icon */}
              <div className="landing-feature-icon mb-8 flex h-12 w-12 items-center justify-center rounded-2xl transition-colors duration-300">
                <Icon className="h-5 w-5 text-[var(--landing-label)]" aria-hidden="true" />
              </div>
              <h3 className="mb-2 text-lg font-semibold tracking-tight text-foreground">{title}</h3>
              <p className="text-sm leading-6 text-muted-foreground">{text}</p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
