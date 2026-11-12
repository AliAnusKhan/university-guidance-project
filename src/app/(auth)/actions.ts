"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type Field = "fullName" | "email" | "phone" | "password" | "confirmPassword" | "role" | "token";

export type AuthState = {
  error?: string;
  success?: string;
  /** Login failed because the email is not confirmed yet. */
  needsVerification?: boolean;
  fieldErrors?: Partial<Record<Field, string>>;
  values?: { fullName?: string; email?: string; phone?: string; role?: string };
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9 ()-]{7,20}$/;
const OTP_RE = /^\d{6}$/;

function safeNext(next: FormDataEntryValue | null) {
  const value = typeof next === "string" ? next : "";
  // Only allow relative in-app paths to avoid open redirects.
  return value.startsWith("/") && !value.startsWith("//") ? value : "/dashboard";
}

function verifyUrl(email: string) {
  return `/auth/verify?email=${encodeURIComponent(email)}`;
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const values = { email };

  const fieldErrors: AuthState["fieldErrors"] = {};
  if (!EMAIL_RE.test(email)) fieldErrors.email = "Enter a valid email address.";
  if (!password) fieldErrors.password = "Password is required.";
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    if (error.code === "email_not_confirmed") {
      return {
        error: "Please verify your email address before logging in.",
        needsVerification: true,
        values,
      };
    }
    return { error: error.message, values };
  }

  redirect(safeNext(formData.get("next")));
}

export async function signup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const fullName = String(formData.get("fullName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");
  const role = String(formData.get("role") ?? "");
  const values = { fullName, email, phone, role };

  const fieldErrors: AuthState["fieldErrors"] = {};
  if (role !== "student" && role !== "expert") fieldErrors.role = "Choose how you want to join.";
  if (fullName.length < 2) fieldErrors.fullName = "Enter your full name.";
  if (!EMAIL_RE.test(email)) fieldErrors.email = "Enter a valid email address.";
  if (phone && !PHONE_RE.test(phone)) fieldErrors.phone = "Enter a valid mobile number, e.g. +92 300 1234567.";
  if (password.length < 8) fieldErrors.password = "Password must be at least 8 characters.";
  if (password !== confirmPassword) fieldErrors.confirmPassword = "Passwords do not match.";
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // Read by the handle_new_user trigger (role: student/expert only; phone optional).
      data: { full_name: fullName, role, phone: phone || null },
      emailRedirectTo: `${origin}/auth/confirm?next=/dashboard`,
    },
  });

  if (error) {
    return { error: error.message, values };
  }

  // Email confirmation disabled in Supabase -> a session is returned immediately.
  if (data.session) {
    redirect("/dashboard");
  }

  redirect(verifyUrl(email));
}

export async function verifyEmailOtp(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const token = String(formData.get("token") ?? "").replace(/\s/g, "");
  const values = { email };

  const fieldErrors: AuthState["fieldErrors"] = {};
  if (!EMAIL_RE.test(email)) fieldErrors.email = "Enter the email you signed up with.";
  if (!OTP_RE.test(token)) fieldErrors.token = "Enter the 6-digit code from your email.";
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  const supabase = await createClient();
  let { error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
  if (error) {
    // Older projects issue signup codes under the legacy "signup" type.
    ({ error } = await supabase.auth.verifyOtp({ email, token, type: "signup" }));
  }

  if (error) {
    const expired = error.code === "otp_expired";
    return {
      error: expired ? "That code is invalid or has expired. Request a new one below." : error.message,
      values,
    };
  }

  redirect("/dashboard");
}

export async function resendEmailOtp(email: string): Promise<AuthState> {
  const clean = email.trim();
  if (!EMAIL_RE.test(clean)) return { error: "Enter a valid email address first." };

  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: clean,
    options: { emailRedirectTo: `${origin}/auth/confirm?next=/dashboard` },
  });

  if (error) return { error: error.message };
  return { success: `A new code was sent to ${clean}.` };
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
