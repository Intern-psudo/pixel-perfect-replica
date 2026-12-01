import { useState } from "react";
import { format, isAfter } from "date-fns";
import { X, CalendarDays, Square, CheckSquare, Clock3, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useWorkspace } from "@/components/layout/AppShell";
import { todayItems, timeRange, type CalendarItem } from "@/data/calendar";
export function AgendaEntry({
  item,
  onSelect,
}: {
  item: CalendarItem;
  onSelect: (item: CalendarItem) => void;
}) {
  return (
    <Button
      variant="ghost"
      className={`agenda-entry category-${item.task ? "task" : item.category} ${item.completed ? "completed" : ""}`}
      onClick={() => onSelect(item)}
    >
      <span className="agenda-icon">
        {item.task ? item.completed ? <CheckSquare /> : <Square /> : <CalendarDays />}
      </span>
      <span className="min-w-0">
        <span className="agenda-entry-title">{item.title}</span>
        <span className="agenda-entry-time">
          {item.start
            ? `${format(item.start, "EEE, MMM d")} · ${timeRange(item)}`
            : "No date scheduled"}
        </span>
      </span>
    </Button>
  );
}
export function AgendaSidebar({ onSelect }: { onSelect: (item: CalendarItem) => void }) {
  const { items, setAgendaOpen, date } = useWorkspace();
  const [all, setAll] = useState<{ title: string; items: CalendarItem[] } | null>(null);
  const today = todayItems(items, date);
  const upcoming = items
    .filter((i) => i.start && isAfter(i.start, new Date(new Date(date).setHours(23, 59, 59, 999))))
    .sort((a, b) => (a.start?.getTime() ?? 0) - (b.start?.getTime() ?? 0));
  const pending = items.filter((i) => i.task && !i.completed && i.start);
  const unscheduled = items.filter((i) => i.task && !i.start && !i.completed);
  const sections = [
    { title: "Today", items: today, limit: 3 },
    { title: "Upcoming", items: upcoming, limit: 2 },
    { title: "Pending tasks", items: pending, limit: 2 },
    { title: "Unscheduled", items: unscheduled, limit: 2 },
  ];
  return (
    <aside className="agenda-sidebar" aria-label="Smart agenda">
      <div className="agenda-heading">
        <h2>Your agenda</h2>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          aria-label="Close agenda"
          onClick={() => setAgendaOpen(false)}
        >
          <X />
        </Button>
      </div>
      <p className="agenda-date">{format(date, "EEEE, MMMM d")}</p>
      {sections.map((section) => (
        <section className="agenda-section" key={section.title}>
          <div className="agenda-section-heading">
            <h3>
              {section.title}
              <span>{section.items.length}</span>
            </h3>
            <Button
              variant="ghost"
              className="view-all"
              aria-label={`View all ${section.title.toLowerCase()}`}
              onClick={() => setAll(section)}
            >
              View all <ArrowUpRight className="!size-3" />
            </Button>
          </div>
          {section.items.slice(0, section.limit).map((item) => (
            <AgendaEntry key={item.id} item={item} onSelect={onSelect} />
          ))}
          {!section.items.length && (
            <p className="agenda-empty">Nothing here. A little room to breathe.</p>
          )}
        </section>
      ))}
      <div className="day-summary">
        <Clock3 />
        <div>
          <strong>A little space for what matters.</strong>
          <p>
            {today.filter((i) => !i.task).length} events and{" "}
            {today.filter((i) => i.task && !i.completed).length} tasks on your calendar today.
          </p>
        </div>
      </div>
      <Dialog
        open={!!all}
        onOpenChange={(open) => {
          if (!open) setAll(null);
        }}
      >
        <DialogContent>
          <DialogTitle>{all?.title}</DialogTitle>
          <DialogDescription>{all?.items.length ?? 0} items in your agenda</DialogDescription>
          <div className="max-h-[60vh] overflow-auto">
            {all?.items.map((item) => (
              <AgendaEntry
                key={item.id}
                item={item}
                onSelect={(i) => {
                  setAll(null);
                  onSelect(i);
                }}
              />
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </aside>
  );
}
