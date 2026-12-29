import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { fetchAll } from "./fetch-all";
import type { PlanId } from "../planes";
import type { Repo } from "./repo";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null;

function check<T>({ data, error }: { data: T; error: { message: string } | null }): T {
  if (error) throw new Error(error.message);
  return data;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export function supabaseRepo(db: SupabaseClient, userId: string): Repo {
  return {
    async load() {
      // Orden total (con desempate) para que las páginas no se salten ni repitan filas
      const [children, activities, routines, logs, sub, milestones, gift] = await Promise.all([
        fetchAll((from, to) => db.from("children").select("*").order("created_at").order("id").range(from, to)),
        fetchAll((from, to) => db.from("activities").select("*").order("id").range(from, to)),
        fetchAll((from, to) => db.from("daily_routines").select("*").order("routine_date", { ascending: false }).order("id").range(from, to)),
        fetchAll((from, to) => db.from("activity_logs").select("*").order("created_at", { ascending: false }).order("id").range(from, to)),
        db.from("subscriptions").select("plan,status,paid_until").maybeSingle(),
        // Si la tabla aún no se creó (etapa 14), la app abre igual, sin logros
        fetchAll((from, to) => db.from("child_milestones").select("*").order("child_id").order("milestone_id").range(from, to))
          .catch((e: Error) => { if (e.message.includes("child_milestones")) return []; throw e; }),
        db.from("premium_grants").select("until").order("until", { ascending: false }).limit(1).maybeSingle(),
      ]);
      const s = check(sub) as { plan: PlanId; status: string; paid_until: string | null } | null;
      return {
        giftUntil: (check(gift) as { until: string } | null)?.until ?? null,
        subscription: s && { plan: s.plan, status: s.status, paidUntil: s.paid_until },
        children: (children as any[]).map((c) => ({ id: c.id, name: c.name, birthDate: c.birth_date, gender: c.gender, interests: c.interests, hiddenHabits: c.hidden_habits, customHabits: c.custom_habits })),
        activities: (activities as any[]).map((a) => ({
          id: a.id, title: a.title, skill: a.skill, goal: a.goal, interests: a.interests, minMonths: a.min_months,
          maxMonths: a.max_months, duration: a.duration, energy: a.energy, materials: a.materials, steps: a.steps, safety: a.safety ?? undefined,
        })),
        routines: (routines as any[]).map((r) => ({ childId: r.child_id, date: r.routine_date, itemKey: r.item_key, slot: r.slot, activityId: r.activity_id, completed: r.completed, planned: r.planned, skipped: r.skip_order })),
        ratings: (logs as any[]).filter((l) => l.rating).map((l) => ({ childId: l.child_id, date: l.log_date, activityId: l.activity_id, rating: l.rating })),
        milestones: (milestones as any[]).map((m) => ({ childId: m.child_id, milestoneId: m.milestone_id, date: m.achieved_on })),
        notes: (logs as any[]).filter((l) => l.note).map((l) => ({ id: l.id, childId: l.child_id, date: l.log_date, text: l.note })),
      };
    },
    async saveChild(c) {
      check(await db.from("children").upsert({ id: c.id, user_id: userId, name: c.name, birth_date: c.birthDate, gender: c.gender, interests: c.interests, hidden_habits: c.hiddenHabits ?? [], custom_habits: c.customHabits ?? [] }));
    },
    async deleteChild(id) { check(await db.from("children").delete().eq("id", id)); },
    async saveRoutine(e) {
      check(await db.from("daily_routines").upsert({
        child_id: e.childId, routine_date: e.date, item_key: e.itemKey, slot: e.slot, activity_id: e.activityId,
        completed: e.completed, planned: !!e.planned, skip_order: e.skipped ?? null, completed_at: e.completed ? new Date().toISOString() : null,
      }, { onConflict: "child_id,routine_date,item_key" }));
    },
    async saveRating(r) {
      check(await db.from("activity_logs").upsert({ child_id: r.childId, log_date: r.date, activity_id: r.activityId, rating: r.rating },
        { onConflict: "child_id,log_date,activity_id" }));
    },
    async saveNote(n) { check(await db.from("activity_logs").upsert({ id: n.id, child_id: n.childId, log_date: n.date, note: n.text })); },
    async deleteNote(id) { check(await db.from("activity_logs").delete().eq("id", id)); },
    async setMilestone(a, achieved) {
      check(achieved
        ? await db.from("child_milestones").upsert({ child_id: a.childId, milestone_id: a.milestoneId, achieved_on: a.date })
        : await db.from("child_milestones").delete().eq("child_id", a.childId).eq("milestone_id", a.milestoneId));
    },
  };
}
