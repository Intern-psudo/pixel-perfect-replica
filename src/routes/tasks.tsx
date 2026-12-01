import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/layout/PlaceholderPage";
export const Route = createFileRoute("/tasks")({
  head: () => ({
    meta: [
      { title: "Tasks · feed_calendar" },
      { name: "description", content: "Your upcoming task workspace in feed_calendar." },
      { property: "og:title", content: "Tasks · feed_calendar" },
      { property: "og:description", content: "A focused home for your tasks, coming soon." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Tasks,
});
function Tasks() {
  return <PlaceholderPage name="Tasks" />;
}
