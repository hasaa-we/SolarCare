"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, MapPin, Phone } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getCustomer, type CustomerDto } from "@/lib/customers-api";
import { CustomerActions } from "@/components/dashboard/customers/customer-actions";
import { SystemList } from "../systems/system-list";

export function CustomerDetails({ id }: { id: string }) {
  // undefined = still loading, null = not found
  const [customer, setCustomer] = useState<CustomerDto | null | undefined>(undefined);

  useEffect(() => {
    getCustomer(id).then(setCustomer);
  }, [id]);

  if (customer === undefined) {
    return <div role="status" aria-label="Loading customer details" className="space-y-5"><span className="sr-only">Loading customer details...</span><div aria-hidden="true" className="h-28 animate-pulse rounded-3xl bg-muted motion-reduce:animate-none" /><div aria-hidden="true" className="h-36 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none" /></div>;
  }

  if (customer === null) {
    return (
      <div className="space-y-2">
        <p className="font-medium">Customer not found.</p>
        <Link href="/customers" className="text-sm underline">
          Back to customers
        </Link>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title={customer.name}
        description={customer.address ? `${customer.phone} | ${customer.address}` : customer.phone}
        action={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" className="h-12 rounded-xl px-5">
              <Link href="/customers">
                <ArrowLeft aria-hidden="true" />
                Back to customers
              </Link>
            </Button>
            <Button asChild className="h-12 rounded-xl px-5">
              <Link href={`/customers/${id}/systems/new`}>Add system</Link>
            </Button>
            <CustomerActions customer={customer} onUpdated={setCustomer} />
          </div>
        }
      />

      <Card className="mb-8 overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm transition-none motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-500">
        <CardContent className="grid gap-5 sm:grid-cols-2 sm:gap-8">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--workspace-highlight-surface)] text-[var(--workspace-highlight)] transition-transform duration-300 motion-safe:hover:scale-105">
              <Phone className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm text-muted-foreground">Phone</p>
              <p className="mt-1 wrap-break-word font-medium">{customer.phone}</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--workspace-highlight-surface)] text-[var(--workspace-highlight)] transition-transform duration-300 motion-safe:hover:scale-105">
              <MapPin className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm text-muted-foreground">Address</p>
              <p className="mt-1 wrap-break-word font-medium">{customer.address ?? "No address added"}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <h2 className="mb-4 flex items-center gap-3 text-lg font-semibold tracking-tight">Solar systems</h2>
      <SystemList key={customer.name} customerId={id} onChanged={() => { void getCustomer(id).then(setCustomer); }} />
    </>
  );
}
