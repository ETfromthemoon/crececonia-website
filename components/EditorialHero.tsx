import styles from "./EditorialHeroBento.module.css";

const paths = [
  { number: "01", icon: "↗", title: "Aprender", text: "Empieza con una guía y lleva la IA a la práctica.", href: "/aprender" },
  { number: "02", icon: "◎", title: "Mentoría", text: "Avanza con una dirección experta y decisiones más claras.", href: "/mentoria" },
  { number: "03", icon: "◒", title: "Implementación", text: "Delega la solución para un proceso de tu negocio.", href: "/implementacion" },
] as const;

export default function EditorialHero() {
  return <section className={`${styles.hero} site-container`} aria-labelledby="home-title">
    <div className={styles.lead}>
      <div className={styles.topline}><span>CrececonIA / Inteligencia aplicada</span><span>Un camino para cada punto de partida</span></div>
      <div className={styles.leadBody}>
        <h1 id="home-title">Menos probar.<br />Más <em>hacer.</em></h1>
        <div className={styles.leadAside}><span className={styles.asterisk} aria-hidden="true">✳</span><p>IA aplicada a tu negocio, sin herramientas de más. Encuentra una forma concreta de avanzar, desde aprender hasta delegar.</p><a className="button button-dark" href="/ia" data-analytics-cta="home_route" data-analytics-source="home_hero">Encuentra tu ruta <span>↗</span></a></div>
      </div>
      <div className={styles.leadBottom}><span>Del conocimiento a tu próxima solución.</span><a href="#biblioteca">Explorar recursos ↓</a></div>
    </div>
    <div className={styles.pathGrid} aria-label="Tres formas de avanzar con IA">{paths.map((path) => <a className={styles.path} href={path.href} key={path.number}><span className={styles.pathNumber}>{path.number} / 03</span><span className={styles.pathIcon} aria-hidden="true">{path.icon}</span><span className={styles.pathCopy}><strong>{path.title}</strong><span>{path.text}</span></span><span className={styles.pathArrow} aria-hidden="true">↗</span></a>)}</div>
  </section>;
}
