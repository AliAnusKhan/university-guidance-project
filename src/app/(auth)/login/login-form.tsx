"use client";

import Link from "next/link";
import { useActionState } from "react";
import { AlertCircle, ArrowRight, Loader2 } from "lucide-react";
import { login, type AuthState } from "../actions";
import { PasswordInput } from "@/components/password-input";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function LoginForm({ next, initialError }: { next?: string; initialError?: string }) {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(login, {
    error: initialError,
  });
  const email = state.values?.email ?? "";

  return (
    <div>
      <h1 className="text-2xl font-semibold">Welcome back</h1>
      <p className="mt-1.5 text-sm text-muted-foreground">Log in to continue to your dashboard.</p>

      <form action={formAction} noValidate className="mt-8">
        <input type="hidden" name="next" value={next ?? "/dashboard"} />
        <FieldGroup>
          {state.error && (
            <div
              role="alert"
              className="flex gap-2 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2.5 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <div>
                {state.error}
                {state.needsVerification && (
                  <Link
                    href={`/auth/verify?email=${encodeURIComponent(email)}`}
                    className="mt-1 block font-medium underline underline-offset-2"
                  >
                    Enter verification code →
                  </Link>
                )}
              </div>
            </div>
          )}
          <Field data-invalid={!!state.fieldErrors?.email || undefined}>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              defaultValue={email}
              aria-invalid={!!state.fieldErrors?.email || undefined}
              className="h-10"
              required
            />
            <FieldError>{state.fieldErrors?.email}</FieldError>
          </Field>
          <Field data-invalid={!!state.fieldErrors?.password || undefined}>
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <PasswordInput
              id="password"
              name="password"
              autoComplete="current-password"
              aria-invalid={!!state.fieldErrors?.password || undefined}
              className="h-10"
              required
            />
            <FieldError>{state.fieldErrors?.password}</FieldError>
          </Field>
          <Button type="submit" disabled={pending} className="h-10 w-full shadow-card">
            {pending ? <Loader2 className="animate-spin" /> : null}
            {pending ? "Logging in…" : "Log in"}
            {!pending && <ArrowRight data-icon="inline-end" />}
          </Button>
        </FieldGroup>
      </form>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        New here?{" "}
        <Link href="/signup" className="font-medium text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
