import type { Metadata } from "next";
import { Suspense } from "react";
import { VerifyForm } from "./verify-form";

export const metadata: Metadata = { title: "Verify your email" };

async function VerifyWithEmail({ searchParams }: PageProps<"/auth/verify">) {
  const { email } = await searchParams;
  return <VerifyForm initialEmail={typeof email === "string" ? email : ""} />;
}

export default function VerifyPage(props: PageProps<"/auth/verify">) {
  return (
    <Suspense fallback={<VerifyForm initialEmail="" />}>
      <VerifyWithEmail {...props} />
    </Suspense>
  );
}
