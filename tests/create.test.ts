import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { DEFAULT_EBOOK_RESOURCE } from "@/lib/ebook-catalog";

// Las pruebas habituales no dependen del día en que se ejecuta la suite.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-06T12:00:00-03:00"));
});
afterEach(() => vi.useRealTimers());

const { mockGetCurrentPrice } = vi.hoisted(() => ({
  mockGetCurrentPrice: vi.fn().mockResolvedValue({
    price: 10800,
    tier: "super-early",
    remaining: 7,
    originalPrice: 27000,
  }),
}));
vi.mock("@/lib/ebook-pricing", () => ({ getCurrentPrice: mockGetCurrentPrice }));

const { mockPendingInsert, mockPendingDelete, mockValidateDiscount } = vi.hoisted(() => ({
  mockPendingInsert: vi.fn().mockResolvedValue({ error: null }),
  mockPendingDelete: vi.fn().mockResolvedValue({ error: null }),
  mockValidateDiscount: vi.fn(),
}));

vi.mock("@/lib/supabase", () => ({
  getSupabaseAdmin: () => ({
    from: () => ({
      insert: mockPendingInsert,
      delete: () => ({ eq: mockPendingDelete }),
    }),
  }),
}));

vi.mock("@/lib/discount-codes", () => ({
  validateDiscountCode: mockValidateDiscount,
}));

