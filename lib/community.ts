/**
 * Comunidad CrececonIA en Skool y enlaces del embudo de la biblioteca de skills.
 *
 * La web entrega recursos abiertos (skills y guías, sin pedir datos). Skool es
 * donde se acompaña su uso: cursos gratuitos, comunidad para preguntar sobre
 * proyectos propios y clases en vivo periódicas. Toda pieza de redes lleva a la
 * biblioteca web; cada descarga invita a Skool (inscripción cruzada).
 *
 * Embudo y eventos: docs/biblioteca-skills.md.
 */

export const SKOOL_COMMUNITY_URL = "https://www.skool.com/crececonia-4683/about";

/** Lo que Skool ofrece y la web no. Fuente única para todo texto de invitación. */
export const SKOOL_BENEFITS = [
  "Cursos gratuitos",
  "Comunidad para preguntar sobre tus proyectos",
  "Clases en vivo periódicas",
] as const;

/** Dónde aparece la invitación; es la etiqueta `placement` de sus eventos. */
export const SKOOL_INVITE_PLACEMENTS = ["skills_index", "skill_detail", "skill_post_download"] as const;
export type SkoolInvitePlacement = (typeof SKOOL_INVITE_PLACEMENTS)[number];

/** Palabra clave única de Instagram (automatización de Zernio) para toda la biblioteca. */
export const BOVEDA_KEYWORD = "BOVEDA";

const BOVEDA_CAMPAIGN = "boveda";

/**
 * Ruta con UTM para una pieza de la campaña BOVEDA. Sin `slug` lleva al índice
 * de la biblioteca; con `slug`, a una skill concreta.
 */
export function bovedaCampaignPath(medium: "dm" | "story" | "post" | "bio", slug?: string): string {
  const path = slug ? `/skills/${encodeURIComponent(slug)}` : "/centro/skills";
  const query = new URLSearchParams({ utm_source: "instagram", utm_medium: medium, utm_campaign: BOVEDA_CAMPAIGN });
  return `${path}?${query.toString()}`;
}

/** Enlace que envía el DM automático de la palabra clave BOVEDA. */
export const BOVEDA_DM_PATH = bovedaCampaignPath("dm");
