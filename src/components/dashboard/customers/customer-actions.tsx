"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/forms/field";
import { deleteCustomer, updateCustomer, type CustomerDto } from "@/lib/customers-api";
import { customerSchema, type CustomerInput } from "@/server/validators/customer";

export function CustomerActions({ customer, onUpdated }: { customer: CustomerDto; onUpdated: (value: CustomerDto) => void }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<CustomerInput>({
    resolver: zodResolver(customerSchema),
    values: { name: customer.name, phone: customer.phone, address: customer.address ?? "" },
  });

  async function save(values: CustomerInput) {
    const result = await updateCustomer(customer.id, values);
    if (!result.ok) return toast.error(result.message);
    onUpdated(result.data);
    setEditing(false);
    toast.success("Customer updated");
  }

  async function remove() {
    setBusy(true);
    try {
      const result = await deleteCustomer(customer.id);
      if (!result.ok) return toast.error(result.message);
      toast.success("Customer deleted");
      router.replace("/customers");
      router.refresh();
    } finally { setBusy(false); }
  }

  return <>
    <Dialog open={editing} onOpenChange={setEditing}>
      <DialogTrigger asChild><Button variant="outline" className="h-12 rounded-xl">Edit customer</Button></DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader><DialogTitle>Edit customer</DialogTitle><DialogDescription>Update the contact details used for visits.</DialogDescription></DialogHeader>
        <form onSubmit={handleSubmit(save)} className="space-y-4" noValidate>
          <Field label="Full name" htmlFor="edit-customer-name" error={errors.name?.message}><Input id="edit-customer-name" className="h-11" {...register("name")} /></Field>
          <Field label="Phone" htmlFor="edit-customer-phone" error={errors.phone?.message}><Input id="edit-customer-phone" type="tel" autoComplete="tel" className="h-11" {...register("phone")} /></Field>
          <Field label="Address" htmlFor="edit-customer-address" error={errors.address?.message}><Input id="edit-customer-address" autoComplete="street-address" className="h-11" {...register("address")} /></Field>
          <Button type="submit" className="h-11 w-full" disabled={isSubmitting}>{isSubmitting ? "Saving..." : "Save changes"}</Button>
        </form>
      </DialogContent>
    </Dialog>
    <Dialog open={deleting} onOpenChange={setDeleting}>
      <DialogTrigger asChild><Button variant="outline" className="h-12 rounded-xl text-destructive">Delete customer</Button></DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader><DialogTitle>Delete {customer.name}?</DialogTitle><DialogDescription>{customer.systemCount ? "This customer has solar systems. Deletion is blocked until those systems are handled." : "This removes the customer record permanently."}</DialogDescription></DialogHeader>
        <div className="flex flex-wrap justify-end gap-2"><Button variant="outline" className="h-11" onClick={() => setDeleting(false)}>Cancel</Button><Button variant="destructive" className="h-11" disabled={busy || customer.systemCount > 0} onClick={remove}>{busy ? "Deleting..." : "Delete customer"}</Button></div>
      </DialogContent>
    </Dialog>
  </>;
}
