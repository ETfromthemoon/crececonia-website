import { getSupabaseAdmin } from "@/lib/supabase";
import { flowSign, getFlowBase } from "@/lib/flow";
import { decrementCupo, type Tier } from "@/lib/ebook-pricing";
import { redeemDiscountCode } from "@/lib/discount-codes";
import { sendEbookDeliveryEmail } from "@/lib/ebook-delivery-email";
import { getOfferIdForResources } from "@/lib/ebook-offers";
import { FULL_COLLECTION, isFullCollection } from "@/lib/full-collection";
import { getCatalogEntry } from "@/lib/ebook-catalog";
import { getComboDiscountPercent } from "@/lib/ebook-bundles";
import { captureServerEvent } from "@/lib/posthog-server";
import { sendPurchaseNotification } from "@/lib/purchase-notification-email";
import { isEbookFinalizationEnabled } from "@/lib/ebook-payment-finalization-core";
import { sanitizeAnalyticsAttribution, sanitizeAnalyticsDistinctId, type AnalyticsAttribution } from "@/lib/analytics-privacy";

interface FlowPayment {
  status: number;
  payer: string;
  amount: string | number;
  flowOrder: number;
  commerceOrder: string;
}

interface PendingResource extends AnalyticsAttribution {
  resource: string;
  tier: Tier;
  amount: number;
  analytics_distinct_id?: string;
  pricing_variant?: string;
}

async function getPaymentStatus(token: string): Promise<FlowPayment> {
  const apiKey = process.env.FLOW_API_KEY!;
  const secretKey = process.env.FLOW_SECRET_KEY!;
  const params = { apiKey, token };
  const s = flowSign(params, secretKey);
  const url = `${getFlowBase()}/payment/getStatus?apiKey=${apiKey}&token=${token}&s=${s}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Flow no pudo verificar el pago (HTTP ${res.status}).`);
  const payment: unknown = await res.json();
  if (!payment || typeof payment !== "object" || !("status" in payment) ||
      typeof payment.status !== "number" || ![1, 2, 3, 4].includes(payment.status)) {
    throw new Error("Flow devolvió un estado de pago inválido.");
  }
  return payment as FlowPayment;
}

function isPendingResource(value: unknown): value is PendingResource {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.resource === "string" &&
    typeof item.tier === "string" &&
    typeof item.amount === "number" &&
    Number.isSafeInteger(item.amount) &&
    item.amount > 0
  );
}

function retry(message: string, _error?: unknown): Response {
  // Driver/provider errors can contain signed URLs, recipients or download tokens.
  console.error(`[flow/confirm] ${message}`);
  // Una orden incompleta debe quedar pendiente para que Flow pueda reintentar;
  // nunca se responde OK fingiendo que ya fue entregada.
  return new Response("RETRY", { status: 500 });
}

function offerAnalytics(resources: string[], commerceOrder: string, paid: number) {
  if (/^ebook-\d+-full26[a-z0-9]+$/.test(commerceOrder) && isFullCollection(resources) && paid === FULL_COLLECTION.price) {
    const regular = resources.reduce((sum, resource) => {
      const entry = getCatalogEntry(resource);
      return sum + (entry?.active ? entry.tierPrices.regular : 0);
    }, 0);
    return { offer_id: FULL_COLLECTION.id, discount_percent: regular ? Math.round((1 - paid / regular) * 1000) / 10 : undefined };
  }
  return { offer_id: getOfferIdForResources(resources), discount_percent: getComboDiscountPercent(resources.length, resources) };
}

