import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLiveCatalogEntries } from "@/lib/ebook-catalog";
import { getCurrentPrice } from "@/lib/ebook-pricing";
import { FULL_COLLECTION, isFullCollectionOpen } from "@/lib/full-collection";
import { createPageMetadata } from "@/lib/seo";
import { CollectionBuyers, CollectionCheckout, CollectionDeadline } from "./CollectionActions";
import "./collection.css";

export const dynamic = "force-dynamic";
export const metadata = createPageMetadata({
  title: "Colección Full Crece con IA · Los siete ebooks",
  description: "Aprende Claude, agentes y desarrollo web con siete ebooks en PDF móvil y A4. Incluye futuras actualizaciones y acceso a promociones especiales de Crece con IA.",
  path: FULL_COLLECTION.path,
});

type Book = ReturnType<typeof getLiveCatalogEntries>[number];
const descriptions = [
  "Configura Claude y Claude Code, escribe tus primeros prompts y organiza un proyecto durante una semana de práctica.",
  "Divide un encargo complejo en etapas, coordina agentes y revisa sus resultados antes de dar el trabajo por terminado.",
  "Identifica una tarea repetitiva de tu negocio, decide si conviene automatizarla y diseña tu primer agente sin programar.",
  "Diseña y publica tu primer sitio. Trabaja con un proyecto real, mejora el diseño por etapas y revisa el rendimiento.",
  "Construye un sitio con Astro y un gestor de contenidos para que el cliente edite sus páginas y publique en varios idiomas.",
  "Crea el catálogo, el carrito y el proceso de pago de una tienda con Next.js. Comprueba el recorrido completo de una compra.",
  "Desarrolla una aplicación con inicio de sesión y paneles de datos en vivo. Separa la información de cada cliente.",
];

function BookList({ books, offset }: { books: Book[]; offset: number }) {
  return <div className="catalog">{books.map((book, i) => <article id={book.resource.slice(6)} key={book.resource}>
    <div className="book-row">
      <Image className="mini" src={book.coverSrc} alt="" width={50} height={80} sizes="50px" />
      <div><div className="entry"><h3>{book.title}</h3><span>{book.storeProfile.pageCount}+ págs.</span></div>
        <p>{descriptions[offset + i]}</p></div>
    </div></article>)}</div>;
}

function Sample({ src, caption, alt }: { src: string; caption: string; alt: string }) {
  return <figure className="sample"><a className="sample-btn" href={src} target="_blank" rel="noreferrer" aria-label={`Ampliar muestra en otra pestaña. ${caption}`}>
    <span className="sheetmat"><Image src={src} alt={alt} width={924} height={1307} sizes="(max-width: 730px) 90vw, 36vw" /></span>
    <span className="sample-label"><strong>{caption}</strong><span className="zoom">Ampliar página ↗</span></span>
  </a></figure>;
}

