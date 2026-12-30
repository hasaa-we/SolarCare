const steps = [
  {
    number: "01",
    title: "Add a customer and system",
    description:
      "Save the customer and their equipment details in one place.",
  },
  {
    number: "02",
    title: "Set up a maintenance plan",
    description:
      "Choose a schedule and duration, and generate the visits automatically.",
  },
  {
    number: "03",
    title: "Complete the visit",
    description:
      "Assign a technician to record checklist results, notes and photos on their phone.",
  },
  {
    number: "04",
    title: "Share the report",
    description:
      "Send the homeowner a secure, read-only report link. No account needed.",
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" tabIndex={-1} className="scroll-mt-20 border-t border-border bg-muted/30 px-4 py-20 sm:px-6 lg:px-8 lg:py-32">
      <div className="mx-auto max-w-7xl">
        {/* Section label */}
        <div className="mb-14 max-w-2xl">
          <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-[var(--landing-label)]">
            How it works
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            From installation to ongoing care
          </h2>
        </div>

        {/* Steps */}
        <ol className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {steps.map(({ number, title, description }) => (
            <li key={number} className="group flex flex-col gap-3 border-t border-border pt-6">
              {/* Number badge */}
              <span className="mb-3 text-sm font-semibold tracking-wider text-[var(--landing-label)] select-none">
                {number}
              </span>
              <h3 className="text-base font-semibold leading-6 text-foreground">{title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
