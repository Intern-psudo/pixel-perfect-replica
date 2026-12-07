import { useState } from "react";
import { format, parseISO, isValid } from "date-fns";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { applySchedule, scheduleTime, type CalendarItem } from "@/data/calendar";
import { useTaskActions } from "./use-task-actions";
export type TaskDraft = { title: string; day: string; time: string; notes: string };
export function draftFor(item?: CalendarItem, initialDate?: Date): TaskDraft {
  return {
    title: item?.title ?? "",
    day: item?.start
      ? format(item.start, "yyyy-MM-dd")
      : initialDate
        ? format(initialDate, "yyyy-MM-dd")
        : "",
    time: item ? (scheduleTime(item) ?? "") : "",
    notes: item?.notes ?? "",
  };
}
export function itemFromDraft(draft: TaskDraft, item?: CalendarItem): CalendarItem | null {
  if (
    !draft.title.trim() ||
    (draft.day && !isValid(parseISO(draft.day))) ||
    (draft.time && !draft.day)
  )
    return null;
  const base: CalendarItem = {
    ...(item ?? {
      id: crypto.randomUUID(),
      category: "work",
      task: true,
      completed: false,
      createdAt: new Date(),
    }),
    title: draft.title.trim(),
    notes: draft.notes.trim(),
  };
  return applySchedule(
    base,
    draft.day ? { date: parseISO(draft.day), ...(draft.time ? { time: draft.time } : {}) } : null,
  );
}
export function TaskFields({
  draft,
  onChange,
  scheduleOnly = false,
}: {
  draft: TaskDraft;
  onChange: (draft: TaskDraft) => void;
  scheduleOnly?: boolean;
}) {
  return (
    <>
      {!scheduleOnly && (
        <label className="form-field">
          Title
          <input
            autoFocus
            required
            maxLength={500}
            value={draft.title}
            onChange={(e) => onChange({ ...draft, title: e.target.value })}
            placeholder="What needs to get done?"
          />
        </label>
      )}
      <div className="grid grid-cols-2 gap-3">
        <label className="form-field">
          Schedule date
          <input
            type="date"
            value={draft.day}
            onChange={(e) =>
              onChange({ ...draft, day: e.target.value, time: e.target.value ? draft.time : "" })
            }
          />
        </label>
        <label className="form-field">
          Time (optional)
          <input
            type="time"
            disabled={!draft.day}
            value={draft.time}
            onChange={(e) => onChange({ ...draft, time: e.target.value })}
          />
        </label>
      </div>
      {!scheduleOnly && (
        <label className="form-field">
          Notes
          <textarea
            rows={4}
            value={draft.notes}
            maxLength={10000}
            onChange={(e) => onChange({ ...draft, notes: e.target.value })}
            placeholder="Anything to keep in mind?"
          />
        </label>
      )}
    </>
  );
}
export function TaskDialog({
  item,
  initialDate,
  scheduleOnly = false,
  onClose,
  onSaved,
}: {
  item?: CalendarItem;
  initialDate?: Date;
  scheduleOnly?: boolean;
  onClose: () => void;
  onSaved?: (item: CalendarItem) => void;
}) {
  const [draft, setDraft] = useState(() => draftFor(item, initialDate));
  const [error, setError] = useState("");
  const [dirty, setDirty] = useState(false);
  const actions = useTaskActions();
  const close = () => {
    if (!dirty || window.confirm("Discard unsaved changes?")) onClose();
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent className="task-dialog">
        <DialogTitle>
          {scheduleOnly ? "Schedule task" : item ? "Edit task" : "Create task"}
        </DialogTitle>
        <DialogDescription>
          {scheduleOnly ? item?.title : "A little space for what needs to get done."}
        </DialogDescription>
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const next = itemFromDraft(draft, item);
            if (!next) {
              setError("Add a title and a valid schedule date to continue.");
              return;
            }
            if (item) actions.update(next);
            else actions.create(next);
            onSaved?.(next);
            onClose();
          }}
        >
          <TaskFields
            draft={draft}
            scheduleOnly={scheduleOnly}
            onChange={(d) => {
              setDraft(d);
              setDirty(true);
              setError("");
            }}
          />
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2 mt-2">
            <Button type="button" variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button type="submit">
              {scheduleOnly ? "Save schedule" : item ? "Save changes" : "Create task"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
