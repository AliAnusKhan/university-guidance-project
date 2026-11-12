import { Suspense } from "react";
import { requireProfile } from "@/lib/auth";
import { AdminDashboard } from "./_components/admin-dashboard";
import { DashboardSkeleton } from "./_components/dashboard-skeleton";
import { ExpertDashboard } from "./_components/expert-dashboard";
import { StudentDashboard } from "./_components/student-dashboard";

export const metadata = { title: "Dashboard" };

async function DashboardContent({ searchParams }: PageProps<"/dashboard">) {
  const [profile, sp] = await Promise.all([requireProfile(), searchParams]);

  switch (profile.role) {
    case "admin":
      return (
        <AdminDashboard
          filter={typeof sp.status === "string" ? sp.status : "all"}
          q={typeof sp.q === "string" ? sp.q.slice(0, 100) : ""}
        />
      );
    case "expert":
      return <ExpertDashboard profile={profile} />;
    default:
      return <StudentDashboard profile={profile} />;
  }
}

export default function DashboardPage(props: PageProps<"/dashboard">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent {...props} />
    </Suspense>
  );
}
