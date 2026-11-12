"use client";

import Link from "next/link";
import { useActionState } from "react";
import { AlertCircle, ArrowRight, BookOpen, Check, GraduationCap, Loader2 } from "lucide-react";
import { signup, type AuthState } from "../actions";
import { PasswordInput } from "@/components/password-input";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const ROLES = [
  { value: "student", label: "Student", description: "Learn AI & get research help", icon: BookOpen },
  { value: "expert", label: "Expert", description: "Mentor & guide researchers", icon: GraduationCap },
] as const;

export function SignupForm({ defaultRole = "student" }: { defaultRole?: "student" | "expert" }) {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(signup, {});
  const fe = state.fieldErrors ?? {};
  const v = state.values ?? {};

  return (
    <div>
      <h1 className="text-2xl font-semibold">Create your account</h1>
      <p className="mt-1.5 text-sm text-muted-foreground">
        Free to join. We&apos;ll send a 6-digit code to verify your email.
      </p>

      <form action={formAction} noValidate className="mt-8">
        <FieldGroup className="gap-5">
          {state.error && (
            <div
              role="alert"
              className="flex gap-2 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2.5 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              {state.error}
            </div>
          )}

          <Field data-invalid={!!fe.role || undefined}>
            <FieldLabel id="role-label">I want to join as</FieldLabel>
            <div role="radiogroup" aria-labelledby="role-label" className="grid grid-cols-2 gap-2.5">
              {ROLES.map((r) => (
                <label
                  key={r.value}
                  className="group relative flex cursor-pointer flex-col gap-1.5 rounded-xl border bg-card p-3.5 text-sm shadow-card transition-all hover:border-primary/40 has-checked:border-primary has-checked:bg-accent/60 has-checked:ring-1 has-checked:ring-primary has-focus-visible:ring-3 has-focus-visible:ring-ring/40"
                >
                  <input
                    type="radio"
                    name="role"
                    value={r.value}
                    defaultChecked={(v.role ?? defaultRole) === r.value}
                    className="peer sr-only"
                  />
                  <span className="absolute top-3 right-3 flex size-4 items-center justify-center rounded-full border bg-background text-primary-foreground transition-colors group-has-checked:border-primary group-has-checked:bg-primary">
                    <Check className="size-3 opacity-0 group-has-checked:opacity-100" strokeWidth={3} />
                  </span>
                  <span className="flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-has-checked:bg-primary group-has-checked:text-primary-foreground">
                    <r.icon className="size-4" />
                  </span>
                  <span className="font-semibold">{r.label}</span>
                  <span className="text-xs text-muted-foreground">{r.description}</span>
                </label>
              ))}
            </div>
            <FieldError>{fe.role}</FieldError>
          </Field>

          <Field data-invalid={!!fe.fullName || undefined}>
            <FieldLabel htmlFor="fullName">Full name</FieldLabel>
            <Input
              id="fullName"
              name="fullName"
              autoComplete="name"
              placeholder="Ayesha Khan"
              defaultValue={v.fullName}
              aria-invalid={!!fe.fullName || undefined}
              className="h-10"
              required
            />
            <FieldError>{fe.fullName}</FieldError>
          </Field>

          <Field data-invalid={!!fe.email || undefined}>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              defaultValue={v.email}
              aria-invalid={!!fe.email || undefined}
              className="h-10"
              required
            />
            <FieldError>{fe.email}</FieldError>
          </Field>

          <Field data-invalid={!!fe.phone || undefined}>
            <FieldLabel htmlFor="phone">
              Mobile number <span className="font-normal text-muted-foreground">(optional)</span>
            </FieldLabel>
            <Input
              id="phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+92 300 1234567"
              defaultValue={v.phone}
              aria-invalid={!!fe.phone || undefined}
              className="h-10"
            />
            {fe.phone ? (
              <FieldError>{fe.phone}</FieldError>
            ) : (
              <FieldDescription>Only used for urgent updates about your requests.</FieldDescription>
            )}
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field data-invalid={!!fe.password || undefined}>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <PasswordInput
                id="password"
                name="password"
                autoComplete="new-password"
                aria-invalid={!!fe.password || undefined}
                className="h-10"
                required
              />
              {fe.password ? <FieldError>{fe.password}</FieldError> : <FieldDescription>8+ characters</FieldDescription>}
            </Field>
            <Field data-invalid={!!fe.confirmPassword || undefined}>
              <FieldLabel htmlFor="confirmPassword">Confirm</FieldLabel>
              <PasswordInput
                id="confirmPassword"
                name="confirmPassword"
                autoComplete="new-password"
                aria-invalid={!!fe.confirmPassword || undefined}
                className="h-10"
                required
              />
              <FieldError>{fe.confirmPassword}</FieldError>
            </Field>
          </div>

          <Button type="submit" disabled={pending} className="h-10 w-full shadow-card">
            {pending ? <Loader2 className="animate-spin" /> : null}
            {pending ? "Creating account…" : "Create account"}
            {!pending && <ArrowRight data-icon="inline-end" />}
          </Button>
        </FieldGroup>
      </form>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
