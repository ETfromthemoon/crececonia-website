import Image from "next/image";
import styles from "./EditorialHeroStream.module.css";

const visuals = [
  { src: "/ebook-cover.png", alt: "Portada del ebook De cero a Claude en una semana", label: "Aprende", href: "/aprender" },
  { src: "/ebooks/previews/de-cero-claude/claude-code.webp", alt: "Página de la guía práctica de Claude Code", label: "Aplica", href: "/guias/guia-completa-para-usar-claude-code" },
  { src: "/ebooks/agentes-de-ia.jpg", alt: "Portada del ebook Agentes de IA", label: "Construye", href: "/ebooks" },
  { src: "/ebooks/previews/agentes-ia/mapa.webp", alt: "Mapa de una solución con agentes de IA", label: "Decide", href: "/mentoria" },
] as const;

export default function EditorialHero() {
  return <section className={styles.hero} aria-labelledby="home-title">
    <div className={`${styles.canvas} site-container`}>
      <div className={styles.topline}><span>CrececonIA / Inteligencia aplicada</span><span>Del conocimiento a la acción</span></div>
      <div className={styles.rail} aria-label="Recursos para aprender y aplicar IA">
        {visuals.slice(0, 2).map((item) => <a key={item.src} href={item.href} className={styles.visual}><div className={styles.image}><Image src={item.src} alt={item.alt} fill sizes="(max-width: 700px) 42vw, 220px" /></div><span>{item.label} ↗</span></a>)}
      </div>
      <div className={styles.rail} aria-label="Recursos para decidir y construir">
        {visuals.slice(2).map((item) => <a key={item.src} href={item.href} className={styles.visual}><div className={styles.image}><Image src={item.src} alt={item.alt} fill sizes="(max-width: 700px) 42vw, 220px" /></div><span>{item.label} ↗</span></a>)}
      </div>
      <div className={styles.copy}>
        <span className={styles.index}>01 / 03 — La IA que sí mueve tu negocio</span>
        <h1 id="home-title">Menos probar.<br />Más <em>hacer.</em></h1>
        <p>Aprende, avanza con mentoría o delega la implementación. Una ruta clara para aplicar IA a lo que realmente importa.</p>
        <div className={styles.actions}><a className="button button-dark" href="/ia" data-analytics-cta="home_route" data-analytics-source="home_hero">Encuentra tu ruta <span>↗</span></a><a className="text-link" href="#biblioteca">Explorar recursos ↓</a></div>
      </div>
      <div className={styles.bottomline}><span>Lee. Prueba. Construye.</span><span>Hecho para aplicar.</span></div>
    </div>
  </section>;
}
