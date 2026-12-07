import { createFileRoute } from "@tanstack/react-router";
import { TaskWorkspace } from "@/components/tasks/TaskWorkspace";
import { pageHead } from "@/lib/page-head";
export const Route = createFileRoute("/tasks")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search["q"] === "string" ? search["q"] : "",
  }),
  head: () =>
    pageHead("Tasks", "A focused home for your tasks, schedule and daily progress in Calios."),
  component: TaskWorkspace,
});
