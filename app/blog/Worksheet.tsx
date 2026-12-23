import type { BlogPost, WorkbookSheet } from "@/lib/blog";

/** Text on the miniature is repeated by the card title or the full-size sheet. */
export function Worksheet({ sheet, miniature = false, compactResult }: { sheet: WorkbookSheet; miniature?: boolean; compactResult?: string }) {
  return (
    <div className={`sheet-stage${miniature ? " sheet-mini" : ""}`} data-format={sheet.format} aria-hidden={miniature || undefined}>
      <div className="sheet-paper">
        <span className="sheet-format">{sheet.format} de trabajo</span>
        <strong className="sheet-title">{sheet.title}</strong>
        <dl className="sheet-rows">
          {sheet.rows.map(({ label, value }) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}
        </dl>
        <p className="sheet-result"><span>{sheet.result}</span></p>
        {compactResult && <p className="sheet-compact-result">{compactResult}</p>}
      </div>
    </div>
  );
}

export function WorksheetDownload({ post }: { post: BlogPost }) {
  const { sheet } = post;
  const contents = [
    sheet.title, "Cuaderno de CrececonIA", post.title, "", "Ejemplo",
    ...sheet.rows.map(({ label, value }) => `${label}: ${value}`),
    sheet.result, "", "Tu turno", sheet.task, "",
    ...sheet.rows.map(({ label }) => `${label}: ____________________`),
    "Mi conclusión: ____________________", "", `https://www.crececonia.cl/blog/${post.slug}`,
  ].join("\r\n");

  return <a className="sheet-download" href={`data:text/plain;charset=utf-8,${encodeURIComponent("\uFEFF" + contents)}`}
    download={`cuaderno-${post.slug}.txt`} data-blog-worksheet="true" data-analytics-ignore="true">Descargar ficha editable <span aria-hidden="true">↓</span></a>;
}
