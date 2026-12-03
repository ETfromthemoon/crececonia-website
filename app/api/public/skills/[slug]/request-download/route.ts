import { NextResponse } from "next/server";
import { getPublicSkill } from "@/lib/public-catalog";
import { captureServerEvent } from "@/lib/posthog-server";
import { sanitizeAnalyticsAttribution, sanitizeAnalyticsDistinctId } from "@/lib/analytics-privacy";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 2_048;

/**
 * Datos opcionales que el navegador manda para unir la descarga con su visita:
 * el ID anónimo de PostHog y las UTM de la sesión. Ambos pasan por los mismos
 * filtros de privacidad del cliente; cualquier otra cosa se ignora y la
 * descarga nunca se bloquea por ellos.
 */
async function visitContext(request: Request) {
  try {
    // Skip oversized bodies before reading them; the optional context is tiny.
    const declared = Number(request.headers.get("content-length") ?? "0");
    if (declared > MAX_BODY_BYTES) return { distinctId: undefined, attribution: {} };
    const text = await request.text();
    if (!text || new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES) {
      return { distinctId: undefined, attribution: {} };
    }
    const body = JSON.parse(text) as Record<string, unknown>;
    return {
      distinctId: sanitizeAnalyticsDistinctId(body.distinct_id),
      attribution: sanitizeAnalyticsAttribution(body.attribution),
    };
  } catch {
    return { distinctId: undefined, attribution: {} };
  }
}

export async function POST(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const skill = getPublicSkill(slug);
  if (!skill?.archivo_nombre) return NextResponse.json({ detail: "Descarga no disponible." }, { status: 404 });
  const visit = await visitContext(request);
  try {
    await captureServerEvent("skill_download_succeeded", visit.distinctId ?? crypto.randomUUID(), {
      slug,
      file_type: skill.archivo_tipo,
      route: `/skills/${slug}`,
      page_type: "skill",
      analytics_schema_version: 1,
      ...visit.attribution,
    });
  } catch (error) {
    console.error("[public/skills/request-download] no se pudo contar la descarga:", error);
  }
  return NextResponse.json({ ok: true, download_url: `/downloads/skills/${skill.archivo_nombre}` });
}
