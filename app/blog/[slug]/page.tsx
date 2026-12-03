import { notFound } from "next/navigation";
import { marked } from "marked";
import JsonLd from "@/components/JsonLd";
import { blogEntries, findBlogEntry } from "@/lib/blog";
import { absoluteUrl, createPageMetadata, ORGANIZATION_ID, SITE_NAME, socialImageUrl } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;

export function generateStaticParams() {
  return blogEntries.map(({ post }) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Props) {
  const entry = findBlogEntry((await params).slug);
  if (!entry) notFound();
  return createPageMetadata({
    title: entry.post.title + " | CrececonIA", description: entry.post.description,
    path: entry.href, type: "article",
  });
}

export default async function BlogArticle({ params }: Props) {
  const entry = findBlogEntry((await params).slug);
  if (!entry) notFound();
  const { post, topic, destination } = entry;
  const url = absoluteUrl(entry.href);
  const updated = new Date(post.updated + "T12:00:00Z");
  const formatted = new Intl.DateTimeFormat("es-CL", { dateStyle: "long", timeZone: "America/Santiago" }).format(updated);
  const position = topic.posts.indexOf(post);
  const related = [...topic.posts.slice(position + 1), ...topic.posts.slice(0, position)].slice(0, 2);
  // Markdown is versioned editorial content validated by the blog catalog tests.
  const body = await marked.parse(post.body, { gfm: true });

  return (
    <main className="corporate-page blog-page">
      <JsonLd data={{
        "@context": "https://schema.org", "@graph": [{
          "@type": "BlogPosting", "@id": url + "#article", mainEntityOfPage: url, url,
          headline: post.title, description: post.description, articleSection: topic.label,
          image: socialImageUrl(entry.href), inLanguage: "es-CL", dateModified: post.updated,
          author: { "@type": "Organization", "@id": ORGANIZATION_ID, name: SITE_NAME, url: absoluteUrl("/") },
          publisher: { "@id": ORGANIZATION_ID }, isPartOf: { "@id": absoluteUrl("/blog#blog") },
        }, {
          "@type": "BreadcrumbList", itemListElement: [
            { "@type": "ListItem", position: 1, name: "Blog", item: absoluteUrl("/blog") },
            { "@type": "ListItem", position: 2, name: post.title, item: url },
          ],
        }],
      }} />
      <article className="site-container blog-article">
        <nav className="blog-crumb" aria-label="Ruta de lectura"><a href="/blog">Blog</a><span aria-hidden="true"> / </span><a href={`/blog#${topic.id}`}>{topic.label}</a></nav>
        <header>
          <h1>{post.title}</h1>
          <p className="blog-answer">{post.answer}</p>
          <p className="blog-byline">CrececonIA · Edición del <time dateTime={post.updated}>{formatted}</time></p>
        </header>
        <div className="blog-prose" dangerouslySetInnerHTML={{ __html: body }} />
        <aside className="blog-further" aria-label="Lecturas relacionadas">
          <h2>Para profundizar</h2>
          <ul><li><a href={topic.reference[1]}>{topic.reference[0]}</a></li>
          {related.map((item) => <li key={item.slug}><a href={`/blog/${item.slug}`}>{item.title}</a></li>)}</ul>
        </aside>
        <footer className="blog-next"><a className="button button-dark" href={destination.href} data-analytics-cta={destination.event} data-analytics-source="blog_article">{destination.label} <span aria-hidden="true">→</span></a></footer>
      </article>
    </main>
  );
}
