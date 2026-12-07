import FullCalendar from "@fullcalendar/react";
import timeGridPlugin from "@fullcalendar/timegrid";
import dayGridPlugin from "@fullcalendar/daygrid";
import listPlugin from "@fullcalendar/list";
import interactionPlugin from "@fullcalendar/interaction";
import { useEffect, useRef } from "react";
import { format, isToday } from "date-fns";
import { CheckSquare, Square, MapPin, Video } from "lucide-react";
import { viewIds, type CalendarItem, type CalendarView } from "@/data/calendar";

type Props = {
  date: Date;
  view: CalendarView;
  items: CalendarItem[];
  onSelect: (item: CalendarItem) => void;
  onSlot: (date: Date) => void;
};
export default function CalendarEngine({ date, view, items, onSelect, onSlot }: Props) {
  const ref = useRef<FullCalendar>(null);
  const latest = useRef({ items, onSelect });
  latest.current = { items, onSelect };
  useEffect(() => {
    const api = ref.current?.getApi();
    if (api) {
      if (api.view.type !== viewIds[view]) api.changeView(viewIds[view], date);
      else api.gotoDate(date);
    }
  }, [date, view]);
  return (
    <FullCalendar
      ref={ref}
      plugins={[timeGridPlugin, dayGridPlugin, listPlugin, interactionPlugin]}
      initialView={viewIds[view]}
      initialDate={date}
      headerToolbar={false}
      height="100%"
      firstDay={1}
      nowIndicator
      allDaySlot
      allDayText="All day"
      slotMinTime="07:00:00"
      slotMaxTime="21:00:00"
      scrollTime="08:00:00"
      slotDuration="00:30:00"
      slotLabelInterval="01:00:00"
      slotLabelFormat={{ hour: "numeric", minute: "2-digit", hour12: true }}
      dayMaxEvents={3}
      eventMinHeight={30}
      eventShortHeight={44}
      slotEventOverlap={false}
      expandRows
      stickyHeaderDates
      events={items.flatMap((i) =>
        i.start
          ? [
              {
                id: i.id,
                title: i.title,
                start: i.start,
                allDay: !!i.allDay,
                ...(i.end ? { end: i.end } : {}),
                classNames: [
                  `category-${i.task ? "task" : i.category}`,
                  ...(i.completed ? ["event-completed"] : []),
                ],
                extendedProps: { item: i },
              },
            ]
          : [],
      )}
      dateClick={(arg) => onSlot(arg.date)}
      eventClick={(arg) => {
        const item = items.find((i) => i.id === arg.event.id);
        if (item) onSelect(item);
      }}
      dayHeaderContent={(arg) =>
        view === "Month" ? (
          format(arg.date, "EEE")
        ) : (
          <div className={`day-heading ${isToday(arg.date) ? "today" : ""}`}>
            <span>{format(arg.date, "EEE").toUpperCase()}</span>
            <strong>{format(arg.date, "d")}</strong>
          </div>
        )
      }
      eventDidMount={(arg) => {
        arg.el.tabIndex = 0;
        arg.el.setAttribute("role", "button");
        arg.el.setAttribute(
          "aria-label",
          `${arg.event.title}, ${arg.event.start ? format(arg.event.start, "EEEE h:mm a") : ""}`,
        );
        arg.el.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            const item = latest.current.items.find((i) => i.id === arg.event.id);
            if (item) latest.current.onSelect(item);
          }
        });
      }}
      eventContent={(arg) => {
        const item = items.find((i) => i.id === arg.event.id);
        if (!item) return null;
        const duration =
          item.start && item.end ? (item.end.getTime() - item.start.getTime()) / 60000 : 0;
        return (
          <div
            className="event-content"
            ref={(node) => {
              const eventElement = node?.closest(".fc-event");
              eventElement?.setAttribute(
                "aria-label",
                `${item.title}, ${item.start ? format(item.start, "EEEE h:mm a") : ""}`,
              );
            }}
          >
            <div className="event-title">
              {item.task ? item.completed ? <CheckSquare /> : <Square /> : null}
              <span>{item.title}</span>
            </div>
            {view !== "Month" && <div className="event-time">{arg.timeText}</div>}
            {duration >= 75 && item.location && view !== "Month" && (
              <div className="event-location">
                {item.location.includes("Meet") ? <Video /> : <MapPin />}
                {item.location}
              </div>
            )}
          </div>
        );
      }}
    />
  );
}
