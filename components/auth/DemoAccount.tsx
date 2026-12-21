"use client";
import { Check, Copy, Eye, EyeOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

export interface DemoCredentials { username: string; password: string }

/**
 * Public, read-only demo login. The credentials come from /api/auth/demo, which answers 404 unless the server has a
 * demo account configured, so this renders nothing on deployments without one.
 */
export function DemoAccount({ onUse, disabled }: { onUse: (c: DemoCredentials) => void; disabled?: boolean }) {
  const [creds, setCreds] = useState<DemoCredentials | null>(null);
  const [reveal, setReveal] = useState(false);
  const [copied, setCopied] = useState<"username" | "password" | null>(null);
  const [copyError, setCopyError] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/auth/demo", { cache: "no-store", signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d && typeof d.username === "string" && typeof d.password === "string") setCreds(d); })
      .catch(() => { /* no demo account, or offline: the section simply stays hidden */ });
    return () => { ctrl.abort(); clearTimeout(timer.current); };
  }, []);

  if (!creds) return null;

  async function copy(which: "username" | "password") {
    clearTimeout(timer.current);
    try { await navigator.clipboard.writeText(creds![which]); setCopied(which); setCopyError(false); }
    catch { setCopied(null); setCopyError(true); }
    timer.current = setTimeout(() => { setCopied(null); setCopyError(false); }, 2000);
  }

  const row = (which: "username" | "password", label: string, value: string) => (
    <div className="flex min-h-10 items-center gap-1">
      <dt className="w-20 shrink-0 text-muted-foreground">{label}</dt>
      <dd className="m-0 min-w-0 flex-1 truncate font-mono text-xs" data-testid={`demo-${which}`}>{value}</dd>
      {which === "password" && (
        <Button type="button" variant="ghost" size="icon" className="size-10 cursor-pointer text-muted-foreground hover:bg-transparent hover:text-foreground" onClick={() => setReveal((v) => !v)} aria-pressed={reveal} aria-label={reveal ? "Hide demo password" : "Show demo password"}>
          {reveal ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </Button>
      )}
      <Button type="button" variant="ghost" size="icon" className="size-10 cursor-pointer text-muted-foreground hover:bg-transparent hover:text-foreground" onClick={() => copy(which)} aria-label={`Copy demo ${which}`}>
        {copied === which ? <Check className="text-primary" aria-hidden="true" /> : <Copy aria-hidden="true" />}
      </Button>
    </div>
  );

  return (
    <section aria-labelledby="demo-heading" className="flex flex-col gap-4 border-t pt-6">
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-3">
          <h2 id="demo-heading" className="m-0 text-sm font-semibold">Demo account</h2>
          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">Read-only</span>
        </div>
        <p className="m-0 text-xs text-muted-foreground">Synthetic payment data only. No real payments or customer details.</p>
      </div>
      <dl className="m-0 flex flex-col rounded-md bg-muted px-3 py-1 text-sm">
        {row("username", "Username", creds.username)}
        {row("password", "Password", reveal ? creds.password : "•".repeat(12))}
      </dl>
      <Button type="button" variant="outline" className="h-11 w-full cursor-pointer" disabled={disabled} onClick={() => onUse(creds)}>Use Demo Credentials</Button>
      <span role="status" aria-live="polite" className="sr-only">{copied ? `Demo ${copied} copied` : copyError ? "Copy failed" : ""}</span>
      {copyError && <p className="m-0 text-center text-xs text-destructive" aria-hidden="true">Couldn&apos;t copy. Select the text instead.</p>}
    </section>
  );
}
