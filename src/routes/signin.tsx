import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/auth/AuthPage";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/signin")({
  head: () => pageHead("Sign In", "Bring your calendar, tasks and plans together with Calios."),
  component: () => <AuthPage mode="signin" />,
});
