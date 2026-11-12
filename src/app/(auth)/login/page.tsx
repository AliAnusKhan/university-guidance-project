import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

const ERRORS: Record<string, string> = {
  confirmation_failed: "That confirmation link is invalid or has expired. Please try again.",};

async function LoginContent({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;
  const errorKey = typeof params.error === "string" ? params.error : undefined;

  return <LoginForm next={next} initialError={errorKey ? ERRORS[errorKey] : undefined} />;
}

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <Suspense fallback={<LoginForm />}>
      <LoginContent {...props} />
    </Suspense>
  );
}
