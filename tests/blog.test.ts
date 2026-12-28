import { describe, expect, it } from "vitest";
import { marked } from "marked";
import { blogEntries, topics } from "@/lib/blog";
import { getPageType } from "@/lib/analytics";
import { isAllowedSemanticCta } from "@/lib/analytics-privacy";
import sitemap from "@/app/sitemap";
import { SITE_URL } from "@/lib/seo";
import { calculatePilotCost, initialPilotInputs } from "@/app/blog/pilot-cost";

describe("catálogo editorial del blog", () => {
  it("prepara una ficha propia, completa y descargable para cada lectura", () => {
    const sheets = blogEntries.map(({ post }) => post.sheet);
    expect(new Set(sheets.map(sheet => sheet.title)).size).toBe(sheets.length);
    for (const sheet of sheets) {
      expect(["Cuenta", "Matriz", "Archivo", "Secuencia", "Registro", "Pauta"]).toContain(sheet.format);
      expect(sheet.rows).toHaveLength(3);
      expect(new Set(sheet.rows.map(row => row.label)).size).toBe(3);
      for (const row of sheet.rows) expect(row.label.trim() && row.value.trim()).toBeTruthy();
      expect(sheet.result.trim() && sheet.task.trim()).toBeTruthy();
    }
  });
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
      expect(destination.event).toBe("blog_ebook");
      expect(destination.href).toMatch(/^\/ebook\/[a-z0-9-]+$/);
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

describe("laboratorio del costo de un piloto", () => {
  const base = initialPilotInputs();
  it("reproduce el ejemplo y mantiene fijo el costo de inicio al variar la duración", () => {
    expect(calculatePilotCost(base, 3)).toEqual({ setup: 600000, operation: 240000, review: 144000, total: 984000, breakEvenHours: 82 });
    expect(calculatePilotCost(base, 6)?.total).toBe(1368000);
    expect(calculatePilotCost({ setup: "0", operation: "0", hours: "1.5", rate: "2000" }, 2)?.review).toBe(6000);
    expect(calculatePilotCost({ ...base, rate: "0" }, 1)?.breakEvenHours).toBeNull();
  });
  it("espera entradas válidas antes de calcular", () => {
    for (const setup of ["", "-1", "2.5", "NaN", "1e100"])
      expect(calculatePilotCost({ ...base, setup }, 3)).toBeNull();
    for (const months of [0, 1.5, 25]) expect(calculatePilotCost(base, months)).toBeNull();
  });
});
