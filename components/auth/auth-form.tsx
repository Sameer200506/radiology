"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft, Check, ClipboardList, Loader2, ShieldCheck, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { useAuth } from "@/components/auth/auth-provider";
import { isFirebaseConfigured, missingFirebaseEnvKeys } from "@/lib/firebase/client";
import { safeRedirectTarget } from "@/lib/security/access";

export function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-dvh flex-col px-4 py-6 sm:px-6 sm:py-10">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5" aria-label="MedAssist AI home">
          <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-accent text-white shadow-[0_10px_24px_-10px_hsl(var(--brand)/0.8)]">
            <ActivityMark />
          </span>
          <span className="text-[0.9375rem] font-semibold tracking-tight text-ink">MedAssist AI</span>
        </Link>
        <ThemeToggle compact />
      </header>

      <div className="mx-auto flex w-full max-w-5xl flex-1 items-center py-8 sm:py-10">
        <div className="glass-strong grid w-full overflow-hidden rounded-[2rem] shadow-[var(--shadow-float)] lg:grid-cols-[1.05fr_1fr]">
          {/* Brand / value panel */}
          <aside className="relative hidden overflow-hidden border-r border-white/40 p-9 lg:flex lg:flex-col dark:border-white/5">
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[radial-gradient(120%_120%_at_0%_0%,hsl(var(--brand)/0.2),transparent_55%),radial-gradient(120%_120%_at_100%_100%,hsl(var(--accent)/0.18),transparent_55%)]"
            />
            <div aria-hidden="true" className="absolute -right-16 top-10 size-56 rounded-full bg-brand/20 blur-3xl motion-safe:animate-drift" />
            <div aria-hidden="true" className="absolute -bottom-20 -left-10 size-64 rounded-full bg-accent/20 blur-3xl motion-safe:animate-drift-slow" />

            <div className="relative flex flex-1 flex-col">
              <Badge tone="brand" className="w-fit gap-1.5">
                <Sparkles className="size-3" aria-hidden="true" />
                Clinical reasoning workspace
              </Badge>

              <h2 className="mt-7 text-[1.75rem] font-semibold leading-[1.15] tracking-tight text-ink">
                From first symptom to a structured report.
              </h2>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
                Guided history-taking, document review and an educational differential — kept
                private to your account.
              </p>

              <ul className="mt-8 space-y-4">
                {[
                  {
                    icon: ShieldCheck,
                    title: "Private by default",
                    body: "Assessments and uploads are scoped to your signed-in account.",
                  },
                  {
                    icon: ClipboardList,
                    title: "Built for clinical structure",
                    body: "Symptoms, history and imaging findings in one reviewable flow.",
                  },
                  {
                    icon: Sparkles,
                    title: "AI as a second reader",
                    body: "Suggestions are educational, cited and never a diagnosis.",
                  },
                ].map((item) => (
                  <li key={item.title} className="flex gap-3.5">
                    <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/50 bg-surface/60 text-brand shadow-sm backdrop-blur dark:border-white/10">
                      <item.icon className="size-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-medium text-ink">{item.title}</p>
                      <p className="mt-0.5 text-[0.8125rem] leading-relaxed text-muted">{item.body}</p>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-auto pt-10">
                <p className="text-[0.6875rem] font-medium uppercase tracking-[0.12em] text-subtle">
                  Educational use only
                </p>
              </div>
            </div>
          </aside>

          {/* Form panel */}
          <div className="p-6 sm:p-9">
            <h1 className="text-2xl font-semibold leading-tight tracking-tight text-ink sm:text-[1.75rem]">{title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">{subtitle}</p>
            <div className="mt-7">{children}</div>
            {footer ? (
              <>
                <Separator className="mt-7" />
                <div className="mt-6">{footer}</div>
              </>
            ) : null}
          </div>
        </div>
      </div>

      <p className="mx-auto max-w-md text-center text-xs leading-relaxed text-subtle">
        By continuing you accept that this is an educational tool and not a medical service.{" "}
        <Link href="/disclaimer" className="underline underline-offset-4 hover:text-ink">
          Read the disclaimer
        </Link>
        .
      </p>
    </div>
  );
}

function ActivityMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
      <path
        d="M3 12h4l3-8 4 16 3-8h4"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Inline, dismissible form-level error. Always paired with aria-live. */
export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      aria-live="polite"
      className="flex items-start gap-2 rounded-xl border border-critical/30 bg-critical/8 px-3.5 py-3 text-sm leading-relaxed text-ink"
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0 text-critical" aria-hidden="true" />
      {message}
    </p>
  );
}

