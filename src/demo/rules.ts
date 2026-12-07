export const INACTIVITY_LIMIT = 30 * 60 * 1000;
export const MAX_DURATION = 2 * 60 * 60 * 1000;
export const WARNING_TIME = 2 * 60 * 1000;
export type DemoClock = { startedAt: number; activityAt: number };
export function demoPhase(
  clock: DemoClock,
  now: number,
): "active" | "inactivity-warning" | "maximum-warning" | "expired" {
  const inactive = clock.activityAt + INACTIVITY_LIMIT - now;
  const maximum = clock.startedAt + MAX_DURATION - now;
  if (inactive <= 0 || maximum <= 0) return "expired";
  if (maximum <= WARNING_TIME) return "maximum-warning";
  if (inactive <= WARNING_TIME) return "inactivity-warning";
  return "active";
}
