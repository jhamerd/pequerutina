import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ACTIVITIES } from "../lib/activities";
import { nextRow, validSignature, type Preapproval, type Row } from "../lib/pagos/servidor";
import { FREE_IDS, isPremium } from "../lib/planes";

const mp = (status: string, extra: Partial<Preapproval> = {}): Preapproval =>
  ({ id: "p1", status, next_payment_date: "2027-02-01T00:00:00Z", auto_recurring: { transaction_amount: 14.9, currency_id: "PEN" }, ...extra });

describe("cobros", () => {
  it("activa al autorizar y conserva lo pagado al cancelar", () => {
    const on = nextRow(mp("authorized"), null, "u", "mensual")!;
    expect(on.paid_until).toBe("2027-02-01T00:00:00Z");
    const off = nextRow(mp("cancelled", { next_payment_date: "2030-01-01T00:00:00Z" }), on, "u", "mensual")!;
    expect([off.status, off.paid_until]).toEqual(["cancelled", on.paid_until]);
    expect(isPremium({ plan: "mensual", status: off.status, paidUntil: off.paid_until }, Date.parse("2027-01-15"))).toBe(true);
    expect(isPremium({ plan: "mensual", status: off.status, paidUntil: off.paid_until }, Date.parse("2027-02-02"))).toBe(false);
  });

  it("no activa con otro monto ni deja que un intento a medias pise una activa", () => {
    expect(nextRow(mp("authorized", { auto_recurring: { transaction_amount: 1, currency_id: "PEN" } }), null, "u", "mensual")).toBeNull();
    expect(nextRow(mp("authorized"), null, "u", "anual")).toBeNull();
    const active: Row = { user_id: "u", mp_preapproval_id: "otra", plan: "anual", status: "authorized", paid_until: null };
    expect(nextRow(mp("cancelled"), active, "u", "mensual")).toBeNull();
    expect(nextRow(mp("pending"), null, "u", "mensual")!.paid_until).toBeNull();
  });

  it("solo acepta avisos con la firma correcta", () => {
    const v1 = createHmac("sha256", "s").update("id:abc;request-id:r;ts:1;").digest("hex");
    expect(validSignature("s", `ts=1,v1=${v1}`, "r", "ABC")).toBe(true);
    expect(validSignature("s", `ts=2,v1=${v1}`, "r", "abc")).toBe(false);
    expect(validSignature("s", null, "r", "abc")).toBe(false);
  });

  it("el plan gratis cubre todas las edades y la base de datos usa la misma lista", () => {
    for (let m = 12; m <= 95; m++) {
      expect(ACTIVITIES.filter((a) => FREE_IDS.includes(a.id) && m >= a.minMonths && m <= a.maxMonths).length, `${m} meses`).toBeGreaterThanOrEqual(6);
    }
    const sql = readFileSync(new URL("../supabase/migracion-etapa11.sql", import.meta.url), "utf8");
    expect(sql).toContain(`id not in (${FREE_IDS.map((i) => `'${i}'`).join(",")})`);
  });
});
