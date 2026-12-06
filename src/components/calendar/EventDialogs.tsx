import { useState } from "react";
import { addHours, format } from "date-fns";
import {
  CalendarDays,
  Clock3,
  MapPin,
  AlignLeft,
  Pencil,
  Trash2,
  CheckSquare,
  Square,
  Upload,
  Link2,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { categories, toggleTask, type CalendarItem, type Category } from "@/data/calendar";
import { useWorkspace } from "@/components/layout/AppShell";
export type CreationMode =
  "Create event" | "Create task" | "Paste URL" | "Upload image" | "Import iCal / ICS";
export type CreationState = { mode: CreationMode; date: Date; item?: CalendarItem };
export function EventDetails({
  item,
  onClose,
  onEdit,
}: {
  item: CalendarItem | null;
  onClose: () => void;
  onEdit: (item: CalendarItem) => void;
}) {
  const { setItems } = useWorkspace();
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <Sheet
        open={!!item}
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      >
        <SheetContent className="details-content bg-card">
          <SheetDescription className="mb-8 text-xs">
            {item?.task ? "Task details" : "Event details"}
          </SheetDescription>
          <SheetTitle>{item?.title}</SheetTitle>
          {item && (
            <>
              <span className={`detail-category category-${item.category}`}>
                <CalendarDays size={12} />
                {categories.find((c) => c.id === item.category)?.label}
              </span>
              <div className="detail-row">
                <CalendarDays />
                <div>
                  {item.start ? format(item.start, "EEEE, MMMM d, yyyy") : "Unscheduled"}
                  <small>
                    {item.start ? "On your calendar" : "Choose a time when you’re ready"}
                  </small>
                </div>
              </div>
              {item.start && (
                <div className="detail-row">
                  <Clock3 />
                  <div>
                    {format(item.start, "h:mm a")}
                    {item.end ? ` – ${format(item.end, "h:mm a")}` : ""}
                    <small>Local time</small>
                  </div>
                </div>
              )}
              {item.location && (
                <div className="detail-row">
                  <MapPin />
                  <div>{item.location}</div>
                </div>
              )}
              {item.notes && (
                <div className="detail-row">
                  <AlignLeft />
                  <div>{item.notes}</div>
                </div>
              )}
              {item.task && (
                <Button
                  variant="outline"
                  className="mt-6 w-full"
                  onClick={() => setItems((prev) => toggleTask(prev, item.id))}
                >
                  {item.completed ? <CheckSquare /> : <Square />}
                  {item.completed ? "Mark incomplete" : "Mark complete"}
                </Button>
              )}
              <div className="mt-8 flex gap-3">
                <Button variant="outline" className="flex-1" onClick={() => onEdit(item)}>
                  <Pencil />
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  className="text-destructive"
                  onClick={() => setConfirm(true)}
                >
                  <Trash2 />
                  Delete
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogTitle>Delete {item?.task ? "task" : "event"}?</DialogTitle>
          <DialogDescription>“{item?.title}” will be removed from your calendar.</DialogDescription>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (item) setItems((prev) => prev.filter((i) => i.id !== item.id));
                setConfirm(false);
                onClose();
              }}
            >
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
export function CreationDialog({ state, onClose }: { state: CreationState; onClose: () => void }) {
  const { setItems } = useWorkspace();
  const capture = ["Paste URL", "Upload image", "Import iCal / ICS"].includes(state.mode);
  const [title, setTitle] = useState(state.item?.title ?? "");
  const [date, setDate] = useState(format(state.item?.start ?? state.date, "yyyy-MM-dd'T'HH:mm"));
  const [end, setEnd] = useState(
    format(state.item?.end ?? addHours(state.date, 1), "yyyy-MM-dd'T'HH:mm"),
  );
  const [category, setCategory] = useState<Category>(state.item?.category ?? "work");
  const [location, setLocation] = useState(state.item?.location ?? "");
  const [notes, setNotes] = useState(state.item?.notes ?? "");
  const [error, setError] = useState("");
  const [captureInput, setCaptureInput] = useState("");
  const [captureReady, setCaptureReady] = useState(false);
  const [scheduled, setScheduled] = useState(state.mode !== "Create task" || !!state.item?.start);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const start = new Date(date);
    const finish = new Date(end);
    if (!title.trim()) {
      setError("Add a title to continue.");
      return;
    }
    if (
      scheduled &&
      (!Number.isFinite(start.getTime()) || !Number.isFinite(finish.getTime()) || finish <= start)
    ) {
      setError("The end time must be after the start time.");
      return;
    }
    const item: CalendarItem = {
      id: state.item?.id ?? crypto.randomUUID(),
      createdAt: state.item?.createdAt ?? new Date(),
      ...(state.item?.completedAt ? { completedAt: state.item.completedAt } : {}),
      title: title.trim(),
      category,
      task: state.item?.task ?? state.mode === "Create task",
      completed: state.item?.completed ?? false,
      ...(scheduled ? { start, end: finish } : {}),
      ...(location ? { location } : {}),
      ...(notes ? { notes } : {}),
    };
    setItems((prev) =>
      state.item ? prev.map((i) => (i.id === item.id ? item : i)) : [...prev, item],
    );
    onClose();
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto bg-card">
        <DialogTitle>
          {state.item ? "Edit " + (state.item.task ? "task" : "event") : state.mode}
        </DialogTitle>
        <DialogDescription>
          {capture
            ? "Capture preview · AI extraction isn’t connected in this version."
            : state.item
              ? "Make a little room for the right details."
              : "Something worth making time for."}
        </DialogDescription>
        {capture ? (
          <form
            className="grid gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              setCaptureReady(true);
            }}
          >
            {state.mode === "Paste URL" ? (
              <label className="form-field">
                URL
                <div className="relative">
                  <input
                    type="url"
                    required
                    placeholder="https://…"
                    value={captureInput}
                    onChange={(e) => setCaptureInput(e.target.value)}
                  />
                </div>
              </label>
            ) : (
              <label className="form-field">
                {state.mode === "Upload image" ? "Choose an image" : "Choose a calendar file"}
                <input
                  required
                  type="file"
                  accept={state.mode === "Upload image" ? "image/*" : ".ics,text/calendar"}
                  onChange={(e) => setCaptureInput(e.target.files?.[0]?.name ?? "")}
                />
              </label>
            )}
            {captureReady && (
              <p className="text-sm text-muted-foreground">
                {captureInput} is ready for preview. Import and extraction will be available in a
                later stage.
              </p>
            )}
            <Button type="submit">
              {state.mode === "Paste URL" ? <Link2 /> : <Upload />}Preview capture
            </Button>
          </form>
        ) : (
          <form onSubmit={submit} className="grid gap-4">
            <label className="form-field">
              Title
              <input
                required
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  state.mode === "Create task" ? "What needs to get done?" : "Event title"
                }
              />
            </label>
            {(state.mode === "Create task" || state.item?.task) && (
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={scheduled}
                  onChange={(e) => setScheduled(e.target.checked)}
                />
                Schedule on calendar
              </label>
            )}
            {scheduled && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="form-field">
                  Starts
                  <input
                    type="datetime-local"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </label>
                <label className="form-field">
                  Ends
                  <input
                    type="datetime-local"
                    required
                    value={end}
                    onChange={(e) => setEnd(e.target.value)}
                  />
                </label>
              </div>
            )}
            <label className="form-field">
              Calendar
              <select value={category} onChange={(e) => setCategory(e.target.value as Category)}>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="form-field">
              Location
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Add a location or meeting link"
              />
            </label>
            <label className="form-field">
              Notes
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Anything else to keep in mind?"
              />
            </label>
            {error && (
              <p role="alert" className="form-error">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" type="button" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit">{state.item ? "Save changes" : state.mode}</Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
