"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field } from "@/components/forms/field";
import { Input } from "@/components/ui/input";
import { deleteTechnician, updateTechnician, type TechnicianDto } from "@/lib/technicians-api";
import { updateTechnicianSchema, type UpdateTechnicianInput } from "@/server/validators/technician";

export function TechnicianActions({ technician, onChanged }: { technician: TechnicianDto; onChanged: () => void }) {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<UpdateTechnicianInput>({
    resolver: zodResolver(updateTechnicianSchema), values: { name: technician.name, email: technician.email },
  });
  async function save(input: UpdateTechnicianInput) {
    const result = await updateTechnician(technician.id, input);
    if (!result.ok) return toast.error(result.message);
    setEditing(false); onChanged(); toast.success("Technician updated");
  }
  async function remove() {
    setBusy(true);
    try {
      const result = await deleteTechnician(technician.id);
      if (!result.ok) return toast.error(result.message);
      setDeleting(false); onChanged(); toast.success("Technician removed from the team");
    } finally { setBusy(false); }
  }
  return <div className="flex flex-wrap gap-2">
    <Dialog open={editing} onOpenChange={setEditing}>
      <DialogTrigger asChild><Button variant="outline" className="h-11 flex-1">Edit</Button></DialogTrigger>
      <DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>Edit technician</DialogTitle><DialogDescription>Update this team member’s name and email.</DialogDescription></DialogHeader>
        <form onSubmit={handleSubmit(save)} className="space-y-4" noValidate>
          <Field label="Full name" htmlFor={`technician-name-${technician.id}`} error={errors.name?.message}><Input id={`technician-name-${technician.id}`} className="h-11" {...register("name")} /></Field>
          <Field label="Email" htmlFor={`technician-email-${technician.id}`} error={errors.email?.message}><Input id={`technician-email-${technician.id}`} type="email" className="h-11" {...register("email")} /></Field>
          <Button type="submit" disabled={isSubmitting} className="h-11 w-full">{isSubmitting ? "Saving..." : "Save changes"}</Button>
        </form>
      </DialogContent>
    </Dialog>
    <Dialog open={deleting} onOpenChange={setDeleting}>
      <DialogTrigger asChild><Button variant="outline" className="h-11 flex-1 text-destructive">Remove</Button></DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-sm"><DialogHeader><DialogTitle>Remove {technician.name}?</DialogTitle><DialogDescription>Their assigned visits return to Scheduled, ready for another technician. Completed visit history stays. A visit in progress must be completed first. Their workspace access will be revoked.</DialogDescription></DialogHeader><div className="grid grid-cols-2 gap-2"><Button variant="outline" className="h-11" onClick={() => setDeleting(false)}>Cancel</Button><Button variant="destructive" className="h-11" disabled={busy} onClick={remove}>{busy ? "Removing..." : "Remove"}</Button></div></DialogContent>
    </Dialog>
  </div>;
}
