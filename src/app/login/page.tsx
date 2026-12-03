import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { isFirebaseConfigured } from "@/lib/env";
import { getSession } from "@/lib/session";
import { isSetupComplete } from "@/lib/users";

export default async function LoginPage() {
  if (await getSession()) redirect("/ideas");

  // With no database configured there is nothing to log in to yet. Quick view still works.
  if (!isFirebaseConfigured()) return <LoginForm mode="unconfigured" />;

  return <LoginForm mode={(await isSetupComplete()) ? "login" : "setup"} />;
}
