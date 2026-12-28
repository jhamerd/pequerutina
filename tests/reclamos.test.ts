import { expect, it } from "vitest";
import { parseComplaint } from "@/lib/reclamos";

const ok = { name: "Ana", docType: "DNI", docNumber: "12345678", address: "Av. 1", phone: "999", email: "ana@x.pe", goodType: "servicio", description: "Premium", kind: "reclamo", detail: "No cargó", request: "Devolución" };

it("acepta una hoja completa y normaliza monto e idioma", () => {
  expect(parseComplaint({ ...ok, amount: "14,90", lang: "xx" })).toMatchObject({ amount: "14.90", lang: "es", guardian: "" });
});

it("rechaza campos faltantes, correos múltiples, valores fuera de lista y textos largos", () => {
  for (const bad of [null, { ...ok, name: " " }, { ...ok, email: "a@x.pe,b@y.pe" }, { ...ok, kind: "otro" }, { ...ok, amount: "-1" }, { ...ok, detail: "x".repeat(3001) }, { ...ok, name: 5 }])
    expect(parseComplaint(bad)).toBeNull();
});
