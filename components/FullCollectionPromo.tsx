"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FULL_COLLECTION, isFullCollectionOpen } from "@/lib/full-collection";
import { trackEbookEvent } from "@/lib/analytics";
import styles from "./FullCollectionPromo.module.css";

const seenKey = FULL_COLLECTION.id + ":popup";
let seenThisVisit = false;

export default function FullCollectionPromo({ home = false }: { home?: boolean }) {
  const [active, setActive] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!isFullCollectionOpen()) return;
    setActive(true);
    const expires = window.setTimeout(() => setActive(false), Date.parse(FULL_COLLECTION.endsAt) - Date.now());
    return () => window.clearTimeout(expires);
  }, []);
  useEffect(() => {
    if (!active || home) return;
    const start = Date.now();
    function show() {
      if (!isFullCollectionOpen() || seenThisVisit || document.hidden || document.querySelector("dialog[open], [aria-modal=true]")) return;
      const checkout = document.getElementById("comprar");
      if (checkout) {
        const bounds = checkout.getBoundingClientRect();
        if (bounds.top < innerHeight && bounds.bottom > 0 || checkout.contains(document.activeElement)) return;
      }
      try { if (localStorage.getItem(seenKey)) return; } catch { /* in-memory limit below */ }
      if (!dialog.current) return;
      dialog.current.showModal();
      seenThisVisit = true;
      try { localStorage.setItem(seenKey, "1"); } catch { /* session still capped */ }
      trackEbookEvent("ebook_collection_promo_viewed", { offer_id: FULL_COLLECTION.id, placement: "popup" });
    }
    function onExit(event: MouseEvent) {
      if (event.relatedTarget === null && event.clientY <= 0 && Date.now() - start >= 30_000 && matchMedia("(pointer: fine)").matches) show();
    }
    function onScroll() {
      const distance = document.documentElement.scrollHeight - innerHeight;
      if (matchMedia("(pointer: coarse)").matches && distance > 0 && scrollY >= distance / 2) show();
    }
    document.addEventListener("mouseout", onExit);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { document.removeEventListener("mouseout", onExit); window.removeEventListener("scroll", onScroll); };
  }, [active, home]);
  if (!active) return null;
  function click(placement: string) {
    trackEbookEvent("ebook_collection_promo_clicked", { offer_id: FULL_COLLECTION.id, placement });
  }
  return <>
    <aside className={home ? styles.homeRibbon : styles.ribbon} aria-label="Colección de ebooks">
      <strong>Colección Full · 7 ebooks y 876+ páginas</strong>
      <Link href={FULL_COLLECTION.path} onClick={() => click("banner")}>Explorar la colección →</Link>
    </aside>
    {!home && <dialog ref={dialog} className={styles.popup} aria-labelledby="full-promo-title">
      <h2 id="full-promo-title">Los siete ebooks de Crece con IA en una colección.</h2>
      <p>Aprende a usar Claude, automatizar tareas y publicar proyectos web. Incluye las futuras actualizaciones de los libros.</p>
      <p>Disponible hasta el {FULL_COLLECTION.deadline}.</p>
      <Link href={FULL_COLLECTION.path} onClick={() => { click("popup"); dialog.current?.close(); }}>Ver los 7 ebooks →</Link>
      <form method="dialog"><button>Seguir explorando</button></form>
    </dialog>}
  </>;
}
