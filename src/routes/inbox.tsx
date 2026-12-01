import { createFileRoute } from "@tanstack/react-router";
import { PlaceholderPage } from "@/components/layout/PlaceholderPage";
export const Route = createFileRoute("/inbox")({
  head: () => ({
    meta: [
      { title: "Inbox · feed_calendar" },
      { name: "description", content: "A future home for calendar captures in feed_calendar." },
      { property: "og:title", content: "Inbox · feed_calendar" },
      {
        property: "og:description",
        content: "Keep your calendar captures in one place, coming soon.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: InboxPage,
});
function InboxPage() {
  return <PlaceholderPage name="Inbox" />;
}