export function FormSuccess({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p
      role="status"
      aria-live="polite"
      className="flex items-start gap-2 rounded-xl border border-good/30 bg-good/8 px-3.5 py-3 text-sm leading-relaxed text-ink"
    >
      <Check className="mt-0.5 size-4 shrink-0 text-good" aria-hidden="true" />
      {message}
    </p>
  );
}

/** Shared sign-in / sign-up form. */
export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, ready, signInGoogle, signInEmail, signUpEmail } = useAuth();

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [displayName, setDisplayName] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState<"google" | "email" | null>(null);
  const [completing, setCompleting] = React.useState(false);

  const redirectTo = safeRedirectTarget(searchParams.get("next"));
  const configured = isFirebaseConfigured();

  /**
   * Navigate once Firebase reports a signed-in user — but only after the
   * server confirms the session cookie survived the round trip.
   *
   * Previously this effect called `router.replace` the moment `user` appeared.
   * The session POST (`onIdTokenChanged` → /api/auth/session) is asynchronous,
   * so the navigation usually won the race: the proxy saw no cookie on
   * /dashboard and bounced straight back to /login, where the second effect
   * run showed "the browser could not keep the session". In dev, StrictMode's
   * double effect produced the same error without any navigation at all.
   *
   * Now the effect re-POSTs the fresh ID token and GETs the session back
   * before navigating. A failed confirmation keeps the user here with the
   * actionable cookies/HTTP message instead of a redirect loop.
   */
  const navigatedRef = React.useRef(false);

  React.useEffect(() => {
    if (!ready || !user) {
      navigatedRef.current = false;
      return;
    }
    if (navigatedRef.current) return;

    let cancelled = false;

    async function confirmAndRedirect() {
      setBusy(null);
      setCompleting(true);
      setError(null);

      const { ensureSessionCookie } = await import("@/lib/auth/client");

      let ok = false;
      for (let attempt = 0; attempt < 2 && !cancelled; attempt += 1) {
        try {
          ok = await ensureSessionCookie();
        } catch {
          ok = false;
        }
        if (ok || cancelled) break;
        // The Set-Cookie may still be settling, or the first token fetch raced
        // the POST. One short retry covers the transient case; a persistent
        // failure is a real cookie problem and should be reported, not looped.
        if (attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 600));
        }
      }

      if (cancelled) return;
      setCompleting(false);

      if (!ok) {
        setError(
          "You are signed in, but the browser could not keep the session. This usually means cookies are blocked for this site, or it is being opened over plain HTTP on a network address. Allow cookies for this site and try again.",
        );
        return;
      }

      navigatedRef.current = true;
      router.replace(redirectTo);
      router.refresh();
    }

    void confirmAndRedirect();

    return () => {
      cancelled = true;
    };
  }, [ready, user, router, redirectTo]);

  const runGoogle = async () => {
    setError(null);
    setBusy("google");
    const result = await signInGoogle();
    if (!result.ok) {
      setError(result.error ?? "Google sign-in failed. Please try again.");
      setBusy(null);
    }
  };

  const runEmail = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Enter your email address and password.");
      return;
    }
    if (mode === "signup" && password.length < 8) {
      setError("Choose a password with at least 8 characters.");
      return;
    }

    setBusy("email");
    const result =
      mode === "login"
        ? await signInEmail(email.trim(), password)
        : await signUpEmail(email.trim(), password, displayName.trim());

    if (!result.ok) {
      setError(result.error ?? "That did not work. Please try again.");
      setBusy(null);
      return;
    }
    // On success the auth provider redirect takes over.
  };

  if (!configured) {
    const missing = missingFirebaseEnvKeys();
    const isHosted = typeof window !== "undefined" && !["localhost", "127.0.0.1"].includes(
      window.location.hostname,
    );

    return (
      <div className="space-y-5">
        <div className="rounded-2xl border border-caution/30 bg-caution-soft/40 p-4">
          <p className="text-sm font-medium text-ink">Authentication is not configured yet</p>

          {missing.length > 0 ? (
            <div className="mt-3">
              <p className="text-xs font-medium uppercase tracking-wide text-subtle">
                Missing environment variables
              </p>
              <ul className="mt-1.5 space-y-1">
                {missing.map((key) => (
                  <li key={key} className="font-mono text-xs text-ink">
                    {key}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <p className="mt-3 text-sm leading-relaxed text-muted">
            Follow the setup guide in the project README to add them.
          </p>

          {/*
            NEXT_PUBLIC_* values are inlined when the app is BUILT, not when it
            runs. On a host like Vercel, saving the variable is not enough: the
            deployment still holds the old bundle until it is rebuilt. Saying so
            here saves a long hunt, because the variable list looks correct in
            the dashboard while the deployed page still reports it missing.
          */}
          {isHosted ? (
            <p className="mt-3 rounded-xl border border-caution/30 bg-caution-soft/30 p-3 text-xs leading-relaxed text-ink">
              <strong className="font-semibold">These values are baked in at build time.</strong> If
              you have just added or changed them, you must redeploy for the new bundle to pick
              them up — saving the variable alone changes nothing.
            </p>
          ) : (
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Then restart the dev server.
            </p>
          )}
        </div>
        <Button asChild variant="secondary" block>
          <Link href="/">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to the home page
          </Link>
        </Button>
      </div>
    );
  }

  const formDisabled = busy !== null || completing;

  return (
    <form onSubmit={runEmail} className="space-y-5" noValidate>
      <FormError message={error} />
      {completing && !error ? (
        <p
          role="status"
          aria-live="polite"
          className="glass flex items-center gap-2 rounded-xl px-3.5 py-3 text-sm text-muted"
        >
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          Completing sign-in…
        </p>
      ) : null}

      <Button
        type="button"
        variant="secondary"
        block
        onClick={runGoogle}
        disabled={formDisabled}
      >
        {busy === "google" || completing ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <GoogleMark />
        )}
        Continue with Google
      </Button>

      <div className="flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-[0.6875rem] font-medium uppercase tracking-[0.12em] text-subtle">or</span>
        <Separator className="flex-1" />
      </div>

      {mode === "signup" ? (
        <div className="space-y-1.5">
          <Label htmlFor="displayName">Name</Label>
          <Input
            id="displayName"
            name="name"
            type="text"
            autoComplete="name"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            placeholder="Optional"
            maxLength={80}
          />
        </div>
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="email">Email address</Label>
        <Input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          aria-describedby="email-hint"
        />
        <p id="email-hint" className="text-xs text-subtle">
          Used to sign in. Never shared with the AI provider.
        </p>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between gap-3">
          <Label htmlFor="password">Password</Label>
          {mode === "login" ? (
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-brand underline underline-offset-4"
            >
              Forgot password?
            </Link>
          ) : null}
        </div>
        <Input
          id="password"
          name="password"
          type="password"
          required
          minLength={mode === "signup" ? 8 : undefined}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aria-describedby={mode === "signup" ? "password-hint" : undefined}
        />
        {mode === "signup" ? (
          <p id="password-hint" className="text-xs text-subtle">
            At least 8 characters. Longer is better.
          </p>
        ) : null}
      </div>

      <Button
        type="submit"
        block
        size="lg"
        loading={busy === "email" || completing}
        disabled={formDisabled}
      >
        {mode === "login" ? "Sign in" : "Create account"}
      </Button>
    </form>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.02h3.88c2.27-2.09 3.54-5.17 3.54-8.89Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.08 7.95-2.91l-3.88-3.02c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.13A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.27a7.2 7.2 0 0 1 0-4.54V6.6H1.29a12 12 0 0 0 0 10.8l3.98-3.13Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.6l3.98 3.13C6.22 6.88 8.87 4.77 12 4.77Z"
      />
    </svg>
  );
}