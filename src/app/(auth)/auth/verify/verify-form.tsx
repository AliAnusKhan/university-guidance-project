"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { AlertCircle, CheckCircle2, Loader2, MailCheck } from "lucide-react";
import { resendEmailOtp, verifyEmailOtp, type AuthState } from "../../actions";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@/components/ui/input-otp";

const COOLDOWN = 60;

export function VerifyForm({ initialEmail }: { initialEmail: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<AuthState, FormData>(verifyEmailOtp, {});
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState("");
  const [resend, setResend] = useState<AuthState>({});
  const [resending, startResend] = useTransition();
  const [cooldown, setCooldown] = useState(initialEmail ? COOLDOWN : 0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const fe = state.fieldErrors ?? {};

  return (
    <div>
      <span className="flex size-12 items-center justify-center rounded-xl bg-accent text-primary ring-8 ring-accent/40">
        <MailCheck className="size-6" strokeWidth={1.75} />
      </span>
      <h1 className="mt-6 text-2xl font-semibold">Check your inbox</h1>
      <p className="mt-1.5 text-sm text-muted-foreground">
        {initialEmail ? (
          <>
            We sent a 6-digit code to <span className="font-medium text-foreground">{initialEmail}</span>.
            Enter it below to activate your account.
          </>
        ) : (
          "Enter your email and the 6-digit code we sent you."
        )}
      </p>

      <form ref={formRef} action={formAction} noValidate className="mt-8">
        <FieldGroup>
          {state.error && (
            <div
              role="alert"
              className="flex gap-2 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2.5 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              {state.error}
            </div>
          )}

          {initialEmail ? (
            <input type="hidden" name="email" value={email} />
          ) : (
            <Field data-invalid={!!fe.email || undefined}>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={!!fe.email || undefined}
                className="h-10"
              />
              <FieldError>{fe.email}</FieldError>
            </Field>
          )}

          <Field data-invalid={!!fe.token || undefined}>
            <FieldLabel htmlFor="token">Verification code</FieldLabel>
            <InputOTP
              id="token"
              name="token"
              maxLength={6}
              pattern={REGEXP_ONLY_DIGITS}
              value={code}
              onChange={setCode}
              onComplete={() => formRef.current?.requestSubmit()}
              autoFocus={!!initialEmail}
              disabled={pending}
              containerClassName="justify-between"
            >
              <InputOTPGroup className="*:data-[slot=input-otp-slot]:size-12 *:data-[slot=input-otp-slot]:text-lg">
                <InputOTPSlot index={0} />
                <InputOTPSlot index={1} />
                <InputOTPSlot index={2} />
              </InputOTPGroup>
              <InputOTPSeparator />
              <InputOTPGroup className="*:data-[slot=input-otp-slot]:size-12 *:data-[slot=input-otp-slot]:text-lg">
                <InputOTPSlot index={3} />
                <InputOTPSlot index={4} />
                <InputOTPSlot index={5} />
              </InputOTPGroup>
            </InputOTP>
            <FieldError>{fe.token}</FieldError>
          </Field>

          <Button type="submit" disabled={pending || code.length < 6} className="h-10 w-full shadow-card">
            {pending && <Loader2 className="animate-spin" />}
            {pending ? "Verifying…" : "Verify email"}
          </Button>
        </FieldGroup>
      </form>

      <div className="mt-6 rounded-lg border bg-muted/40 px-4 py-3 text-sm">
        {resend.success ? (
          <p className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="size-4" /> {resend.success}
          </p>
        ) : resend.error ? (
          <p className="text-destructive">{resend.error}</p>
        ) : (
          <p className="text-muted-foreground">Didn&apos;t get it? Check spam, or request a new code.</p>
        )}
        <button
          type="button"
          disabled={resending || cooldown > 0 || !email}
          onClick={() =>
            startResend(async () => {
              const res = await resendEmailOtp(email);
              setResend(res);
              if (!res.error) setCooldown(COOLDOWN);
            })
          }
          className="mt-1 font-medium text-primary hover:underline disabled:cursor-not-allowed disabled:text-muted-foreground disabled:no-underline"
        >
          {resending ? "Sending…" : cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
        </button>
      </div>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        Wrong email?{" "}
        <Link href="/signup" className="font-medium text-primary hover:underline">
          Sign up again
        </Link>{" "}
        ·{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
