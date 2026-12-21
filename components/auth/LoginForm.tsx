"use client";
import { Eye, EyeOff, Loader2, TriangleAlert } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { DemoAccount } from "./DemoAccount";

/** Only same-site relative paths are honoured, so the form can never bounce a signed-in user to another site. */
export const safeNext = (next: string | null) => (next && /^\/(?!\/|\\)[\w\-./]*$/.test(next) && !next.startsWith("/login") && !next.startsWith("/api") ? next : "/");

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
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2 text-center">
        <h1 className="m-0 text-3xl leading-tight font-semibold tracking-tight">Sign in</h1>
        <p className="m-0 text-sm text-muted-foreground">PayFlow operator access. Sandbox payments only.</p>
      </header>

      <form onSubmit={submit} noValidate aria-busy={busy}>
        <FieldGroup className="gap-5">
          {error && (
            <div role="alert" id="login-error" className="flex items-start gap-2 rounded-md bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" /><span>{error}</span>
            </div>
          )}
          <Field className="gap-2">
            <FieldLabel htmlFor="username">Username</FieldLabel>
            <Input id="username" name="username" autoComplete="username" required autoFocus value={username} onChange={(e) => setUsername(e.target.value)} className="h-11" aria-invalid={error ? true : undefined} aria-describedby={error ? "login-error" : undefined} />
          </Field>
          <Field className="gap-2">
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <div className="relative">
              <Input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="h-11 pr-12" aria-invalid={error ? true : undefined} aria-describedby={error ? "login-error" : undefined} />
              <Button type="button" variant="ghost" size="icon" className="absolute top-0.5 right-0.5 size-10 cursor-pointer text-muted-foreground hover:bg-transparent hover:text-foreground" onClick={() => setShowPassword((v) => !v)} aria-pressed={showPassword} aria-label={showPassword ? "Hide password" : "Show password"}>
                {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
              </Button>
            </div>
          </Field>
          <Button type="submit" size="lg" disabled={busy} className="h-11 w-full cursor-pointer text-sm">
            {busy && <Loader2 className="motion-safe:animate-spin" aria-hidden="true" />}
            {busy ? "Signing in…" : "Sign in"}
          </Button>
        </FieldGroup>
      </form>

      <div className="empty:hidden"><DemoAccount disabled={busy} onUse={(c) => { setUsername(c.username); setPassword(c.password); setError(""); }} /></div>
    </div>
  );
}
