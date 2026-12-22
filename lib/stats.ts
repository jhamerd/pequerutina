import { daysAgo } from "./dates";
import type { Activity, RoutineEntry, Skill } from "./types";

const WEEKDAYS = ["D", "L", "M", "M", "J", "V", "S"] as const;
const ALL_SKILLS: Skill[] = ["motricidad_fina", "motricidad_gruesa", "lenguaje", "autonomia", "creatividad"];

export interface DaySummary { date: string; label: string; habits: number; activities: number; total: number }
export interface WeeklyStats {
  days: DaySummary[];
  activeDays: number;
  streak: number;
  totalActivities: number;
  totalHabits: number;
  bySkill: Record<Skill, number>;
}

function parseLocal(ymd: string): Date {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function weeklyStats(childId: string, todayDate: string, routines: RoutineEntry[], activities: Activity[]): WeeklyStats {
  const ref = parseLocal(todayDate);
  const byId = new Map(activities.map((a) => [a.id, a]));
  const completed = routines.filter((r) => r.childId === childId && r.completed && r.date <= todayDate);

  const dates = Array.from({ length: 7 }, (_, i) => daysAgo(6 - i, ref));
  const dateSet = new Set(dates);

  const byDate = new Map<string, { habits: number; activities: number }>();
  const bySkill: Record<Skill, number> = {
    motricidad_fina: 0,
    motricidad_gruesa: 0,
    lenguaje: 0,
    autonomia: 0,
    creatividad: 0,
  };

  for (const r of completed) {
    if (!dateSet.has(r.date)) continue;
    const cur = byDate.get(r.date) ?? { habits: 0, activities: 0 };
    if (r.activityId) {
      cur.activities += 1;
      const act = byId.get(r.activityId);
      if (act && ALL_SKILLS.includes(act.skill)) bySkill[act.skill] += 1;
    } else {
      cur.habits += 1;
    }
    byDate.set(r.date, cur);
  }

  const days: DaySummary[] = dates.map((d) => {
    const counts = byDate.get(d) ?? { habits: 0, activities: 0 };
    return {
      date: d,
      label: WEEKDAYS[parseLocal(d).getDay()],
      habits: counts.habits,
      activities: counts.activities,
      total: counts.habits + counts.activities,
    };
  });

  // Racha de días consecutivos con al menos un logro (cuenta desde hoy, o desde ayer si hoy aún no empieza)
  const completedDates = new Set(completed.map((r) => r.date));
  let streak = 0;
  const startOffset = completedDates.has(todayDate) ? 0 : 1;
  for (let i = startOffset; i < 30; i++) {
    if (completedDates.has(daysAgo(i, ref))) streak += 1;
    else break;
  }

  return {
    days,
    activeDays: days.filter((d) => d.total > 0).length,
    streak,
    totalActivities: days.reduce((sum, d) => sum + d.activities, 0),
    totalHabits: days.reduce((sum, d) => sum + d.habits, 0),
    bySkill,
  };
}
