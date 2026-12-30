import { Label } from "@/components/ui/label";

// Same look for every <select>, so it works well on phones.
// Use it like: <select className={selectClassName} {...register("panelType")}>
export const selectClassName =
  "h-11 w-full rounded-md border border-input bg-background px-3 text-sm";

type FieldProps = {
  label: string;
  htmlFor: string; // must match the id of the input inside
  error?: string;
  hint?: string;
  children: React.ReactNode;
};

// A label, an input (the children) and an error message, stacked together.
export function Field({ label, htmlFor, error, hint, children }: FieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && !error && <p className="text-sm text-muted-foreground">{hint}</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
