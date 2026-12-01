import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/layout/PlaceholderPage";
export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings · feed_calendar" },
      { name: "description", content: "Your feed_calendar workspace preferences, coming soon." },
      { property: "og:title", content: "Settings · feed_calendar" },
      {
        property: "og:description",
        content: "Make your calendar workspace your own, coming soon.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});
function SettingsPage() {
  return <PlaceholderPage name="Settings" />;
}
