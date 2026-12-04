import { whatsappUrl } from "@/lib/contact";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-container footer-grid">
        <div>
          <a href="/" className="brand-mark">Crece<span>con</span>IA</a>
          <p className="footer-note">IA aplicada con criterio, desde aprender hasta implementar.</p>
        </div>
        <div className="footer-links" aria-label="Explorar CrececonIA">
          <a href="/aprender">Aprender</a>
          <a href="/mentoria">Mentoría</a>
          <a href="/implementacion">Implementación</a>
          <a href="/ebooks">Ebooks</a>
          <a href="/blog">Blog de IA aplicada</a>
          <a href="/centro">Centro de conocimiento</a>
          <a href="/ia">Elegir mi ruta</a>
        </div>
        <div className="footer-contact">
          <span>¿Tienes un proyecto o proceso que quieres implementar?</span>
          <a href={whatsappUrl("Hola Sergio, quiero conversar sobre una implementación para mi proyecto. Mi nombre es: ")} target="_blank" rel="noopener noreferrer">Consultar mi proyecto por WhatsApp →</a>
          <a href="/ia">Comparar rutas y requisitos →</a>
        </div>
      </div>
      <div className="site-container footer-bottom"><span>© 2026 CrececonIA</span><span>Santiago · Chile</span></div>
    </footer>
  );
}
