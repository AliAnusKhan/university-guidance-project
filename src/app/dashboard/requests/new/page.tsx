import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireProfile } from "@/lib/auth";
import { PageHeader } from "../../_components/page-header";
import { NewRequestForm } from "./new-request-form";

export const metadata = { title: "New request" };

async function Guard() {
  const profile = await requireProfile();
  if (profile.role !== "student") redirect("/dashboard");
  return <NewRequestForm studentId={profile.id} />;
}

export default function NewRequestPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <Link
        href="/dashboard"
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Back to dashboard
      </Link>
      <PageHeader
        eyebrow="New request"
        title="What do you need help with?"
        description="Tell us about your task — it takes about two minutes."
      />
      <Suspense fallback={<div className="h-[720px] animate-pulse rounded-2xl border bg-card shadow-card" />}>
        <Guard />
      </Suspense>
    </div>
  );
}
