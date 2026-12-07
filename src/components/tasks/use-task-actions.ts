import { toast } from "sonner";
import { useWorkspace } from "@/components/layout/AppShell";
import { applySchedule, toggleTask, type CalendarItem, type TaskSchedule } from "@/data/calendar";
export function useTaskActions() {
  const { setItems, demo } = useWorkspace();
  const create = (item: CalendarItem) => {
    setItems((p) => [...p, item]);
    toast.success("Task created.");
  };
  const update = (item: CalendarItem) => {
    setItems((p) => p.map((i) => (i.id === item.id ? item : i)));
    toast.success("Task updated.");
  };
  const complete = (id: string) => setItems((p) => toggleTask(p, id));
  const schedule = (item: CalendarItem, value: TaskSchedule | null) =>
    update(applySchedule(item, value));
  const remove = (item: CalendarItem) => {
    const sessionKey = demo.resetKey;
    setItems((p) => p.filter((i) => i.id !== item.id));
    toast("Task deleted.", {
      action: {
        label: "Undo",
        onClick: () => {
          // Root dismisses toasts on session end/restart; functional update avoids duplicating an existing record.
          if (sessionKey === demo.resetKey)
            setItems((p) => (p.some((i) => i.id === item.id) ? p : [...p, item]));
        },
      },
      duration: 7000,
    });
  };
  return { create, update, complete, schedule, remove };
}
