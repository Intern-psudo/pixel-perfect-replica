import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/auth/AuthPage";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/forgot-password")({
  head: () =>
    pageHead("Forgot Password", "Bring your calendar, tasks and plans together with Calios."),
  component: () => <AuthPage mode="forgot" />,
});
