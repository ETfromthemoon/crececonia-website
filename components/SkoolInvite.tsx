"use client";
import { useEffect, useId, useRef } from "react";
import { trackEvent } from "@/lib/analytics";
import { SKOOL_BENEFITS, SKOOL_COMMUNITY_URL, type SkoolInvitePlacement } from "@/lib/community";

const COPY: Record<SkoolInvitePlacement, { eyebrow: string; title: string; text: string; cta: string }> = {
  skills_index: {
    eyebrow: "Comunidad CrececonIA",
    title: "Las skills son libres. La ayuda para usarlas está en Skool.",
    text: "Descarga lo que quieras sin dejar datos. Si quieres aplicarlas a tu proyecto, súmate a la comunidad.",
    cta: "Entrar a la comunidad",
  },
  skill_detail: {
    eyebrow: "¿Quieres aplicarla a tu proyecto?",
    title: "Te acompañamos en la comunidad de Skool.",
    text: "La descarga es libre. En Skool resolvemos dudas sobre tu caso y profundizamos con clases.",
    cta: "Entrar a la comunidad",
  },
  skill_post_download: {
    eyebrow: "Tu descarga comenzó",
    title: "Siguiente paso: úsala con acompañamiento.",
    text: "Únete a la comunidad para preguntar cómo aplicarla a tu proyecto.",
    cta: "Unirme a la comunidad",
  },
};

/**
 * Invitación a Skool siempre visible en la biblioteca de skills.
 * Mide impresión (una vez por carga) y clic por `placement`; nunca envía datos
 * de la persona. Ver docs/biblioteca-skills.md.
 */
export default function SkoolInvite({
  placement,
  slug,
  compact = false,
}: {
  placement: SkoolInvitePlacement;
  slug?: string;
  compact?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const titleId = useId();
  const copy = COPY[placement];
  // Distinct heading levels keep the page outline valid: the post-download note sits inside the download area.
  const Title = compact ? "h3" : "h2";

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let seen = false;
    const report = () => {
      if (seen) return;
      seen = true;
      trackEvent("skool_invite_viewed", { placement, ...(slug ? { slug } : {}) });
    };
    if (typeof IntersectionObserver === "undefined") {
      report();
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          report();
          observer.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [placement, slug]);

  return (
    <aside
      ref={ref}
      aria-labelledby={titleId}
      className={compact ? "mt-4 p-4" : "p-6 sm:p-8"}
      style={{
        border: "1px solid rgba(217,179,106,0.35)",
        background: "linear-gradient(135deg, rgba(217,179,106,0.10), rgba(217,179,106,0.03))",
        borderRadius: 2,
        maxWidth: compact ? 560 : undefined,
      }}
    >
      <p
        className="text-xs mb-2"
        style={{ color: "var(--champagne)", fontFamily: "var(--font-mono)", letterSpacing: "0.14em", textTransform: "uppercase" }}
      >
        {copy.eyebrow}
      </p>
      <Title
        id={titleId}
        className={compact ? "text-base mb-1" : "text-xl sm:text-2xl mb-2"}
        style={{ color: "var(--bone)", fontFamily: "var(--font-display)", fontWeight: 400, lineHeight: 1.25 }}
      >
        {copy.title}
      </Title>
      <p className="text-sm mb-4" style={{ color: "var(--ash)", fontWeight: 300 }}>
        {copy.text}
      </p>
      {!compact && (
        <ul className="flex flex-wrap gap-x-5 gap-y-1 mb-5 text-sm" style={{ color: "var(--bone)" }}>
          {SKOOL_BENEFITS.map((benefit) => (
            <li key={benefit} className="flex items-center gap-2">
              <span aria-hidden="true" style={{ color: "var(--champagne)" }}>✓</span>
              {benefit}
            </li>
          ))}
        </ul>
      )}
      <a
        href={SKOOL_COMMUNITY_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent("skool_invite_clicked", { placement, ...(slug ? { slug } : {}) })}
        className="inline-flex items-center gap-2 py-2.5 px-5 text-sm font-medium transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{ border: "1px solid var(--champagne)", color: "var(--champagne)", borderRadius: 2, outlineColor: "var(--champagne)" }}
      >
        {copy.cta} <span aria-hidden="true">↗</span>
      </a>
    </aside>
  );
}
