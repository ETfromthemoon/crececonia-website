import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockFinalize } = vi.hoisted(() => ({ mockFinalize: vi.fn() }));
vi.mock("@/lib/ebook-payment-finalization", () => ({ finalizeEbookPayment: mockFinalize }));
afterEach(() => vi.unstubAllEnvs());

const { mockSendEmail, mockPurchaseNotice, mockCapture, mockDecrement, mockRedeem, mockInsert, mockDelete } = vi.hoisted(() => ({
  mockSendEmail: vi.fn().mockResolvedValue(undefined),
  mockPurchaseNotice: vi.fn().mockResolvedValue(undefined),
  mockCapture: vi.fn().mockResolvedValue(undefined),
  mockDecrement: vi.fn().mockResolvedValue(undefined),
  mockRedeem: vi.fn().mockResolvedValue(true),
  mockInsert: vi.fn().mockResolvedValue({ error: null }),
  mockDelete: vi.fn().mockResolvedValue({ error: null }),
}));

vi.mock("@/lib/ebook-delivery-email", () => ({ sendEbookDeliveryEmail: mockSendEmail }));
vi.mock("@/lib/purchase-notification-email", () => ({ sendPurchaseNotification: mockPurchaseNotice }));
vi.mock("@/lib/posthog-server", () => ({ captureServerEvent: mockCapture }));
vi.mock("@/lib/ebook-pricing", () => ({ decrementCupo: mockDecrement }));
vi.mock("@/lib/discount-codes", () => ({ redeemDiscountCode: mockRedeem }));

let pendingResources: unknown = null;
let existingResources = new Set<string>();
let pendingMissingHasPurchase = false;
let pendingDiscount: string | null = null;
let existingToken: string | undefined;

function pendingChain() {
  const chain: Record<string, unknown> = {};
  chain.select = vi.fn(() => chain);
  chain.eq = vi.fn(() => chain);
  chain.maybeSingle = vi.fn().mockResolvedValue({
    data: pendingResources === null ? null : { resources: pendingResources, discount_code: pendingDiscount },
    error: null,
  });
  chain.delete = vi.fn(() => chain);
  chain.then = undefined;
  return chain;
}

function purchaseChain() {
  const chain: Record<string, unknown> = {};
  let resource = "";
  chain.select = vi.fn(() => chain);
  chain.eq = vi.fn((field: string, value: unknown) => {
    if (field === "resource") resource = String(value);
    return chain;
  });
  chain.maybeSingle = vi.fn(() => Promise.resolve({ data: existingResources.has(resource) ? { id: "existing", flow_token: existingToken } : null, error: null }));
  chain.limit = vi.fn(() => Promise.resolve({ data: pendingMissingHasPurchase ? [{ id: "existing" }] : [], error: null }));
  chain.insert = mockInsert;
  return chain;
}

vi.mock("@/lib/supabase", () => ({
  getSupabaseAdmin: () => ({
    from: (table: string) => {
      if (table === "ebook_pending_orders") {
        const chain = pendingChain();
        chain.delete = vi.fn(() => ({ eq: vi.fn(() => mockDelete()) }));
        return chain;
      }
      return purchaseChain();
    },
  }),
}));

const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

import { POST } from "@/app/api/flow/confirm/route";
import { FULL_COLLECTION } from "@/lib/full-collection";

const BOOK_1 = "ebook:de-cero-a-claude-en-una-semana";
const AGENTES = "ebook:agentes-de-ia";

function flowStatus(amount = 19_440, commerceOrder = "ebook-123-abc123") {
  mockFetch.mockResolvedValue({
    ok: true,
    json: async () => ({
      status: 2,
      payer: "comprador@test.com",
      amount,
      flowOrder: 99,
      commerceOrder,
    }),
  });
}

function webhook() {
  return new Request("https://test.com/api/flow/confirm", {
    method: "POST",
    body: new URLSearchParams({ token: "tok_pago" }),
  });
}

