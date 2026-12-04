import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/auth/AuthPage";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/signup")({
  head: () => pageHead("Sign Up", "Bring your calendar, tasks and plans together with Calios."),
  component: () => <AuthPage mode="signup" />,
});
