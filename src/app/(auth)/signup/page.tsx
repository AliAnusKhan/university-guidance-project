import type { Metadata } from "next";
import { Suspense } from "react";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Sign up" };

async function SignupWithRole({ searchParams }: PageProps<"/signup">) {
  const { role } = await searchParams;
  return <SignupForm defaultRole={role === "expert" ? "expert" : "student"} />;
}

export default function SignupPage(props: PageProps<"/signup">) {
  return (
    <Suspense fallback={<SignupForm />}>
      <SignupWithRole {...props} />
    </Suspense>
  );
}
