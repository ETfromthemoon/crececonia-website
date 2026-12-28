import consultoria from "@/content/blog/consultoria.json";
import procesos from "@/content/blog/procesos.json";
import claudeCode from "@/content/blog/claude-code.json";
import skills from "@/content/blog/skills.json";
import prospeccion from "@/content/blog/prospeccion.json";
import mentoria from "@/content/blog/mentoria.json";
import agentes from "@/content/blog/agentes.json";
import sinCodigo from "@/content/blog/sin-codigo.json";
import auditoria from "@/content/blog/auditoria.json";
import claudeEmpresas from "@/content/blog/claude-empresas.json";

export type WorkbookSheet = {
  format: string;
  title: string;
  rows: { label: string; value: string }[];
  result: string;
  task: string;
};

export const COST_ARTICLE = "costo-total-proyecto-ia-clp";

export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  answer: string;
  updated: string;
  firstEdition?: boolean;
  body: string;
  sheet: WorkbookSheet;
};

const destinations = {
  agentes: { href: "/ebook/agentes-de-ia", label: "Ver el ebook Agentes de IA para tu Negocio", event: "blog_ebook" },
  ebook: { href: "/ebook/de-cero-a-claude-en-una-semana", label: "Ver el ebook De cero a Claude en una semana", event: "blog_ebook" },
  experto: { href: "/ebook/claude-nivel-experto", label: "Explorar memoria y skills en Claude a Nivel Experto", event: "blog_ebook" },
} as const;

type BlogTopic = {
  id: string;
  label: string;
  query: string;
  posts: BlogPost[];
  next: keyof typeof destinations;
  reference: [string, string];
};

export const topics: BlogTopic[] = [
  { id: "consultoria", label: "Consultoría en Chile", query: "consultoría de inteligencia artificial para empresas en Chile", posts: consultoria, next: "agentes", reference: ["Qué incluye una implementación de CrececonIA", "/implementacion"] },
  { id: "procesos", label: "Automatización en pymes", query: "qué procesos conviene automatizar con IA en una pyme", posts: procesos, next: "agentes", reference: ["Criterios para encargar una implementación", "/implementacion"] },
  { id: "claude-code", label: "Primeros pasos con Claude Code", query: "cómo empezar a usar Claude Code paso a paso", posts: claudeCode, next: "ebook", reference: ["Guía de inicio de Anthropic", "https://code.claude.com/docs/en/quickstart"] },
  { id: "skills", label: "Prompts y skills", query: "diferencia entre prompt y skill en Claude", posts: skills, next: "experto", reference: ["Directorio de skills de CrececonIA", "/centro/skills"] },
  { id: "prospeccion", label: "Prospección comercial", query: "automatizar prospección de clientes con IA", posts: prospeccion, next: "agentes", reference: ["Captaclientes, método y descarga", "/skills/captaclientes"] },
  { id: "mentoria", label: "Mentoría de IA", query: "mentoría de inteligencia artificial para empresas", posts: mentoria, next: "ebook", reference: ["Comparador de aprendizaje, mentoría e implementación", "/ia"] },
  { id: "agentes", label: "Implementación de agentes", query: "cuándo delegar la implementación de agentes de IA", posts: agentes, next: "agentes", reference: ["Requisitos de implementación de CrececonIA", "/implementacion"] },
  { id: "sin-codigo", label: "IA sin programar", query: "implementación de IA sin saber programar", posts: sinCodigo, next: "ebook", reference: ["Recursos para aprender a tu ritmo", "/aprender"] },
  { id: "auditoria", label: "Auditoría de procesos", query: "cómo auditar un proceso antes de automatizar con IA", posts: auditoria, next: "agentes", reference: ["Cómo evalúa CrececonIA un proceso para implementación", "/implementacion"] },
  { id: "claude-empresas", label: "Claude para empresas", query: "Claude para empresas guía en español", posts: claudeEmpresas, next: "ebook", reference: ["Ruta de aprendizaje de CrececonIA", "/aprender"] },
];

export const blogEntries = topics.flatMap((topic) => topic.posts.map((post) => ({
  post, topic, href: `/blog/${post.slug}`, destination: destinations[topic.next],
})));

export function findBlogEntry(slug: string) {
  return blogEntries.find(({ post }) => post.slug === slug);
}
