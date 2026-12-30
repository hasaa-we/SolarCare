"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { CustomerForm } from "@/components/dashboard/customers/customer-form";
import { CustomerList } from "@/components/dashboard/customers/customer-list";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { listCustomers, type CustomerDto } from "@/lib/customers-api";

export function CustomerDirectory() {
  const [customers, setCustomers] = useState<CustomerDto[] | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  useEffect(() => {
    listCustomers().then(setCustomers);
  }, []);

  function handleCustomerCreated(customer: CustomerDto) {
    setCustomers((currentCustomers) => [customer, ...(currentCustomers ?? [])]);
    setIsDialogOpen(false);
  }

  return (
    <>
      <PageHeader
        title="Customers"
        description="The homeowners you serve."
        action={
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus aria-hidden="true" />
                Add customer
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>Add customer</DialogTitle>
                <DialogDescription>
                  Save the customer&apos;s contact details.
                </DialogDescription>
              </DialogHeader>
              <CustomerForm onCreated={handleCustomerCreated} />
              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button" variant="outline">
                    Cancel
                  </Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />
      <CustomerList customers={customers} />
    </>
  );
}
