import type { LucideIcon } from "lucide-react";

// A friendly box for pages that have no data yet.
type EmptyStateProps = {
  icon?: LucideIcon;
  title: string;
  description?: string;
};

export function EmptyState({ icon: Icon, title, description }: EmptyStateProps) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center rounded-2xl border border-dashed bg-card/70 px-5 py-10 text-center">
      {Icon && <span className="mb-4 flex size-14 items-center justify-center rounded-2xl border bg-muted/70 text-primary shadow-sm"><Icon className="size-6" strokeWidth={1.5} aria-hidden="true" /></span>}
      <p className="font-semibold tracking-tight">{title}</p>
      {description && <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">{description}</p>}
    </div>
  );
}