describe("POST /api/flow/confirm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("EBOOK_PAYMENT_FINALIZATION_ENABLED", "");
    pendingResources = null;
    existingResources = new Set();
    pendingMissingHasPurchase = false;
    pendingDiscount = null;
    existingToken = undefined;
    mockInsert.mockResolvedValue({ error: null });
    mockDelete.mockResolvedValue({ error: null });
    mockSendEmail.mockResolvedValue(undefined);
    flowStatus();
  });

  it("con flag usa transacción sin escrituras legacy ni envío directo", async () => {
    vi.stubEnv("EBOOK_PAYMENT_FINALIZATION_ENABLED", "true");
    mockFinalize.mockResolvedValue({ outcome: "finalized", jobId: "synthetic", resources: [BOOK_1, AGENTES], analytics: { discountCode: null, attribution: { utm_source: "instagram" } } });
    expect((await POST(webhook())).status).toBe(200);
    expect(mockFinalize).toHaveBeenCalledWith({ flowOrder: "99", commerceOrder: "ebook-123-abc123", email: "comprador@test.com", amount: 19440, token: "tok_pago", source: "webhook" });
    expect(mockInsert).not.toHaveBeenCalled(); expect(mockDelete).not.toHaveBeenCalled(); expect(mockDecrement).not.toHaveBeenCalled(); expect(mockRedeem).not.toHaveBeenCalled(); expect(mockSendEmail).not.toHaveBeenCalled();
    expect(mockPurchaseNotice).toHaveBeenCalledWith(expect.objectContaining({ items: [BOOK_1, AGENTES] }));
    expect(mockCapture).toHaveBeenCalledWith("ebook_purchase_confirmed", "ebook-order:ebook-123-abc123", expect.objectContaining({ utm_source: "instagram" }));
  });
  it("replay finalizado reconoce receipt sin pendiente ni repetir avisos", async () => {
    vi.stubEnv("EBOOK_PAYMENT_FINALIZATION_ENABLED", "true"); mockFinalize.mockResolvedValue({ outcome: "existing", jobId: "synthetic" });
    pendingResources = null; expect((await POST(webhook())).status).toBe(200);
    expect(mockSendEmail).not.toHaveBeenCalled(); expect(mockPurchaseNotice).not.toHaveBeenCalled(); expect(mockCapture).not.toHaveBeenCalled();
  });
  it("error del finalizador pide retry sin fallback ni detalles privados", async () => {
    vi.stubEnv("EBOOK_PAYMENT_FINALIZATION_ENABLED", "true"); mockFinalize.mockRejectedValue(new Error("buyer@example.test secret-token"));
    const logging = vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await POST(webhook())).status).toBe(500); expect(mockInsert).not.toHaveBeenCalled(); expect(mockSendEmail).not.toHaveBeenCalled();
    expect(JSON.stringify(logging.mock.calls)).not.toContain("secret-token"); logging.mockRestore();
  });

  it("solicita reintento si Flow no puede verificar el pago por HTTP", async () => {
    mockFetch.mockResolvedValueOnce({ ok: false, status: 503 });
    const res = await POST(webhook());
    expect(res.status).toBe(500);
    expect(await res.text()).toBe("RETRY");
    expect(mockInsert).not.toHaveBeenCalled();
    expect(mockDelete).not.toHaveBeenCalled();
    expect(mockSendEmail).not.toHaveBeenCalled();
  });

  it.each([null, {}, { code: 500 }, { status: "2" }, { status: 99 }])(
    "solicita reintento ante una respuesta Flow inválida: %j", async (payment) => {
      mockFetch.mockResolvedValueOnce({ ok: true, json: async () => payment });
      const res = await POST(webhook());
      expect(res.status).toBe(500);
      expect(mockInsert).not.toHaveBeenCalled();
      expect(mockDelete).not.toHaveBeenCalled();
      expect(mockSendEmail).not.toHaveBeenCalled();
    },
  );

  it.each([1, 3, 4])("reconoce el estado no pagado %i sin entregar ni mutar", async (status) => {
    mockFetch.mockResolvedValueOnce({ ok: true, json: async () => ({ status }) });
    const res = await POST(webhook());
    expect(res.status).toBe(200);
    expect(mockInsert).not.toHaveBeenCalled();
    expect(mockDelete).not.toHaveBeenCalled();
    expect(mockSendEmail).not.toHaveBeenCalled();
  });

  it("entrega los siete ebooks de una colección pagada aunque la confirmación llegue después del cierre", async () => {
    const clock = vi.spyOn(Date, "now").mockReturnValue(Date.parse(FULL_COLLECTION.endsAt) + 86_400_000);
    try {
      const order = "ebook-1785000000000-full26abc123";
      flowStatus(49990, order);
      pendingResources = FULL_COLLECTION.resources.map((resource, i) => ({ resource, tier: "regular", amount: i === 6 ? 7144 : 7141 }));
      expect((await POST(webhook())).status).toBe(200);
      expect(mockInsert).toHaveBeenCalledTimes(7);
      expect(mockSendEmail).toHaveBeenCalledWith(expect.objectContaining({
        grants: FULL_COLLECTION.resources.map(resource => ({ resource, token: "tok_pago" })),
      }));
      expect(mockCapture).toHaveBeenCalledWith("ebook_purchase_confirmed", `ebook-order:${order}`,
        expect.objectContaining({ amount: 49990, offer_id: FULL_COLLECTION.id, discount_percent: 67.2, item_count: 7 }));
    } finally { clock.mockRestore(); }
  });

  it("entrega el combo completo una vez, registra sus dos compras y emite un evento de orden", async () => {
    pendingResources = [
      { resource: BOOK_1, tier: "super-early", amount: 9_720, analytics_distinct_id: "019525c0-0000-7000-8000-000000000001", utm_source: "instagram", utm_campaign: "ebook-launch", fbclid: "click-id" },
      { resource: AGENTES, tier: "regular", amount: 9_720, analytics_distinct_id: "019525c0-0000-7000-8000-000000000001", utm_source: "instagram", utm_campaign: "ebook-launch", fbclid: "click-id" },
    ];

    const res = await POST(webhook());

    expect(res.status).toBe(200);
    expect(mockInsert).toHaveBeenCalledTimes(2);
    expect(mockDecrement).toHaveBeenCalledTimes(2);
    expect(mockSendEmail).toHaveBeenCalledWith({
      email: "comprador@test.com",
      grants: [
        { resource: BOOK_1, token: "tok_pago" },
        { resource: AGENTES, token: "tok_pago" },
      ],
    });
    expect(mockCapture).toHaveBeenCalledWith(
      "ebook_purchase_confirmed",
      "019525c0-0000-7000-8000-000000000001",
      expect.objectContaining({ item_count: 2, amount: 19_440, order_id: "ebook-123-abc123", utm_source: "instagram", utm_campaign: "ebook-launch" })
    );
    expect(mockPurchaseNotice).toHaveBeenCalledWith(expect.objectContaining({
      kind: "Ebook",
      buyerEmail: "comprador@test.com",
      amount: 19_440,
      orderId: "ebook-123-abc123",
    }));
    expect(mockDelete).toHaveBeenCalledOnce();
  });

  it("rechaza la entrega si el monto acreditado no coincide con el manifiesto", async () => {
    pendingResources = [{ resource: BOOK_1, tier: "regular", amount: 27_000 }];

    const res = await POST(webhook());

    expect(res.status).toBe(500);
    expect(mockInsert).not.toHaveBeenCalled();
    expect(mockSendEmail).not.toHaveBeenCalled();
  });

  it("no adivina el ebook por defecto cuando falta el manifiesto", async () => {
    const res = await POST(webhook());

    expect(res.status).toBe(500);
    expect(mockInsert).not.toHaveBeenCalled();
    expect(mockSendEmail).not.toHaveBeenCalled();
  });

  it("acepta un webhook tardío si la compra ya quedó registrada", async () => {
    pendingMissingHasPurchase = true;

    const res = await POST(webhook());

    expect(res.status).toBe(200);
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it("mantiene la orden pendiente y solicita reintento si falla el email", async () => {
    pendingResources = [
      { resource: BOOK_1, tier: "super-early", amount: 9_720 },
      { resource: AGENTES, tier: "regular", amount: 9_720 },
    ];
    mockSendEmail.mockRejectedValueOnce(new Error("Resend timeout"));

    const res = await POST(webhook());

    expect(res.status).toBe(500);
    expect(mockDelete).not.toHaveBeenCalled();
  });

  it("canjea el descuento de una compra pagada aunque falle el email, sin volver a canjearlo al reintentar", async () => {
    pendingResources = [{ resource: BOOK_1, tier: "regular", amount: 19_440 }];
    pendingDiscount = "TEST1234";
    mockSendEmail.mockRejectedValueOnce(new Error("Resend timeout"));

    expect((await POST(webhook())).status).toBe(500);
    expect(mockRedeem).toHaveBeenCalledExactlyOnceWith("TEST1234");
    expect(mockDelete).not.toHaveBeenCalled();

    existingResources.add(BOOK_1);
    expect((await POST(webhook())).status).toBe(200);
    expect(mockRedeem).toHaveBeenCalledOnce();
    expect(mockInsert).toHaveBeenCalledOnce();
  });

  it("entrega con el token persistido si una compra fue recuperada antes del reintento de Flow", async () => {
    pendingResources = [{ resource: BOOK_1, tier: "regular", amount: 19_440 }];
    existingResources.add(BOOK_1);
    existingToken = "recuperado-99";
    expect((await POST(webhook())).status).toBe(200);
    expect(mockSendEmail).toHaveBeenCalledWith({ email: "comprador@test.com", grants: [{ resource: BOOK_1, token: "recuperado-99" }] });
    expect(mockInsert).not.toHaveBeenCalled();
  });
});
