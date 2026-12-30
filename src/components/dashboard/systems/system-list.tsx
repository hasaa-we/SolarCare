"use client";

import { useEffect, useState } from "react";
import { PanelTop } from "lucide-react";

import { EmptyState } from "@/components/layout/empty-state";
import { listSystems, type SystemDto } from "@/lib/systems-api";
import { SystemCard } from "./system-card";

// All systems, or only one customer's systems when customerId is given.
export function SystemList({ customerId, onChanged }: { customerId?: string; onChanged?: () => void }) {
  const [systems, setSystems] = useState<SystemDto[] | null>(null); // null = still loading

  useEffect(() => {
    listSystems(customerId).then(setSystems);
  }, [customerId]);

  if (systems === null) {
    return (
      <div className="grid gap-4 lg:grid-cols-2" aria-label="Loading systems" aria-busy="true">
        {[1, 2].map((item) => (
          <div key={item} className="h-80 animate-pulse rounded-3xl bg-muted motion-reduce:animate-none" />
        ))}
      </div>
    );
  }

  if (systems.length === 0) {
    return <EmptyState icon={PanelTop} title="No systems yet." />;
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      {systems.map((system, index) => (
        <SystemCard key={system.id} system={system} index={index} onUpdated={() => { void listSystems(customerId).then(setSystems); onChanged?.(); }} />
      ))}
    </div>
  );
}
