import { useEffect, useRef, useState } from "react";
import { useBlocker } from "@tanstack/react-router";
import { ArrowLeft, X, CalendarDays, AlignLeft, Pencil, Trash2, Check, Square } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { type CalendarItem, scheduleLabel } from "@/data/calendar";
import { TaskFields, draftFor, itemFromDraft } from "./TaskForm";
import { useTaskActions } from "./use-task-actions";
export function TaskDetails({
  item,
  onClose,
  onSchedule,
  initialEdit = false,
  calendar = false,
  onDirtyChange,
}: {
  item: CalendarItem;
  onClose: () => void;
  onSchedule: (item: CalendarItem) => void;
  initialEdit?: boolean;
  calendar?: boolean;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const [editing, setEditing] = useState(initialEdit);
  const [draft, setDraft] = useState(() => draftFor(item));
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const actions = useTaskActions();
  useEffect(() => {
    heading.current?.focus();
  }, []);
  useEffect(() => {
    onDirtyChange?.(dirty);
  }, [dirty, onDirtyChange]);
  useBlocker({
    shouldBlockFn: () => dirty && !window.confirm("Discard unsaved changes?"),
    enableBeforeUnload: dirty,
  });
  const discard = () => !dirty || window.confirm("Discard unsaved changes?");
  return (
    <aside
      className={`task-details ${calendar ? "calendar-task-details" : ""}`}
      aria-label="Task details"
    >
      <header className="task-details-header">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Back to tasks"
          className="task-details-back"
          onClick={() => {
            if (discard()) onClose();
          }}
        >
          <ArrowLeft />
        </Button>
        <h2 ref={heading} tabIndex={-1}>
          Task Details
        </h2>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Close task details"
          onClick={() => {
            if (discard()) onClose();
          }}
        >
          <X />
        </Button>
      </header>
      <div className="task-details-body">
        {editing ? (
          <form
            className="grid gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              const next = itemFromDraft(draft, item);
              if (!next) {
                setError("Add a title and a valid date to continue.");
                return;
              }
              actions.update(next);
              setDirty(false);
              setEditing(false);
            }}
          >
            <TaskFields
              draft={draft}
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
            <div className="flex gap-2">
              <Button type="submit">Save changes</Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (discard()) {
                    setDirty(false);
                    setEditing(false);
                  }
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <>
            <span className="task-detail-eyebrow">{item.completed ? "COMPLETED" : "PENDING"}</span>
            <h3 className={item.completed ? "completed-title" : ""}>{item.title}</h3>
            <Button
              variant={item.completed ? "secondary" : "outline"}
              className="task-status-control"
              aria-pressed={!!item.completed}
              onClick={() => actions.complete(item.id)}
            >
              {item.completed ? <Check /> : <Square />}
              {item.completed ? "Completed" : "Mark complete"}
            </Button>
            <div className="task-detail-info">
              <CalendarDays />
              <div>
                <small>Schedule for</small>
                <p>{scheduleLabel(item)}</p>
                {item.start && <span>{format(item.start, "MMMM d, yyyy")}</span>}
              </div>
            </div>
            <div className="task-detail-info">
              <AlignLeft />
              <div>
                <small>Notes</small>
                <p className="whitespace-pre-wrap">{item.notes || "No notes added."}</p>
              </div>
            </div>
            <div className="task-detail-actions">
              <Button
                variant="outline"
                onClick={() => {
                  setDraft(draftFor(item));
                  setEditing(true);
                }}
              >
                <Pencil />
                Edit
              </Button>
              <Button variant="outline" onClick={() => onSchedule(item)}>
                <CalendarDays />
                Schedule
              </Button>
              <Button
                variant="ghost"
                className="text-destructive"
                onClick={() => {
                  actions.remove(item);
                  onClose();
                }}
              >
                <Trash2 />
                Delete
              </Button>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
