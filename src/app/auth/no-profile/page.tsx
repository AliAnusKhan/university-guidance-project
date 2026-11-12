import { logout } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = { title: "Profile missing" };

export default function NoProfilePage() {
  return (
    <div className="flex min-h-svh items-center justify-center bg-muted p-6">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-xl">Profile not found</CardTitle>
          <CardDescription>
            You are signed in, but your account has no profile row yet. Run
            <code className="mx-1 rounded bg-muted px-1">supabase_schema.sql</code>
            in the Supabase SQL Editor (it backfills existing users), then log in again.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={logout}>
            <Button type="submit" className="w-full">
              Log out
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
