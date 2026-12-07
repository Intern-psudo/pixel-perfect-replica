import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/auth/AuthPage";
import { useWorkspace } from "@/components/layout/AppShell";
import { CalendarWorkspace } from "@/components/calendar/CalendarWorkspace";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Calendar · Calios" },
      {
        name: "description",
        content:
          "Spend less time organizing your calendar and more time doing what matters. Your focused calendar workspace.",
      },
      { property: "og:title", content: "Calendar · Calios" },
      {
        property: "og:description",
        content:
          "Your events, tasks, and a little room for what matters. A calm calendar workspace.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  const { demo } = useWorkspace();
  return demo.active ? <CalendarWorkspace /> : <AuthPage mode="signin" />;
}
