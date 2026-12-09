import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { isFirebaseConfigured } from "@/lib/env";
import { getSession } from "@/lib/session";

export default async function LoginPage() {
  if (await getSession()) redirect("/ideas");

  // With no database configured there is nothing to log in to yet. Quick view still works.
  return <LoginForm unconfigured={!isFirebaseConfigured()} />;
}
