import Image from "next/image";
import JsonLd from "@/components/JsonLd";
import { topics, findBlogEntry } from "@/lib/blog";
import { absoluteUrl, createPageMetadata, ORGANIZATION_ID } from "@/lib/seo";

const title = "Blog de IA aplicada para empresas y pymes en Chile";
const description = "Guías de CrececonIA para elegir qué automatizar, trabajar con Claude y decidir cuándo aprender, pedir mentoría o delegar.";
export const metadata = createPageMetadata({ title: title + " | CrececonIA", description, path: "/blog" });

export default function BlogIndex() {
  const featured = findBlogEntry("empezar-claude-code-paso-a-paso")!;
  return (
    <main className="corporate-page blog-page">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Blog", "@id": absoluteUrl("/blog#blog"), url: absoluteUrl("/blog"), name: title, description, inLanguage: "es-CL", publisher: { "@id": ORGANIZATION_ID } }} />
      <div className="site-container">
        <header className="blog-hero">
          <div>
            <span className="blog-label">Blog de CrececonIA</span>
            <h1>IA aplicada<br /><em>a tu negocio.</em></h1>
            <p>Elige qué automatizar, trabaja con Claude y decide cuándo pedir ayuda. Guías para quienes llevan la operación de una empresa en Chile.</p>
            <a className="text-link" href="#temas">Explorar los temas ↓</a>
          </div>
          <a className="blog-feature" href={featured.href}>
            <Image src="/ebooks/previews/de-cero-claude/claude-code.webp" alt="" width={440} height={560} sizes="(max-width: 720px) 30vw, 170px" />
            <div><span className="blog-label">Lectura destacada</span><strong>Tu primera sesión con <em>Claude Code.</em></strong><span>Leer paso a paso →</span></div>
          </a>
        </header>
        <nav id="temas" className="blog-topics" aria-label="Ir a un tema">
          {topics.map((topic) => <a href={`#${topic.id}`} key={topic.id}>{topic.label}</a>)}
        </nav>
        {topics.map((topic) => (
          <section className="blog-shelf" key={topic.id} id={topic.id} aria-labelledby={`titulo-${topic.id}`}>
            <h2 id={`titulo-${topic.id}`}>{topic.label}</h2>
            <ul>{topic.posts.map((post) => <li key={post.slug}><a href={`/blog/${post.slug}`}><strong>{post.title}</strong><span>{post.description}</span></a></li>)}</ul>
          </section>
        ))}
      </div>
    </main>
  );
}
