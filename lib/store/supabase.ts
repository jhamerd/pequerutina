import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { daysAgo } from "../dates";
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
      const since = daysAgo(30);
      const [children, activities, routines, logs] = await Promise.all([
        db.from("children").select("*").order("created_at").then(check),
        db.from("activities").select("*").then(check),
        db.from("daily_routines").select("*").gte("routine_date", since).order("routine_date", { ascending: false }).then(check),
        db.from("activity_logs").select("*").order("log_date", { ascending: false }).order("created_at", { ascending: false }).limit(1000).then(check),
      ]);
      return {
        children: (children as any[]).map((c) => ({ id: c.id, name: c.name, birthDate: c.birth_date, gender: c.gender, interests: c.interests })),
        activities: (activities as any[]).map((a) => ({
          id: a.id, title: a.title, skill: a.skill, goal: a.goal, interests: a.interests, minMonths: a.min_months,
          maxMonths: a.max_months, duration: a.duration, energy: a.energy, materials: a.materials, steps: a.steps,
          safety: a.safety ?? undefined, custom: a.owner_id !== null,
        })),
        routines: (routines as any[]).map((r) => ({ childId: r.child_id, date: r.routine_date, itemKey: r.item_key, slot: r.slot, activityId: r.activity_id, completed: r.completed })),
        ratings: (logs as any[]).filter((l) => l.rating).map((l) => ({ childId: l.child_id, date: l.log_date, activityId: l.activity_id, rating: l.rating })),
        notes: (logs as any[]).filter((l) => l.note).map((l) => ({ id: l.id, childId: l.child_id, date: l.log_date, text: l.note })),
      };
    },
    async saveChild(c) {
      check(await db.from("children").upsert({ id: c.id, user_id: userId, name: c.name, birth_date: c.birthDate, gender: c.gender, interests: c.interests }));
    },
    async deleteChild(id) { check(await db.from("children").delete().eq("id", id)); },
    async saveActivity(a) {
      check(await db.from("activities").upsert({
        id: a.id, owner_id: userId, title: a.title, skill: a.skill, goal: a.goal, interests: a.interests,
        min_months: a.minMonths, max_months: a.maxMonths, duration: a.duration, energy: a.energy,
        materials: a.materials, steps: a.steps, safety: a.safety ?? null,
      }));
    },
    async deleteActivity(id) { check(await db.from("activities").delete().eq("id", id)); },
    async saveRoutine(e) {
      check(await db.from("daily_routines").upsert({
        child_id: e.childId, routine_date: e.date, item_key: e.itemKey, slot: e.slot, activity_id: e.activityId,
        completed: e.completed, completed_at: e.completed ? new Date().toISOString() : null,
      }, { onConflict: "child_id,routine_date,item_key" }));
    },
    async deleteRoutine(childId, date, itemKey) {
      check(await db.from("daily_routines").delete().eq("child_id", childId).eq("routine_date", date).eq("item_key", itemKey));
    },
    async saveRating(r) {
      check(await db.from("activity_logs").upsert({ child_id: r.childId, log_date: r.date, activity_id: r.activityId, rating: r.rating },
        { onConflict: "child_id,log_date,activity_id" }));
    },
    async addNote(n) { check(await db.from("activity_logs").insert({ id: n.id, child_id: n.childId, log_date: n.date, note: n.text })); },
    async updateNote(id, text) { check(await db.from("activity_logs").update({ note: text }).eq("id", id)); },
    async deleteNote(id) { check(await db.from("activity_logs").delete().eq("id", id)); },
  };
}
