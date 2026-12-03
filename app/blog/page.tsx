import JsonLd from "@/components/JsonLd";
import { COST_ARTICLE, findBlogEntry, topics } from "@/lib/blog";
import type { BlogPost } from "@/lib/blog";
import { absoluteUrl, createPageMetadata, ORGANIZATION_ID } from "@/lib/seo";
import { Worksheet } from "./Worksheet";
import CardAnalytics from "./CardAnalytics";

const title = "Blog de IA aplicada para empresas y pymes en Chile";
const description = "Fichas prácticas para elegir qué automatizar, trabajar con Claude y decidir en qué invertir. Un cuaderno de trabajo para empresas de Chile.";
export const metadata = createPageMetadata({ title: title + " | CrececonIA", description, path: "/blog" });

const featured = [
  { slug: COST_ARTICLE, heading: "¿Cuánto cuesta un piloto de IA?", action: "Ver el desglose" },
  { slug: "procesos-automatizar-ia-pyme", heading: "¿Qué proceso automatizar primero?", action: "Abrir la matriz", compactResult: "3 tareas para comparar" },
  { slug: "empezar-claude-code-paso-a-paso", heading: "Tu primera sesión con Claude Code", action: "Ver el ejercicio", compactResult: "pedidos.txt → resumen.md" },
];

function GuideCard({ post, feature }: { post: BlogPost; feature?: (typeof featured)[number] }) {
  return (
    <a className={feature ? "guide-feature" : "guide-card"} href={`/blog/${post.slug}`}
      aria-description={[post.sheet.title, feature?.compactResult, post.sheet.result].filter(Boolean).join(". ")}
      data-blog-card={post.slug} data-position={feature ? "destacada" : "tema"}>
      <Worksheet sheet={post.sheet} miniature compactResult={feature && (feature.compactResult ?? post.sheet.result)} />
      <div className="guide-caption">
        <strong>{feature?.heading ?? post.title}</strong>
        {feature ? <span className="guide-action">{feature.action} <span aria-hidden="true">↗</span></span>
          : <><p>{post.description}</p><span className="guide-format">{post.sheet.format} <span aria-hidden="true">↗</span></span></>}
      </div>
    </a>
  );
}

export default function BlogIndex() {
  return (
    <main className="corporate-page blog-page">
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Blog", "@id": absoluteUrl("/blog#blog"), url: absoluteUrl("/blog"), name: title, description, inLanguage: "es-CL", publisher: { "@id": ORGANIZATION_ID } }} />
      <div className="site-container">
        <header className="workbook-masthead">
          <div><span className="blog-label">Blog de CrececonIA</span><h1>Cuaderno <em>de trabajo.</em></h1></div>
          <p>Elige qué automatizar, calcula cuánto invertir y prueba Claude con fichas que puedes llevar a tu empresa.</p>
        </header>
        <nav className="guide-features" aria-label="Tres guías para empezar">
          {featured.map(feature => <GuideCard key={feature.slug} feature={feature} post={findBlogEntry(feature.slug)!.post} />)}
        </nav>
        <nav id="temas" className="blog-topics" aria-label="Ir a un tema">
          <h2>Explora por tema</h2>
          <div>{topics.map(topic => <a href={`#${topic.id}`} key={topic.id}>{topic.label}</a>)}</div>
        </nav>
        {topics.map(topic => (
          <section className="blog-shelf" key={topic.id} id={topic.id} aria-labelledby={`titulo-${topic.id}`}>
            <h2 id={`titulo-${topic.id}`}>{topic.label}</h2>
            <ul>{topic.posts.map(post => <li key={post.slug}><GuideCard post={post} /></li>)}</ul>
          </section>
        ))}
      </div>
      <CardAnalytics />
    </main>
  );
}
