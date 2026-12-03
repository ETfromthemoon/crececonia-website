import { describe, expect, it } from "vitest";
import { marked } from "marked";
import { blogEntries, topics } from "@/lib/blog";
import { getPageType } from "@/lib/analytics";
import { isAllowedSemanticCta } from "@/lib/analytics-privacy";
import sitemap from "@/app/sitemap";
import { SITE_URL } from "@/lib/seo";

describe("catálogo editorial del blog", () => {
  it("conserva la edición inicial completa y cada slug tiene una sola canónica", () => {
    expect(topics).toHaveLength(10);
    for (const { posts } of topics) expect(posts.filter((post) => post.firstEdition)).toHaveLength(5);
    for (const field of ["slug", "title", "description", "answer", "body"] as const) {
      expect(new Set(blogEntries.map(({ post }) => post[field])).size).toBe(blogEntries.length);
    }
  });

  it("cada artículo tiene respuesta directa, cuerpo estructurado, enlaces seguros y CTA medible", () => {
    for (const { post, destination, href } of blogEntries) {
      expect(post.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      const words = post.answer.trim().split(/\s+/).length;
      expect(words, post.slug).toBeGreaterThanOrEqual(40);
      expect(words, post.slug).toBeLessThanOrEqual(60);
      expect(post.updated).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(post.body.match(/^## /gm)?.length, post.slug).toBeGreaterThanOrEqual(2);
      marked.walkTokens(marked.lexer(post.body), (token) => {
        expect(token.type, post.slug).not.toBe("html");
        if (token.type === "link" || token.type === "image") expect(token.href).toMatch(/^(?:https:\/\/|\/(?!\/))/);
      });
      expect(getPageType(href)).toBe("blog_article");
      expect(isAllowedSemanticCta(destination.event, "blog_article")).toBe(true);
    }
    expect(getPageType("/blog")).toBe("blog");
    expect(getPageType("/blogger")).toBe("otro");
  });

  it("incluye en el sitemap todas las rutas editoriales con su fecha de edición", async () => {
    const pages = (await sitemap()).filter(({ url }) => url.startsWith(SITE_URL + "/blog"));
    expect(pages).toHaveLength(blogEntries.length + 1);
    expect(new Set(pages.map(({ url }) => url)).size).toBe(pages.length);
    for (const { href, post } of blogEntries) {
      expect(pages).toContainEqual({ url: SITE_URL + href, lastModified: post.updated });
    }
  });
});
