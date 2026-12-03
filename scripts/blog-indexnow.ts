import { readFile } from "node:fs/promises";
import { blogEntries } from "../lib/blog";
import { SITE_URL } from "../lib/seo";

async function checkUrl(path: string) {
  const response = await fetch(SITE_URL + path, { redirect: "error", signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
  return response.text();
}

async function main() {
  const args = process.argv.slice(2);
  const slugs = args.filter((arg) => arg !== "--enviar");
  const initial = slugs.length === 1 && slugs[0] === "--inicial";
  const selected = initial
    ? blogEntries.filter(({ post }) => post.firstEdition)
    : slugs.map((slug) => {
        const entry = blogEntries.find(({ post }) => post.slug === slug);
        if (!entry) throw new Error(`Slug desconocido: ${slug}`);
        return entry;
      });
  if (!selected.length || (initial && selected.length !== 50)) {
    throw new Error("Indica un slug del catálogo o --inicial para verificar la edición de 50 artículos.");
  }

  const paths = [...new Set(["/blog", ...selected.map(({ href }) => href)])];
  const sitemap = await checkUrl("/sitemap.xml");
  for (let i = 0; i < paths.length; i += 5) {
    await Promise.all(paths.slice(i, i + 5).map(async (path) => {
      const url = SITE_URL + path;
      if (!sitemap.includes(`<loc>${url}</loc>`)) throw new Error(`${path} aún no está en el sitemap público`);
      const html = await checkUrl(path);
      if (!html.includes(`rel="canonical" href="${url}"`)) throw new Error(`Canónica pendiente en ${path}`);
      if (path !== "/blog" && !html.includes('"@type":"BlogPosting"')) throw new Error(`Falta BlogPosting en ${path}`);
    }));
  }

  const keyPath = "/crececonia-indexnow.txt";
  const expectedKey = (await readFile(new URL("../public" + keyPath, import.meta.url), "utf8")).trim();
  if ((await checkUrl(keyPath)).trim() !== expectedKey) throw new Error("La clave pública de IndexNow aún no coincide.");
  console.log(`Verificadas ${paths.length} URLs públicas y la clave IndexNow.`);
  if (!args.includes("--enviar")) return;
  const result = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ host: new URL(SITE_URL).host, key: expectedKey, keyLocation: SITE_URL + keyPath, urlList: paths.map((path) => SITE_URL + path) }),
    signal: AbortSignal.timeout(20000),
  });
  if (![200, 202].includes(result.status)) throw new Error(`IndexNow respondió HTTP ${result.status}`);
  console.log(`IndexNow HTTP ${result.status} para ${paths.length} URLs. ${result.status === 202 ? "Validación de clave pendiente." : "Envío recibido."}`);
}

main().catch((error: Error) => { console.error(error.message); process.exitCode = 1; });
