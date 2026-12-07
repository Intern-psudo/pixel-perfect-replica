import { lazy, Suspense, useEffect, useState } from "react";
import { TaskDetails } from "@/components/tasks/TaskDetails";
import { TaskDialog } from "@/components/tasks/TaskForm";
import { DemoMenu } from "@/components/layout/AppShell";
import { ClientOnly } from "@tanstack/react-router";
import { addDays, addMonths, format, startOfWeek, endOfWeek } from "date-fns";
import {
  Plus,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  PanelLeftClose,
  PanelRight,
  Moon,
  Sun,
  CalendarDays,
  Link2,
  Image,
  FileDown,
  Square,
  CircleHelp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useWorkspace } from "@/components/layout/AppShell";
import { AgendaSidebar } from "./AgendaSidebar";
import {
  CreationDialog,
  EventDetails,
  type CreationState,
  type CreationMode,
} from "./EventDialogs";
import type { CalendarItem, CalendarView } from "@/data/calendar";
const CalendarEngine = lazy(() => import("./CalendarEngine"));
const creationActions: { mode: CreationMode; icon: typeof Plus }[] = [
  { mode: "Paste URL", icon: Link2 },
  { mode: "Upload image", icon: Image },
  { mode: "Import iCal / ICS", icon: FileDown },
  { mode: "Create event", icon: CalendarDays },
  { mode: "Create task", icon: Square },
];
export function CalendarWorkspace() {
  const {
    date,
    setDate,
    view,
    setView,
    items,
    visible,
    dark,
    setDark,
    collapsed,
    setCollapsed,
    agendaOpen,
    setAgendaOpen,
    ready,
    schedulingId,
    setSchedulingId,
  } = useWorkspace();
  const scheduling = items.find((i) => i.id === schedulingId && i.task);
  useEffect(() => {
    if (scheduling?.start) setDate(scheduling.start);
  }, [scheduling?.start, setDate]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [taskDirty, setTaskDirty] = useState(false);
  const [creation, setCreation] = useState<CreationState | null>(null);
  const selected = items.find((i) => i.id === selectedId) ?? null;
  const navigate = (direction: number) =>
    setDate(
      view === "Month"
        ? addMonths(date, direction)
        : addDays(date, direction * (view === "Day" ? 1 : 7)),
    );
  const open = (item: CalendarItem) => {
    if (selectedId === item.id) return;
    if (taskDirty && !window.confirm("Discard unsaved changes?")) return;
    setTaskDirty(false);
    setSelectedId(item.id);
  };
  const range =
    view === "Day"
      ? format(date, "MMMM d")
      : view === "Month"
        ? format(date, "MMMM")
        : format(startOfWeek(date, { weekStartsOn: 1 }), "MMM d") +
          " – " +
          format(endOfWeek(date, { weekStartsOn: 1 }), "MMM d");
  const startCreation = (mode: CreationMode) => {
    const next = new Date(date);
    next.setHours(9, 0, 0, 0);
    setCreation({ mode, date: next });
  };
  return (
    <>
      <header className="workspace-heading">
        <div>
          <h1>Calendar</h1>
          <p>A little structure. A lot more focus.</p>
        </div>
        <div className="heading-actions">
          <Button
            variant="ghost"
            size="icon"
            className="desktop-only"
            title={collapsed ? "Expand navigation" : "Collapse navigation"}
            aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
            onClick={() => setCollapsed(!collapsed)}
          >
            <PanelLeftClose />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title={dark ? "Use light theme" : "Use dark theme"}
            aria-label={dark ? "Use light theme" : "Use dark theme"}
            onClick={() => setDark(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </Button>
          <DemoMenu />
          <span className="heading-divider" />
          <Button
            variant={agendaOpen ? "secondary" : "ghost"}
            size="icon"
            title={agendaOpen ? "Hide agenda" : "Show agenda"}
            aria-label={agendaOpen ? "Hide agenda" : "Show agenda"}
            aria-pressed={agendaOpen}
            onClick={() => setAgendaOpen(!agendaOpen)}
          >
            <PanelRight />
          </Button>
        </div>
      </header>
      <div className="workspace-body">
        <section className="calendar-main" aria-label="Calendar workspace">
          <div className="calendar-toolbar">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button className="gap-2" aria-label="Add to calendar">
                  <Plus />
                  Add
                  <ChevronDown className="!size-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-48">
                {creationActions.map(({ mode, icon: Icon }, i) => (
                  <div key={mode}>
                    {i === 3 && <DropdownMenuSeparator />}
                    <DropdownMenuItem onSelect={() => startCreation(mode)}>
                      <Icon className="mr-2 size-4" />
                      {mode}
                    </DropdownMenuItem>
                  </div>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <div className="date-navigation">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                aria-label="Previous date range"
                onClick={() => navigate(-1)}
              >
                <ChevronLeft />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                aria-label="Next date range"
                onClick={() => navigate(1)}
              >
                <ChevronRight />
              </Button>
            </div>
            <h2 className="date-range">
              {range} <span className="date-year">{format(date, "yyyy")}</span>
            </h2>
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-3 text-xs"
              onClick={() => setDate(new Date())}
            >
              Today
            </Button>
            <div className="view-switcher" role="group" aria-label="Calendar view">
              {(["Day", "Week", "Month", "Agenda"] as CalendarView[]).map((v) => (
                <Button
                  key={v}
                  variant="ghost"
                  className={`view-button ${v === view ? "selected" : ""}`}
                  aria-pressed={v === view}
                  onClick={() => setView(v)}
                >
                  {v}
                </Button>
              ))}
            </div>
          </div>
          <div className="calendar-container">
            <ClientOnly
              fallback={<div className="p-8 text-muted-foreground">Loading your calendar…</div>}
            >
              {ready && (
                <Suspense
                  fallback={<div className="p-8 text-muted-foreground">Loading your calendar…</div>}
                >
                  <CalendarEngine
                    date={date}
                    view={view}
                    items={items.filter((i) => visible.includes(i.category))}
                    onSelect={open}
                    onSlot={(slot) => setCreation({ mode: "Create event", date: slot })}
                  />
                </Suspense>
              )}
            </ClientOnly>
          </div>
          <footer className="calendar-footer">
            <span>
              <span className="status-dot" />
              All times in your local timezone
            </span>
            <span>
              <CalendarDays size={12} />
              {view === "Week"
                ? "A week of possibilities"
                : view === "Day"
                  ? "One day at a time"
                  : view === "Month"
                    ? "The bigger picture"
                    : "What’s coming up"}
            </span>
          </footer>
        </section>
        {agendaOpen && <AgendaSidebar onSelect={open} />}
      </div>
      <EventDetails
        item={selected?.task ? null : selected}
        onClose={() => setSelectedId(null)}
        onEdit={(item) => {
          setSelectedId(null);
          setCreation({
            mode: item.task ? "Create task" : "Create event",
            date: item.start ?? date,
            item,
          });
        }}
      />
      {selected?.task && (
        <TaskDetails
          calendar
          key={selected.id}
          item={selected}
          onDirtyChange={setTaskDirty}
          onClose={() => {
            setTaskDirty(false);
            setSelectedId(null);
          }}
          onSchedule={(t) => {
            setSelectedId(null);
            setSchedulingId(t.id);
          }}
        />
      )}
      {scheduling && (
        <TaskDialog
          item={scheduling}
          scheduleOnly
          initialDate={date}
          onClose={() => setSchedulingId(null)}
          onSaved={(t) => t.start && setDate(t.start)}
        />
      )}
      {creation &&
        (creation.mode === "Create task" ? (
          <TaskDialog
            {...(creation.item ? { item: creation.item } : {})}
            onClose={() => setCreation(null)}
          />
        ) : (
          <CreationDialog state={creation} onClose={() => setCreation(null)} />
        ))}
    </>
  );
}
