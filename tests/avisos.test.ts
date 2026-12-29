import { expect, it } from "vitest";
import { due, isPushEndpoint, localNow, type Sub } from "@/lib/avisos/reglas";
import { message, sameSecret } from "@/lib/avisos/servidor";

const sub = (x: Partial<Sub> = {}): Sub => ({ endpoint: "https://fcm.googleapis.com/a", user_id: "u", p256dh: "p", auth: "a", lang: "es", tz: "America/Lima",
  routine_hour: 8, game_hour: 18, last_routine: null, last_game: null, seen_at: "2026-12-29T12:00:00Z", ...x });
const at = (iso: string) => new Date(iso); // Lima es UTC-5

it("usa la hora local de la familia", () => {
  expect(localNow(at("2026-12-30T02:00:00Z"), "America/Lima")).toEqual({ date: "2026-12-29", hour: 21, sunday: false });
  expect(localNow(at("2026-12-29T13:00:00Z"), "zona/falsa").hour).toBe(8);
});

it("avisa la rutina y el juego a su hora, una sola vez al día", () => {
  expect(due(sub(), at("2026-12-29T13:05:00Z"))).toEqual([{ kind: "routine", date: "2026-12-29" }]);
  expect(due(sub(), at("2026-12-29T23:00:00Z"))).toEqual([{ kind: "game", date: "2026-12-29" }]);
  expect(due(sub({ last_routine: "2026-12-29" }), at("2026-12-29T13:15:00Z"))).toEqual([]);
  expect(due(sub(), at("2026-12-29T12:45:00Z"))).toEqual([]); // antes de la hora
  expect(due(sub(), at("2026-12-29T15:00:00Z"))).toEqual([]); // ya pasó
  expect(due(sub({ routine_hour: null }), at("2026-12-29T13:05:00Z"))).toEqual([]);
});

it("el domingo el juego se cambia por el resumen; sin abrir la app, solo llega ese", () => {
  const sunday = at("2027-01-03T23:00:00Z");
  expect(due(sub({ seen_at: "2027-01-02T00:00:00Z" }), sunday)).toEqual([{ kind: "summary", date: "2027-01-03" }]);
  const old = sub({ seen_at: "2026-12-01T00:00:00Z" });
  expect(due(old, at("2026-12-29T13:05:00Z"))).toEqual([]);
  expect(due(old, sunday)).toEqual([{ kind: "summary", date: "2027-01-03" }]);
});

it("solo envía a servicios de avisos conocidos", () => {
  expect(isPushEndpoint("https://web.push.apple.com/x")).toBe(true);
  expect(isPushEndpoint("https://updates.push.services.mozilla.com/x")).toBe(true);
  for (const bad of ["http://fcm.googleapis.com/x", "https://fcm.googleapis.com.evil.com/x", "https://localhost/x", "nada"]) expect(isPushEndpoint(bad)).toBe(false);
});

it("escribe el aviso en el idioma del celular y protege el reloj", () => {
  expect(message("pt", "routine", "Lia")).toMatchObject({ body: "Hora da rotina de Lia ⏰", url: "/rutina" });
  expect(message("xx", "summary", "Lía", 1).body).toContain("1 vez con Lía");
  expect(sameSecret("abc", "abc")).toBe(true);
  expect(sameSecret(null, "")).toBe(false);
  expect(sameSecret("abd", "abc")).toBe(false);
});
