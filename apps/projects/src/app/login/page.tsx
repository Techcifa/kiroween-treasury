import { ensureSeeded } from "@/lib/seed";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  await ensureSeeded();
  return <LoginForm />;
}
