"use client";

import { useEffect, useState } from "react";
import { Radio } from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function MonitoringSetup({ systemId, owner = false }: { systemId: string; owner?: boolean }) {
  return (
    <Dialog>
      <DialogTrigger asChild><Button variant="outline" className="h-11"><Radio aria-hidden="true" />Monitoring</Button></DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Connect equipment monitoring</DialogTitle>
          <DialogDescription>Pair a gateway to send readings and alarms for this solar system.</DialogDescription>
        </DialogHeader>
        <PairingForm systemId={systemId} owner={owner} />
      </DialogContent>
    </Dialog>
  );
}

function PairingForm({ systemId, owner }: { systemId: string; owner: boolean }) {
  const url = `/api/systems/${encodeURIComponent(systemId)}/monitoring`;
  const [connected, setConnected] = useState<boolean | null>(null);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void apiRequest<{ connected: boolean }>(url, { signal: controller.signal }).then(result => {
      if (controller.signal.aborted) return;
      if (result.ok) setConnected(result.data.connected);
      else setError(result.message);
    });
    return () => controller.abort();
  }, [url]);

  async function update(method: "POST" | "DELETE") {
    setBusy(true);
    setError("");
    const result = await apiRequest<{ token?: string }>(url, { method, headers: { "X-SolarCare-Setup": "1" } });
    setBusy(false);
    if (!result.ok) { setError(result.message); return; }
    setConnected(method === "POST");
    setToken(result.data.token ?? "");
    setConfirming(false);
  }

  return (
    <div className="grid min-w-0 gap-3">
      {connected === null && !error && <p role="status">Checking connection…</p>}
      {connected === false && <Button disabled={busy} onClick={() => update("POST")}>Create pairing token</Button>}
      {connected && <p className="font-medium">Gateway pairing enabled</p>}
      {token && <>
        <label htmlFor="gateway-token">Gateway token · copy before closing</label>
        <input id="gateway-token" readOnly value={token} onFocus={e => e.target.select()} className="w-full rounded-lg border bg-background p-2 font-mono text-xs" />
        <p className="text-muted-foreground">Send readings to <code className="break-all">{window.location.origin}/api/monitoring/readings</code>.</p>
      </>}
      <a href="/equipment-monitoring.txt" target="_blank" rel="noreferrer" className="text-sm underline underline-offset-4">Gateway setup instructions</a>
      {connected && owner && (confirming ? <>
        <p>Disconnecting revokes this token and removes this system’s last monitoring reading.</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={busy} onClick={() => setConfirming(false)}>Keep connection</Button>
          <Button variant="destructive" disabled={busy} onClick={() => update("DELETE")}>Disconnect</Button>
        </div>
      </> : <Button variant="outline" onClick={() => setConfirming(true)}>Disconnect gateway</Button>)}
      {error && <p role="alert" className="text-destructive">{error}</p>}
    </div>
  );
}