const { mockCaptureServerEvent } = vi.hoisted(() => ({
  mockCaptureServerEvent: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("@/lib/posthog-server", () => ({
  captureServerEvent: mockCaptureServerEvent,
}));

const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

function flowOk() {
  mockFetch.mockResolvedValue({
    ok: true,
    json: async () => ({ url: "https://sandbox.flow.cl/pay", token: "tok_ok" }),
  });
}

import { POST } from "@/app/api/flow/create/route";
import { FULL_COLLECTION } from "@/lib/full-collection";

function postJson(body: unknown) {
  return new Request("https://test.com/api/flow/create", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function flowBody() {
  return new URLSearchParams(mockFetch.mock.calls[0][1].body as string);
}

describe("POST /api/flow/create — 1 solo libro (comportamiento existente)", () => {
  beforeEach(() => vi.clearAllMocks());

  it.each([
    [DEFAULT_EBOOK_RESOURCE],
    [DEFAULT_EBOOK_RESOURCE, "ebook:claude-nivel-experto"],
  ])("persiste JSON válido con el adaptador real antes de abrir Flow (%s)", async (...resources) => {
    const { DatabaseQuery } = await vi.importActual<typeof import("@/lib/supabase")>("@/lib/supabase");
    let manifest: Array<{ resource: string; amount: number }> = [];
    const run = vi.fn(async (_sql: string, values: unknown[]) => {
      // Simulate the JSON column parser, not a successful insert regardless of input.
      if (typeof values[1] !== "string") throw new Error("invalid input syntax for type json");
      manifest = JSON.parse(values[1]);
      return [];
    });
    mockPendingInsert.mockImplementationOnce((payload) => new DatabaseQuery(run, "ebook_pending_orders").insert(payload));
    flowOk();

    const res = await POST(postJson({ email: "checkout@example.com", resources }));

    expect(res.status).toBe(200);
    expect(manifest.map((item) => item.resource)).toEqual(resources);
    expect(Number(flowBody().get("amount"))).toBe(manifest.reduce((sum, item) => sum + item.amount, 0));
    expect(run.mock.invocationCallOrder[0]).toBeLessThan(mockFetch.mock.invocationCallOrder[0]);
  });

  it("400 cuando no se pasa email", async () => {
    const res = await POST(postJson({ resources: [DEFAULT_EBOOK_RESOURCE] }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/email/i);
  });

  it("400 para email sin formato válido", async () => {
    const res = await POST(postJson({ email: "no-es-un-email", resources: [DEFAULT_EBOOK_RESOURCE] }));
    expect(res.status).toBe(400);
  });

  it("400 para body no-JSON", async () => {
    const res = await POST(
      new Request("https://test.com/api/flow/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "esto no es json",
      })
    );
    expect(res.status).toBe(400);
  });

  it("400 para email con espacios", async () => {
    const res = await POST(postJson({ email: "user @test.com", resources: [DEFAULT_EBOOK_RESOURCE] }));
    expect(res.status).toBe(400);
  });

  it("usa el libro por defecto si no se manda `resources` (cliente viejo)", async () => {
    flowOk();
    const res = await POST(postJson({ email: "user@test.com" }));
    expect(res.status).toBe(200);
    expect(mockGetCurrentPrice).toHaveBeenCalledWith(DEFAULT_EBOOK_RESOURCE);
  });

  it("502 cuando Flow API devuelve !ok", async () => {
    mockFetch.mockResolvedValue({ ok: false, json: async () => ({}) });
    const res = await POST(postJson({ email: "user@test.com", resources: [DEFAULT_EBOOK_RESOURCE] }));
    expect(res.status).toBe(502);
  });

  it("registra el rechazo de Flow sin exponer correo ni credenciales", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    mockFetch.mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ code: 123, message: `Invalid user@test.com ${process.env.FLOW_API_KEY}` }),
    });
    try {
      const res = await POST(postJson({ email: "user@test.com" }));
      expect(res.status).toBe(502);
      expect(log).toHaveBeenCalledWith("[flow/create] proveedor rechazó la orden", expect.objectContaining({
        status: 400, code: 123, message: "Invalid [redacted] [redacted]",
      }));
      expect(mockPendingDelete).toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });

  it("502 cuando Flow responde sin url o token", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ message: "respuesta inesperada" }),
    });
    const res = await POST(postJson({ email: "user@test.com", resources: [DEFAULT_EBOOK_RESOURCE] }));
    expect(res.status).toBe(502);
  });

  it("200 con redirectUrl cuando Flow responde correctamente", async () => {
    flowOk();
    const res = await POST(postJson({ email: "user@test.com", resources: [DEFAULT_EBOOK_RESOURCE] }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.redirectUrl).toContain("tok_ok");
    expect(body.redirectUrl).toContain("flow.cl");
  });

  it("redirectUrl combina url + token con formato correcto", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ url: "https://sandbox.flow.cl/pay", token: "tok_xyz" }),
    });
    const res = await POST(postJson({ email: "comprador@empresa.cl", resources: [DEFAULT_EBOOK_RESOURCE] }));
    const body = await res.json();
    expect(body.redirectUrl).toBe("https://sandbox.flow.cl/pay?token=tok_xyz");
  });

  it("500 cuando getCurrentPrice falla (Supabase caído)", async () => {
    mockGetCurrentPrice.mockRejectedValueOnce(new Error("DB down"));
    const res = await POST(postJson({ email: "user@test.com", resources: [DEFAULT_EBOOK_RESOURCE] }));
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error).toMatch(/precio/i);
  });

  it("cobra el monto con descuento cuando el código es válido", async () => {
    flowOk();
    mockValidateDiscount.mockResolvedValue({
      valid: true,
      code: "PROMO-ABC",
      type: "percent",
      amount: 50,
      finalPrice: 5400,
    });
    const res = await POST(
      postJson({ email: "user@test.com", resources: [DEFAULT_EBOOK_RESOURCE], discountCode: "promo-abc" })
    );
    expect(res.status).toBe(200);
    expect(flowBody().get("amount")).toBe("5400");
    expect(mockValidateDiscount).toHaveBeenCalledWith("promo-abc", 10800, DEFAULT_EBOOK_RESOURCE);
  });

  it("400 y no llama a Flow cuando el código es inválido", async () => {
    flowOk();
    mockValidateDiscount.mockResolvedValue({ valid: false, reason: "Este código venció." });
    const res = await POST(
      postJson({ email: "user@test.com", resources: [DEFAULT_EBOOK_RESOURCE], discountCode: "VENCIDO" })
    );
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/venció/i);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("ignora el precio base y usa finalPrice (no se puede pagar de menos por el cliente)", async () => {
    flowOk();
    mockValidateDiscount.mockResolvedValue({
      valid: true,
      code: "X",
      type: "fixed",
      amount: 800,
      finalPrice: 10000,
    });
    await POST(
      postJson({ email: "user@test.com", resources: [DEFAULT_EBOOK_RESOURCE], discountCode: "X", amount: 1 })
    );
    expect(flowBody().get("amount")).toBe("10000");
  });

  it("commerceOrder queda corto: no lleva el tier ni el código embebidos", async () => {
    flowOk();
    mockValidateDiscount.mockResolvedValue({
      valid: true,
      code: "PREFIJOLARGO-ABCD1234",
      type: "percent",
      amount: 10,
      finalPrice: 9720,
    });
    await POST(
      postJson({
        email: "user@test.com",
        resources: [DEFAULT_EBOOK_RESOURCE],
        discountCode: "PREFIJOLARGO-ABCD1234",
      })
    );
    const order = flowBody().get("commerceOrder") ?? "";
    expect(order).toMatch(/^ebook-\d+-[a-z0-9]+$/);
    expect(order).not.toContain("PREFIJOLARGO");
    expect(order).not.toContain("super-early");
  });

  it("no inicia Flow si falla el registro de la orden pendiente", async () => {
    flowOk();
    mockPendingInsert.mockResolvedValueOnce({ error: { message: "DB down" } });
    const res = await POST(postJson({ email: "user@test.com", resources: [DEFAULT_EBOOK_RESOURCE] }));
    expect(res.status).toBe(503);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("captura una orden de checkout canónica con resource, monto y cantidad de items", async () => {
    flowOk();
    const attribution = {
      utm_source: "instagram", utm_medium: "social", utm_campaign: "ebook-launch",
      utm_content: "creator-1", utm_term: "automatizacion", fbclid: "private-click-id",
      gclid: "private-google-click-id", email: "buyer@example.com",
    };
    await POST(postJson({ email: "user@test.com", resources: [DEFAULT_EBOOK_RESOURCE], analyticsDistinctId: "Sergio Pérez", analyticsAttribution: attribution }));
    expect(mockPendingInsert).toHaveBeenCalledWith(expect.objectContaining({
      resources: [expect.objectContaining({
        resource: DEFAULT_EBOOK_RESOURCE,
        utm_source: "instagram", utm_medium: "social", utm_campaign: "ebook-launch",
        utm_content: "creator-1", utm_term: "automatizacion",
      })],
    }));
    const saved = mockPendingInsert.mock.calls.at(-1)?.[0]?.resources?.[0] as Record<string, unknown>;
    expect(saved).not.toHaveProperty("fbclid");
    expect(saved).not.toHaveProperty("gclid");
    expect(saved).not.toHaveProperty("email");
    expect(saved).not.toHaveProperty("analytics_distinct_id");
    expect(mockCaptureServerEvent).toHaveBeenCalledWith(
      "ebook_checkout_created",
      expect.stringMatching(/^ebook-order:ebook-/),
      expect.objectContaining({
        resource: DEFAULT_EBOOK_RESOURCE,
        item_count: 1,
        has_discount_code: false,
        amount: 10800,
        order_id: expect.stringMatching(/^ebook-/),
        utm_source: "instagram",
        utm_campaign: "ebook-launch",
      })
    );
  });
});

describe("POST /api/flow/create — combos", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetCurrentPrice.mockImplementation(async (resource: string) => {
      if (resource === "ebook:agentes-de-ia") {
        return { price: 15000, tier: "regular", remaining: null, originalPrice: 15000 };
      }
      return { price: 10800, tier: "super-early", remaining: 7, originalPrice: 27000 };
    });
  });

  it("400 si algún resource no existe en el catálogo", async () => {
    flowOk();
    const res = await POST(
      postJson({ email: "user@test.com", resources: [DEFAULT_EBOOK_RESOURCE, "ebook:no-existe"] })
    );
    expect(res.status).toBe(400);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("400 si algún resource no existe en el catálogo real", async () => {
    flowOk();
    const res = await POST(
      postJson({ email: "user@test.com", resources: [DEFAULT_EBOOK_RESOURCE, "ebook:no-existe-2"] })
    );
    expect(res.status).toBe(400);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("400 si algún resource activo todavía no llegó a su visibleFrom (gating de lanzamiento)", async () => {
    // Los 3 libros nuevos del catálogo real tienen visibleFrom fijado al
    // 2026-08-07T20:50:00-04:00. Fija el reloj ANTES de esa hora para que
    // este test no dependa de en qué momento real se ejecuta — sin esto,
    // deja de probar el camino gateado apenas pasa esa fecha.
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-08-07T10:00:00-04:00"));
    flowOk();
    try {
      const res = await POST(
        postJson({ email: "user@test.com", resources: [DEFAULT_EBOOK_RESOURCE, "ebook:claude-nivel-experto"] })
      );
      expect(res.status).toBe(400);
      expect((await res.json()).error).toMatch(/no disponible/i);
      expect(mockFetch).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("200 con previewKey correcto: el dueño del sitio puede comprar antes del visibleFrom", async () => {
    const originalSecret = process.env.ADMIN_SECRET;
    process.env.ADMIN_SECRET = "test-secret-123";
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-08-07T10:00:00-04:00"));
    flowOk();
    try {
      const res = await POST(
        postJson({
          email: "user@test.com",
          resources: ["ebook:claude-nivel-experto"],
          previewKey: "test-secret-123",
        })
      );
      expect(res.status).toBe(200);
    } finally {
      vi.useRealTimers();
      process.env.ADMIN_SECRET = originalSecret;
    }
  });

  it("400 con previewKey incorrecto, aunque ADMIN_SECRET esté configurado", async () => {
    const originalSecret = process.env.ADMIN_SECRET;
    process.env.ADMIN_SECRET = "test-secret-123";
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-08-07T10:00:00-04:00"));
    flowOk();
    try {
      const res = await POST(
        postJson({
          email: "user@test.com",
          resources: ["ebook:claude-nivel-experto"],
          previewKey: "adivinando-cualquier-cosa",
        })
      );
      expect(res.status).toBe(400);
      expect(mockFetch).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
      process.env.ADMIN_SECRET = originalSecret;
    }
  });

  it("400 con previewKey correcto si ADMIN_SECRET no está configurado en el entorno", async () => {
    const originalSecret = process.env.ADMIN_SECRET;
    delete process.env.ADMIN_SECRET;
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-08-07T10:00:00-04:00"));
    flowOk();
    try {
      const res = await POST(
        postJson({
          email: "user@test.com",
          resources: ["ebook:claude-nivel-experto"],
          previewKey: "",
        })
      );
      expect(res.status).toBe(400);
      expect(mockFetch).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
      process.env.ADMIN_SECRET = originalSecret;
    }
  });

  it("400 si se manda discountCode junto con 2+ resources", async () => {
    flowOk();
    const res = await POST(
      postJson({
        email: "user@test.com",
        resources: [DEFAULT_EBOOK_RESOURCE, "ebook:agentes-de-ia"],
        discountCode: "PROMO",
      })
    );
    expect(res.status).toBe(400);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("400 si resources trae más entradas que el catálogo entero", async () => {
    flowOk();
    const res = await POST(
      postJson({
        email: "user@test.com",
        resources: Array(10).fill(DEFAULT_EBOOK_RESOURCE),
      })
    );
    expect(res.status).toBe(400);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("400 si algún elemento de resources no es un string", async () => {
    flowOk();
    const res = await POST(
      postJson({ email: "user@test.com", resources: [DEFAULT_EBOOK_RESOURCE, 12345] })
    );
    expect(res.status).toBe(400);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("400 si se repite el mismo libro dos veces en el combo", async () => {
    flowOk();
    const res = await POST(
      postJson({ email: "user@test.com", resources: [DEFAULT_EBOOK_RESOURCE, DEFAULT_EBOOK_RESOURCE] })
    );
    expect(res.status).toBe(400);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("200 y cobra con 10% de descuento un combo real de 2 libros después del lanzamiento", async () => {
    // Primera prueba de regresión end-to-end con el catálogo real de 4
    // libros (activado el 2026-08-07). Fija el reloj DESPUÉS de las 20:50
    // para que los 3 libros nuevos, gateados por visibleFrom, cuenten como
    // vivos — sin esto, isCatalogEntryLive rechazaría el combo antes de
    // llegar a la matemática de descuento que este test verifica.
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-08-07T21:00:00-04:00"));
    flowOk();
    try {
      const res = await POST(
        postJson({
          email: "user@test.com",
          resources: [DEFAULT_EBOOK_RESOURCE, "ebook:claude-nivel-experto"],
        })
      );
      expect(res.status).toBe(200);
      // El mock de getCurrentPrice de este describe devuelve 10800 para
      // cualquier resource que no sea "ebook:agentes-de-ia" — 2 × 10800 =
      // 21600 subtotal, 10% off (2 items) = 19440.
      expect(flowBody().get("amount")).toBe("19440");
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("POST /api/flow/create — promoción de noviembre", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.setSystemTime(new Date("2026-11-15T23:59:59-03:00"));
    mockGetCurrentPrice.mockResolvedValue({ price: 19700, tier: "regular", remaining: null, originalPrice: 19700 });
    flowOk();
  });

  it.each([
    [[DEFAULT_EBOOK_RESOURCE], 13790],
    [[DEFAULT_EBOOK_RESOURCE, "ebook:agentes-de-ia"], 24822],
    [["ebook:creacion-de-webs-con-ia", "ebook:creacion-de-webs-con-ia-parte-2", "ebook:creacion-de-webs-con-ia-parte-3", "ebook:creacion-de-webs-con-ia-parte-4"], 41370],
  ])("Flow y el manifiesto coinciden con el total publicado de %s", async (resources, total) => {
    const res = await POST(postJson({ email: "user@test.com", resources, expectedAmount: total }));
    expect(res.status).toBe(200);
    expect(Number(flowBody().get("amount"))).toBe(total);
    const pending = mockPendingInsert.mock.calls[0][0];
    expect(pending.resources.reduce((sum: number, item: { amount: number }) => sum + item.amount, 0)).toBe(total);
    expect(pending.discount_code).toBeNull();
  });

  it("rechaza un cupón adicional sin crear orden ni canjearlo", async () => {
    const res = await POST(postJson({ email: "user@test.com", discountCode: "EXTRA" }));
    expect(res.status).toBe(400);
    expect(mockValidateDiscount).not.toHaveBeenCalled();
    expect(mockPendingInsert).not.toHaveBeenCalled();
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("a medianoche rechaza el total antiguo antes de crear un cobro", async () => {
    vi.setSystemTime(new Date("2026-11-16T00:00:00-03:00"));
    const res = await POST(postJson({ email: "user@test.com", expectedAmount: 8950 }));
    expect(res.status).toBe(409);
    expect(mockPendingInsert).not.toHaveBeenCalled();
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("a medianoche permite pagar el nuevo precio una vez revisado", async () => {
    vi.setSystemTime(new Date("2026-11-16T00:00:00-03:00"));
    const res = await POST(postJson({ email: "user@test.com", expectedAmount: 19700 }));
    expect(res.status).toBe(200);
    expect(flowBody().get("amount")).toBe("19700");
  });
});

// La matemática pura del descuento por combo (10%/15%/20%) está cubierta de
// forma exhaustiva y aislada en tests/ebook-bundles.test.ts (computeBundleTotal
// es una función pura, no necesita mocks de Supabase/Flow). El test de arriba
// cubre el camino end-to-end con el catálogo real: gating por visibleFrom +
// validación de recursos + cálculo de monto, todo junto.


describe("checkout de la Colección Full", () => {
  beforeEach(() => vi.clearAllMocks());

  it.each([
    [FULL_COLLECTION.startsAt, 200],
    ["2026-12-06T23:59:59.999-03:00", 200],
    [FULL_COLLECTION.endsAt, 410],
    ["2026-11-30T23:59:59.999-03:00", 410],
  ])("valida el plazo en el servidor y conserva los siete permisos (%s)", async (at, status) => {
    const clock = vi.spyOn(Date, "now").mockReturnValue(Date.parse(String(at)));
    try {
      flowOk();
      const resources = [...FULL_COLLECTION.resources].reverse();
      const response = await POST(postJson({ email: "pack@example.com", offerId: FULL_COLLECTION.id, resources, expectedAmount: 49990 }));
      expect(response.status).toBe(status);
      if (status === 200) {
        const items = mockPendingInsert.mock.calls[0][0].resources as { resource: string; amount: number }[];
        expect(items.map(item => item.resource)).toEqual(resources);
        expect(items.every(item => Number.isSafeInteger(item.amount) && item.amount > 0)).toBe(true);
        expect(items.reduce((sum, item) => sum + item.amount, 0)).toBe(49990);
        expect(flowBody().get("amount")).toBe("49990");
        expect(flowBody().get("subject")).toBe(FULL_COLLECTION.title);
        expect(flowBody().get("commerceOrder")).toMatch(/^ebook-\d+-full26[a-z0-9]+$/);
        expect(Number(flowBody().get("timeout"))).toBe(Math.max(1, Math.floor((Date.parse(FULL_COLLECTION.endsAt) - Date.parse(String(at))) / 1000)));
      } else {
        expect(mockPendingInsert).not.toHaveBeenCalled();
        expect(mockFetch).not.toHaveBeenCalled();
      }
    } finally { clock.mockRestore(); }
  });

  it("rechaza una selección parcial y un importe distinto al publicado", async () => {
    const clock = vi.spyOn(Date, "now").mockReturnValue(Date.parse(FULL_COLLECTION.startsAt));
    try {
      const base = { email: "pack@example.com", offerId: FULL_COLLECTION.id };
      expect((await POST(postJson({ ...base, resources: FULL_COLLECTION.resources.slice(1) }))).status).toBe(400);
      expect((await POST(postJson({ ...base, resources: FULL_COLLECTION.resources, expectedAmount: 999 }))).status).toBe(409);
      expect(mockPendingInsert).not.toHaveBeenCalled();
    } finally { clock.mockRestore(); }
  });
});
