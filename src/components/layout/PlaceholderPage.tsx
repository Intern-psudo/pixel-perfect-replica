import { Link } from "@tanstack/react-router";
import { ListTodo, Inbox, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
export function PlaceholderPage({ name }: { name: "Tasks" | "Inbox" | "Settings" }) {
  const Icon = name === "Tasks" ? ListTodo : name === "Inbox" ? Inbox : Settings;
  return (
    <section className="placeholder-page">
      <div>
        <Icon />
        <h1>{name}</h1>
        <p>
          {name === "Tasks"
            ? "Your dedicated task workspace is coming next. For now, manage scheduled and unscheduled tasks from your calendar."
            : name === "Inbox"
              ? "Your captures will have a home here. The calendar’s Add menu includes capture previews for this first version."
              : "Workspace settings are coming in a later stage. You can switch your calendar theme now from the top bar."}
        </p>
        <Button asChild>
          <Link to="/">Back to calendar</Link>
        </Button>
        <p className="mt-5 text-xs">Coming soon · V1 workspace</p>
      </div>
    </section>
  );
}
