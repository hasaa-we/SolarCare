"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Phone, Search, UserRound, Users } from "lucide-react";
import { EmptyState } from "@/components/layout/empty-state";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import type { CustomerDto } from "@/lib/customers-api";

type CustomerListProps = {
  customers: CustomerDto[] | null;
};

export function CustomerList({ customers }: CustomerListProps) {
  const [query, setQuery] = useState("");

  const filteredCustomers = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const customerList = customers ?? [];
    if (!normalizedQuery) return customerList;

    return customerList.filter(
      (customer) =>
        customer.name.toLowerCase().includes(normalizedQuery) ||
        customer.phone.toLowerCase().includes(normalizedQuery),
    );
  }, [customers, query]);

  if (customers === null) {
    return (
      <div className="space-y-3" aria-label="Loading customers" aria-busy="true">
        {[1, 2, 3].map((item) => (
          <div key={item} className="h-28 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none" />
        ))}
      </div>
    );
  }

  if (customers.length === 0) {
    return <EmptyState icon={Users} title="No customers yet." description="Add your first customer." />;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="font-medium text-foreground">Your customer directory</p>
        <span className="rounded-full border border-border/70 bg-card px-3 py-1 text-xs tabular-nums text-muted-foreground" aria-live="polite">{filteredCustomers.length} of {customers.length} customers</span>
      </div>
      <div className="relative max-w-xl transition-none motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by name or phone"
          aria-label="Search customers by name or phone"
          className="h-12 rounded-2xl border-border/80 bg-card pl-11 shadow-sm focus-visible:ring-primary/15"
        />
      </div>

      {filteredCustomers.length === 0 ? (
        <EmptyState title="No matching customers." description="Try a different name or phone number." />
      ) : (
        <ul className="space-y-3">
          {filteredCustomers.map((customer, index) => (
            <li
              key={customer.id}
              className={`transition-none motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500 ${
                index === 1 ? "motion-safe:delay-75" : index > 1 ? "motion-safe:delay-150" : ""
              }`}
            >
              <Link
                href={`/customers/${customer.id}`}
                className="group flex min-h-28 items-center gap-3 rounded-2xl border border-border/80 bg-card p-4 sm:gap-4 sm:p-5 transition-[box-shadow,transform] duration-500 ease-out hover:border-primary/30 hover:bg-primary/[0.025] hover:shadow-md motion-safe:active:scale-[0.995] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[var(--workspace-highlight-surface)] text-[var(--workspace-highlight)] transition-shadow duration-300 group-hover:shadow-sm">
                  <UserRound className="size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold tracking-tight">{customer.name}</p>
                  <p className="mt-1 inline-flex max-w-full items-center gap-1.5 break-all text-xs text-muted-foreground sm:text-sm">
                    <Phone className="size-3.5" aria-hidden="true" />
                    {customer.phone}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  <Badge variant="secondary" className="h-6 px-2.5">
                    {customer.systemCount} {customer.systemCount === 1 ? "system" : "systems"}
                  </Badge>
                  <ArrowUpRight className="size-4 text-muted-foreground transition-transform duration-500 ease-out motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5" aria-hidden="true" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