export async function POST(request: Request) {
  try {
    const params = new URLSearchParams(await request.text());
    const token = params.get("token");
    if (!token) return new Response("OK", { status: 200 });

    const payment = await getPaymentStatus(token);
    if (payment.status !== 2) return new Response("OK", { status: 200 });

    const buyerEmail = payment.payer;
    const paidAmount = Number(payment.amount);
    if (!buyerEmail || !Number.isSafeInteger(paidAmount) || paidAmount <= 0) {
      return retry("respuesta de pago inválida de Flow");
    }

    if (isEbookFinalizationEnabled()) {
      // Never fall through to legacy writes or direct email if finalization fails.
      try {
        if (!Number.isSafeInteger(payment.flowOrder) || payment.flowOrder <= 0) throw new Error("Invalid order");
        const { finalizeEbookPayment } = await import("@/lib/ebook-payment-finalization");
        const finalized = await finalizeEbookPayment({ flowOrder: String(payment.flowOrder), commerceOrder: payment.commerceOrder,
          email: buyerEmail, amount: paidAmount, token, source: "webhook" });
        if (finalized.outcome === "finalized") {
          // Ancillary events are best effort, never a reason to resend the buyer email.
          try { await sendPurchaseNotification({ kind: "Ebook", buyerEmail, amount: paidAmount, orderId: payment.commerceOrder, items: finalized.resources ?? [] }); }
          catch { console.error("[flow/confirm] notificación interna pendiente de revisión"); }
          const resources = finalized.resources ?? [];
          try { await captureServerEvent("ebook_purchase_confirmed", sanitizeAnalyticsDistinctId(finalized.analytics?.distinctId) ?? `ebook-order:${payment.commerceOrder}`, {
            amount: paidAmount, order_id: payment.commerceOrder, resource: resources[0], resources, item_count: resources.length,
            discount_code: finalized.analytics?.discountCode, pricing_variant: finalized.analytics?.pricingVariant,
            ...(finalized.analytics?.attribution ?? {}),
            ...offerAnalytics(resources, payment.commerceOrder, paidAmount),
          }); }
          catch { console.error("[flow/confirm] analytics no confirmado"); }
        }
        return new Response("OK", { status: 200 });
      } catch {
        return retry("finalización transaccional pendiente de reintento");
      }
    }

    const db = getSupabaseAdmin();
    const commerceOrder = payment.commerceOrder ?? "";
    const { data: pending, error: pendingError } = await db
      .from("ebook_pending_orders")
      .select("resources, discount_code")
      .eq("commerce_order", commerceOrder)
      .maybeSingle();

    if (pendingError) return retry(`no se pudo leer el manifiesto ${commerceOrder}`, pendingError.message);

    if (!pending) {
      // Si el webhook llega tarde después de una entrega correcta, la orden ya
      // no existe pero sus compras sí. En cualquier otro caso es inseguro
      // adivinar qué ebook se cobró.
      const { data: existing, error } = await db
        .from("ebook_purchases")
        .select("id")
        .eq("flow_order", payment.flowOrder)
        .limit(1);
      if (error) return retry(`no se pudo revisar la idempotencia ${commerceOrder}`, error.message);
      if (existing && existing.length > 0) return new Response("OK", { status: 200 });
      return retry(`pago sin manifiesto de entrega ${commerceOrder}`);
    }

    const resources = Array.isArray(pending.resources)
      ? pending.resources.filter(isPendingResource)
      : [];
    const expectedAmount = resources.reduce((sum, item) => sum + item.amount, 0);
    if (resources.length === 0 || resources.length !== pending.resources.length || expectedAmount !== paidAmount) {
      return retry(`el manifiesto no coincide con el pago ${commerceOrder}`);
    }

    const discountCode: string | null = pending.discount_code ?? null;
    let existingPurchasesFound = false;
    const inserted: PendingResource[] = [];
    const grants: Array<{ resource: string; token: string }> = [];

    for (const item of resources) {
      const { data: existing, error: existingError } = await db
        .from("ebook_purchases")
        .select("id, flow_token")
        .eq("flow_order", payment.flowOrder)
        .eq("resource", item.resource)
        .maybeSingle();
      if (existingError) return retry(`no se pudo revisar ${item.resource}`, existingError.message);
      if (existing) {
        existingPurchasesFound = true;
        grants.push({ resource: item.resource, token: existing.flow_token || token });
        continue;
      }

      const { error: insertError } = await db.from("ebook_purchases").insert({
        email: buyerEmail,
        resource: item.resource,
        amount: item.amount,
        flow_token: token,
        flow_order: payment.flowOrder,
        tier: item.tier,
        discount_code: resources.length === 1 ? discountCode : null,
      });
      if (insertError) return retry(`no se registró ${item.resource}`, insertError.message);
      inserted.push(item);
      grants.push({ resource: item.resource, token });
    }

    // Cada fila nueva consume exactamente un cupo. Este paso es aislado de la
    // entrega para no negar una descarga a una compra ya registrada.
    for (const item of inserted) {
      try {
        await decrementCupo(item.resource, item.tier);
      } catch (err) {
        console.error(`[flow/confirm] falló el cupo ${item.resource}/${item.tier}:`, err);
      }
    }

    // El canje corresponde al pago registrado, no al resultado del correo.
    // Si Resend falla, el reintento encuentra la compra existente y no vuelve
    // a entrar en este bloque; por eso debe ocurrir antes de enviar.
    if (discountCode && resources.length === 1 && inserted.length > 0) {
      try {
        const redeemed = await redeemDiscountCode(discountCode);
        if (!redeemed) console.error(`[flow/confirm] el código ${discountCode} ya no era canjeable.`);
      } catch (err) {
        console.error(`[flow/confirm] falló el canje de ${discountCode}:`, err);
      }
    }

    try {
      await sendEbookDeliveryEmail({
        email: buyerEmail,
        grants,
      });
    } catch (err) {
      return retry(`no se pudo enviar la entrega de ${commerceOrder}`, err);
    }

    // La alerta al dueño debe salir en toda compra confirmada. Si el
    // delivery del comprador se reintenta con un commerceOrder ya registrado,
    // igual forzamos la notificación para no perder avisos.
    if (inserted.length > 0 || existingPurchasesFound) {
      try {
        await sendPurchaseNotification({
          kind: "Ebook",
          buyerEmail,
          amount: paidAmount,
          orderId: commerceOrder,
          items: resources.map((item) => item.resource),
        });
      } catch (err) {
        console.error(`[flow/confirm] no se pudo notificar la compra ${commerceOrder}:`, err);
      }
    }

    const analyticsDistinctId = sanitizeAnalyticsDistinctId(resources.find((item) => item.analytics_distinct_id)?.analytics_distinct_id);
    try {
      await captureServerEvent("ebook_purchase_confirmed", analyticsDistinctId ?? `ebook-order:${commerceOrder}`, {
        resource: resources[0].resource,
        resources: resources.map((item) => item.resource),
        item_count: resources.length,
        amount: paidAmount,
        discount_code: discountCode,
        ...offerAnalytics(resources.map((item) => item.resource), commerceOrder, paidAmount),
        order_id: commerceOrder,
        pricing_variant: resources.find((item) => item.pricing_variant)?.pricing_variant,
        ...sanitizeAnalyticsAttribution(resources[0]),
      });
    } catch (err) {
      console.error("[flow/confirm] falló el evento de PostHog:", err);
    }

    const { error: deleteError } = await db
      .from("ebook_pending_orders")
      .delete()
      .eq("commerce_order", commerceOrder);
    if (deleteError) return retry(`no se pudo cerrar ${commerceOrder}`, deleteError.message);

    return new Response("OK", { status: 200 });
  } catch (err) {
    return retry("error inesperado", err);
  }
}