export default async function CollectionPage() {
  const now = Date.now();
  const catalog = getLiveCatalogEntries(now);
  const books = FULL_COLLECTION.resources.map(resource => catalog.find(book => book.resource === resource) ?? notFound());
  const totalPages = (items: Book[]) => items.reduce((sum, book) => sum + book.storeProfile.pageCount, 0);
  const prices = await Promise.all(books.map(book => getCurrentPrice(book.resource)));
  const originalPrice = prices.reduce((sum, item) => sum + item.price, 0);
  const claude = books.slice(0, 2), web = books.slice(3);
  const active = isFullCollectionOpen(now);

  return <div className="full-collection">
    <div className="limit"><div className="wrap">
      <strong>{active ? `Promoción hasta el ${FULL_COLLECTION.deadline}` : "La promoción de la Colección Full está cerrada."}</strong>
      {active && <CollectionDeadline initialTime={now} />}
    </div></div>
    <header className="top wrap"><Link href="/" className="brand">Crece <i>con IA</i></Link><Link href="/ebooks" className="format">Biblioteca de ebooks</Link></header>
    <main>
      <section className="wrap hero" aria-labelledby="titulo">
        <div className="intro"><p className="kicker">Biblioteca de IA aplicada</p><h1 id="titulo">Colección Full<br /><i>Crece con IA</i></h1>
          <p className="lead">¿Qué te gustaría resolver primero? Aprende a encargarle un informe a Claude, a automatizar una tarea de tu negocio o a construir una web que reciba pedidos.</p>
          <a className="link" href="#claude">Explorar los siete libros <span aria-hidden="true">↓</span></a></div>
        <figure className="board" aria-label="Las siete portadas de la colección">
          <figcaption className="figures"><div className="metric"><strong>{books.length}</strong><small>ebooks<br /> completos</small></div>
            <div className="metric"><strong>{totalPages(books)}<span className="plus">+</span></strong><small>páginas<br /> en total</small></div></figcaption>
          {[books.slice(0, 3), web].map(row => <div className="rack" key={row[0].resource}>{row.map(book =>
            <a className="cover" href={`#${book.resource.slice(6)}`} key={book.resource}><Image src={book.coverSrc} alt={book.title} width={130} height={208} sizes="(max-width: 730px) 17vw, 10vw" /></a>)}</div>)}
        </figure>
      </section>
      <section className="step foundation" id="claude"><div className="wrap split">
        <div className="step-intro"><p className="kicker">Claude · 2 ebooks · {totalPages(claude)}+ páginas</p><h2>Del primer prompt a un encargo completo.</h2>
          <p>Piensa en el informe que preparas cada viernes. Empieza por darle a Claude el contexto y un ejemplo de cómo quieres verlo. Después aprende a repartir el trabajo en etapas y a revisar el resultado antes de entregarlo.</p></div>
        <BookList books={claude} offset={0} /></div></section>
      <section className="step"><div className="wrap agent-grid">
        <Sample src="/ebooks/previews/agentes-ia/semaforo-decision.webp" caption="Agentes de IA para tu Negocio · pág. 24" alt="Semáforo de decisión para elegir qué tareas automatizar." />
        <div className="agent-copy chapter-copy"><p className="kicker">Agentes para tu negocio · 1 ebook · {books[2].storeProfile.pageCount}+ páginas</p><h2>Elige qué tarea vale la pena automatizar.</h2>
          <p>Si un error sería caro, puedes dejar que el agente prepare el trabajo y reservarte la aprobación. El semáforo del libro te ayuda a tomar esa decisión con un proceso de tu propio negocio.</p>
          <div className="single-book"><BookList books={[books[2]]} offset={2} /></div></div></div></section>
      <section className="step webs"><div className="wrap"><div className="web-intro"><div>
        <p className="kicker">Creación de webs con IA · 4 ebooks · {totalPages(web)}+ páginas</p><h2>Construye el sitio que tu proyecto necesita.</h2></div>
        <p className="summary">Empieza publicando una web sencilla. Cuando un cliente necesite editar sus textos, vender en línea o dar acceso privado a sus usuarios, tendrás el libro que desarrolla ese proyecto.</p></div>
        <div className="web-grid"><BookList books={web} offset={3} /><Sample src="/ebooks/previews/creacion-webs/proyecto-appflow.webp" caption="Creación de Webs con IA · capítulo 10" alt="Proyecto AppFlow, del montaje de la interfaz a la primera versión de la web." /></div></div></section>
      <section className="step benefits"><div className="wrap split"><h2>Tu biblioteca sigue creciendo después de la compra.</h2>
        <div><h3>Todas las actualizaciones futuras</h3><p>Cuando publiquemos una nueva edición de cualquiera de estos siete ebooks, podrás descargarla sin pagar de nuevo. Usa el mismo correo con el que compraste en <Link href="/ebook/descargar">Recuperar mis ebooks</Link>.</p>
          <h3>Acceso a promociones especiales de la marca</h3><p>Tu compra te da acceso a las promociones especiales que Crece con IA ofrezca a quienes tengan la colección.</p></div></div></section>
      <section id="oferta" className="checkout"><div className="wrap checkout-grid">
        <div><p className="kicker">Colección Full Crece con IA</p><h2>Los siete libros en una sola compra.</h2>
          <p className="takeaway">Recibe los PDF móvil y A4, todas sus actualizaciones futuras y acceso a promociones especiales de Crece con IA.</p>
          {active && <p className="deadline">Precio de lanzamiento hasta el {FULL_COLLECTION.deadline}.</p>}</div>
        {active ? <CollectionCheckout originalPrice={originalPrice} /> : <p>La promoción está cerrada. <Link href="/ebooks">Explorar el catálogo de ebooks →</Link></p>}
      </div></section>
    </main>
    <footer className="foot wrap"><Link href="/">Crece con IA</Link><CollectionBuyers /></footer>
  </div>;
}
