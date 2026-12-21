"use client";
import { Eye, EyeOff, Loader2, TriangleAlert } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import WorldMap from "@/components/ui/world-map";
import { DemoAccount } from "./DemoAccount";

/** Only same-site relative paths are honoured, so the form can never bounce a signed-in user to another site. */
export const safeNext = (next: string | null) => (next && /^\/(?!\/|\\)[\w\-./]*$/.test(next) && !next.startsWith("/login") && !next.startsWith("/api") ? next : "/");

/** Illustrative payment corridors between acceptance hubs; decorative only. */
const corridors = [
  { start: { lat: 6.5244, lng: 3.3792 }, end: { lat: 51.5074, lng: -0.1278 } },     // Lagos – London
  { start: { lat: 51.5074, lng: -0.1278 }, end: { lat: 40.7128, lng: -74.006 } },   // London – New York
  { start: { lat: 40.7128, lng: -74.006 }, end: { lat: -23.5505, lng: -46.6333 } }, // New York – São Paulo
  { start: { lat: 6.5244, lng: 3.3792 }, end: { lat: -1.2921, lng: 36.8219 } },     // Lagos – Nairobi
  { start: { lat: -1.2921, lng: 36.8219 }, end: { lat: 25.2048, lng: 55.2708 } },   // Nairobi – Dubai
  { start: { lat: 25.2048, lng: 55.2708 }, end: { lat: 1.3521, lng: 103.8198 } },   // Dubai – Singapore
];

export function LoginForm() {
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const [username, setUsername] = useState(""); const [password, setPassword] = useState(""); const [showPassword, setShowPassword] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: form.get("username"), password: form.get("password") }) });
      if (res.ok) { window.location.assign(safeNext(new URLSearchParams(window.location.search).get("next"))); return; }
      const data = await res.json().catch(() => ({}));
      setError(data.error || `Sign-in failed (${res.status})`);
    } catch { setError("Cannot reach PayFlow. Check your connection and try again."); }
    setBusy(false);
  }

  return (
    <main className="pf-auth relative isolate flex min-h-dvh items-center justify-center overflow-hidden bg-background p-4 text-foreground sm:p-6 md:p-10">
      {/* Backdrop: the map is wider than a phone screen on purpose and is cropped rather than shrunk to a sliver. */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 flex items-center justify-center bg-[radial-gradient(60%_50%_at_50%_45%,var(--pf-glow),transparent)]">
        <WorldMap dots={corridors} className="w-[max(100%,60rem)] shrink-0 opacity-90" />
      </div>

      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="self-center rounded-md bg-[#0B1220] px-3 py-1.5 shadow-sm ring-1 ring-white/10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="PayFlow Acceptance Solution" height={36} className="block h-9 w-auto" />
        </div>

        <Card className="bg-card/90 shadow-lg backdrop-blur-md supports-[backdrop-filter]:bg-card/80">
          <CardHeader className="text-center">
            <h1 data-slot="card-title" className="text-xl leading-none font-semibold tracking-tight">Sign in</h1>
            <CardDescription>PayFlow operator access. Sandbox payments only.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} noValidate aria-busy={busy}>
              <FieldGroup>
                {error && (
                  <div role="alert" id="login-error" className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" /><span>{error}</span>
                  </div>
                )}
                <Field>
                  <FieldLabel htmlFor="username">Username</FieldLabel>
                  <Input id="username" name="username" autoComplete="username" required autoFocus value={username} onChange={(e) => setUsername(e.target.value)} aria-invalid={error ? true : undefined} aria-describedby={error ? "login-error" : undefined} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="password">Password</FieldLabel>
                  <div className="relative">
                    <Input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="pr-10" aria-invalid={error ? true : undefined} aria-describedby={error ? "login-error" : undefined} />
                    <Button type="button" variant="ghost" size="icon-sm" className="absolute top-0.5 right-0.5 cursor-pointer" onClick={() => setShowPassword((v) => !v)} aria-pressed={showPassword} aria-label={showPassword ? "Hide password" : "Show password"}>
                      {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                    </Button>
                  </div>
                </Field>
                <Field>
                  <Button type="submit" disabled={busy} className="cursor-pointer">
                    {busy && <Loader2 className="motion-safe:animate-spin" aria-hidden="true" />}
                    {busy ? "Signing in…" : "Sign in"}
                  </Button>
                </Field>
              </FieldGroup>
            </form>
            <div className="mt-6 empty:hidden"><DemoAccount disabled={busy} onUse={(c) => { setUsername(c.username); setPassword(c.password); setError(""); }} /></div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
