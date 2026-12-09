"use client";

import { useState } from "react";
import styles from "./EditorialHeroSpotlight.module.css";

const routes = [
  { number: "01", title: "Aprender", verb: "Entiende y aplica", detail: "Guías y ebooks para avanzar con tus propias manos.", href: "/aprender", mark: "↗" },
  { number: "02", title: "Mentoría", verb: "Decide con criterio", detail: "Dirección experta para priorizar y ejecutar en tu negocio.", href: "/mentoria", mark: "◎" },
  { number: "03", title: "Implementación", verb: "Hazlo realidad", detail: "Agentes y sistemas creados para un proceso concreto.", href: "/implementacion", mark: "◒" },
] as const;

export default function EditorialHero() {
  const [selected, setSelected] = useState(0);
  const active = routes[selected];

  return <section className={`${styles.hero} site-container`} aria-labelledby="home-title">
    <div className={styles.copy}>
      <span className={styles.kicker}>CrececonIA / Inteligencia aplicada</span>
      <h1 id="home-title">Menos probar.<br />Más <em>hacer.</em></h1>
      <p>IA aplicada a tu negocio, sin herramientas de más. Elige cuánto quieres aprender, acompañarte o delegar.</p>
      <div className={styles.actions}><a className="button button-dark" href="/ia" data-analytics-cta="home_route" data-analytics-source="home_hero">Encuentra tu ruta <span>↗</span></a><a className="text-link" href="#biblioteca">Explorar recursos ↓</a></div>
      <span className={styles.footnote}>Tres maneras de pasar de la intención a la acción.</span>
    </div>
    <div className={styles.showcase}>
      <div className={styles.showcaseTop}><span>Elige cómo avanzar</span><span>01 — 03</span></div>
      <div className={styles.cardStack} aria-hidden="true"><div /><div /></div>
      <div className={styles.activeCard} key={selected} aria-live="polite">
        <span className={styles.cardNumber}>{active.number} / 03</span>
        <span className={styles.cardMark} aria-hidden="true">{active.mark}</span>
        <div><span className={styles.cardEyebrow}>{active.title}</span><strong>{active.verb}<span>.</span></strong><p>{active.detail}</p></div>
        <a href={active.href} className={styles.cardLink}>Explorar {active.title.toLowerCase()} <span aria-hidden="true">↗</span></a>
      </div>
      <div className={styles.selector} aria-label="Rutas para aplicar IA">{routes.map((route, index) => <button key={route.number} type="button" onClick={() => setSelected(index)} aria-pressed={selected === index}><span>{route.number}</span>{route.title}</button>)}</div>
    </div>
  </section>;
}
