"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Expand, Image as ImageIcon, LoaderCircle, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  MAX_PHOTOS_PER_VISIT,
  resizeImage,
  validatePhotoFile,
} from "@/lib/photos";
import {
  listVisitPhotos,
  removeVisitPhoto,
  replaceVisitPhoto,
  uploadVisitPhoto,
  type PhotoDto,
} from "@/lib/photos-api";

// The technician's photo section on the visit screen. Each photo is shrunk in the browser
// and uploaded as soon as it is chosen. Used inside VisitChecklist (see TASK-11).
export function PhotoPicker({ visitId, readOnly = false }: { visitId: string; readOnly?: boolean }) {
  const [photos, setPhotos] = useState<PhotoDto[] | null>(null); // null = still loading
  const [uploading, setUploading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedPhoto, setSelectedPhoto] = useState<PhotoDto | null>(null);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [replacingPhotoId, setReplacingPhotoId] = useState<string | null>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const replaceInput = useRef<HTMLInputElement>(null);
  const replaceTarget = useRef<string | null>(null);

  useEffect(() => {
  let cancelled = false;

  listVisitPhotos(visitId)
    .then((loadedPhotos) => {
      if (cancelled) return;
      setPhotos(loadedPhotos);
      setLoadError(false);
    })
    .catch(() => {
      if (cancelled) return;
      setLoadError(true);
      toast.error("Could not load photos. Try again.");
    });

  return () => {
    cancelled = true;
  };
}, [visitId, reloadKey]);

  const count = photos?.length ?? 0;
  const full = count >= MAX_PHOTOS_PER_VISIT;
  const loading = photos === null && !loadError;

  async function handleFiles(files: FileList | null, replaceId?: string) {
    const file = files?.[0];
    if (!file) return;

    const problem = validatePhotoFile(file);
    if (problem) {
      toast.error(problem);
      if (cameraInput.current) cameraInput.current.value = "";
      if (galleryInput.current) galleryInput.current.value = "";
      if (replaceInput.current) replaceInput.current.value = "";
      return;
    }

    setUploading(true);
    if (replaceId) setReplacingPhotoId(replaceId);
    try {
      const small = await resizeImage(file);
      const result = replaceId ? await replaceVisitPhoto(replaceId, small) : await uploadVisitPhoto(visitId, small);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      setPhotos((current) => replaceId
        ? (current ?? []).map((photo) => photo.id === replaceId ? result.data : photo)
        : [...(current ?? []), result.data]);
      if (replaceId) {
        setSelectedPhoto(result.data);
        toast.success("Photo replaced");
      }
    } catch {
      toast.error("Could not process that photo. Try another one.");
    } finally {
      setUploading(false);
      setReplacingPhotoId(null);
      replaceTarget.current = null;
      // allow choosing the same file again
      if (cameraInput.current) cameraInput.current.value = "";
      if (galleryInput.current) galleryInput.current.value = "";
      if (replaceInput.current) replaceInput.current.value = "";
    }
  }

  async function removeSelectedPhoto() {
    if (!selectedPhoto || uploading) return;
    setUploading(true);
    try {
      const result = await removeVisitPhoto(selectedPhoto.id);
      if (!result.ok) return toast.error(result.message);
      setPhotos((current) => current?.filter((photo) => photo.id !== selectedPhoto.id) ?? null);
      setSelectedPhoto(null);
      setConfirmRemove(false);
      toast.success("Photo removed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <section aria-label="Visit photos" className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-[var(--workspace-highlight-surface)] text-[var(--workspace-highlight)]">
            <Camera className="size-5" strokeWidth={1.7} aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-semibold tracking-tight">Visit photos</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {readOnly ? "Photos saved with this visit." : "Show the details that matter."}
            </p>
          </div>
        </div>
        <p
          className="shrink-0 rounded-full border bg-muted/40 px-2.5 py-1.5 text-xs font-medium tabular-nums text-muted-foreground"
          aria-live="polite"
        >
          {count} of {MAX_PHOTOS_PER_VISIT}
        </p>
      </div>

      {loading && (
        <div
          aria-label="Loading photos"
          aria-busy="true"
          className="grid grid-cols-3 gap-2 sm:gap-3"
        >
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton
              key={index}
              className="aspect-square rounded-xl border motion-reduce:animate-none"
            />
          ))}
        </div>
      )}

      {loadError && (
        <div className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
          <p className="text-sm text-destructive">
            Photos could not be loaded.
          </p>
          <Button
            type="button"
            variant="outline"
            className="h-12 w-full rounded-xl"
            onClick={() => {
              setLoadError(false);
              setPhotos(null);
              setReloadKey((key) => key + 1);
            }}
          >
            Try again
          </Button>
        </div>
      )}

      {photos && (photos.length > 0 || uploading) && (
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {photos.map((photo) => (
            <button
              key={photo.id}
              type="button"
              aria-label="View inspection photo larger"
              className="group/photo relative aspect-square overflow-hidden rounded-xl border bg-muted shadow-sm transition-[box-shadow,translate] duration-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none"
              onClick={() => setSelectedPhoto(photo)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.url}
                alt="Inspection photo"
                className="size-full object-cover transition-transform duration-500 motion-safe:group-hover/photo:scale-105 motion-reduce:transition-none"
              />
              <span
                aria-hidden="true"
                className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-lg border bg-card/90 text-foreground shadow-sm"
              >
                <Expand className="size-3" />
              </span>
              {replacingPhotoId === photo.id && <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-card/85 text-xs font-medium"><LoaderCircle className="size-6 animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" />Replacing...</span>}
            </button>
          ))}
          {uploading && (
            <div
              role="status"
              aria-label="Uploading photo"
              className="flex aspect-square flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-primary/40 bg-primary/5 p-2 text-center text-xs font-medium text-muted-foreground"
            >
              <LoaderCircle
                className="size-6 text-primary motion-safe:animate-spin"
                aria-hidden="true"
              />
              <span>Uploading...</span>
            </div>
          )}
        </div>
      )}

      {photos && photos.length === 0 && !uploading && !readOnly && (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed bg-muted/25 px-4 py-6 text-center">
          <ImageIcon
            className="mb-1 size-6 text-primary/60"
            strokeWidth={1.4}
            aria-hidden="true"
          />
          <p className="text-sm font-medium">A clear picture helps.</p>
          <p className="max-w-64 text-xs leading-5 text-muted-foreground">
            Add your first visit photo using the camera or gallery below.
          </p>
        </div>
      )}
      {photos && photos.length === 0 && readOnly && <p className="rounded-xl border border-dashed bg-muted/20 px-4 py-5 text-sm text-muted-foreground">No photos recorded for this visit.</p>}

      {/* Camera capture opens the phone camera directly. */}
      <input
        ref={cameraInput}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <input
        ref={galleryInput}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <input
        ref={replaceInput}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(event) => handleFiles(event.target.files, replaceTarget.current ?? undefined)}
      />

      {!readOnly && <div className="grid grid-cols-2 gap-2 sm:gap-3">
        <Button
          type="button"
          className="h-12 min-w-0 rounded-xl px-2 shadow-sm transition-shadow duration-300 hover:shadow-md motion-reduce:transition-none sm:px-4"
          disabled={loading || loadError || uploading || full}
          onClick={() => cameraInput.current?.click()}
        >
          <Camera className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {uploading ? "Uploading..." : "Take photo"}
          </span>
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-12 min-w-0 rounded-xl px-2 sm:px-4"
          disabled={loading || loadError || uploading || full}
          onClick={() => galleryInput.current?.click()}
        >
          <ImageIcon className="size-4 shrink-0" aria-hidden="true" />
          <span className="truncate">Gallery</span>
        </Button>
      </div>}
      {full && !readOnly && (
        <p className="rounded-xl border bg-muted/40 px-3 py-3 text-xs leading-5 text-muted-foreground">
          You have added the maximum number of photos.
        </p>
      )}

      <Dialog
        open={selectedPhoto !== null}
        onOpenChange={(open) => {
          if (!open && !uploading) { setSelectedPhoto(null); setConfirmRemove(false); }
        }}
      >
        <DialogContent className="max-h-[calc(100dvh-2rem)] gap-3 overflow-y-auto rounded-2xl border p-3 sm:max-w-4xl sm:p-5">
          <DialogTitle className="sr-only">Inspection photo</DialogTitle>
          <DialogDescription className="sr-only">
            An enlarged inspection photo from this visit.
          </DialogDescription>
          {selectedPhoto && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={selectedPhoto.url}
                alt="Full-size inspection photo"
                className="max-h-[60dvh] w-full rounded-lg object-contain"
              />
              {!readOnly && (confirmRemove ? (
                <div className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3">
                  <p className="text-sm font-medium">Remove this photo from the visit?</p>
                  <div className="grid grid-cols-2 gap-2"><Button type="button" variant="outline" className="h-12" disabled={uploading} onClick={() => setConfirmRemove(false)}>Keep photo</Button><Button type="button" variant="destructive" className="h-12" disabled={uploading} onClick={removeSelectedPhoto}>{uploading ? "Removing..." : "Remove"}</Button></div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Button type="button" variant="outline" className="h-12" disabled={uploading} onClick={() => { replaceTarget.current = selectedPhoto.id; replaceInput.current?.click(); }}><RefreshCw className="size-4" aria-hidden="true" />Replace</Button>
                  <Button type="button" variant="outline" className="h-12 text-destructive hover:text-destructive" disabled={uploading} onClick={() => setConfirmRemove(true)}><Trash2 className="size-4" aria-hidden="true" />Remove</Button>
                </div>
              ))}
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
