"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { getEbookAnalyticsAttribution, getEbookAnalyticsDistinctId, trackEbookEvent } from "@/lib/analytics";
import { FULL_COLLECTION, formatCollectionPrice, isFullCollectionOpen } from "@/lib/full-collection";

const REPORTED_BUYERS = 15;

export function CollectionDeadline({ initialTime }: { initialTime: number }) {
  const [now, setNow] = useState(initialTime);
  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(tick);
  }, []);
  if (!isFullCollectionOpen(now)) return <span>Promoción cerrada</span>;
  const minutes = Math.ceil((Date.parse(FULL_COLLECTION.endsAt) - now) / 60_000);
  return <span className="clock">Quedan {Math.floor(minutes / 1440)} d · {Math.floor(minutes % 1440 / 60)} h · {minutes % 60} min</span>;
}

export function CollectionBuyers() {
  const [buyers, setBuyers] = useState(REPORTED_BUYERS);
  useEffect(() => {
    const controller = new AbortController();
    async function refresh() {
      if (document.hidden) return;
      try {
        const res = await fetch("/api/ebook/coleccion-full/compradores", { signal: controller.signal });
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (!controller.signal.aborted && Number.isSafeInteger(data.buyers)) setBuyers(REPORTED_BUYERS + data.buyers);
      } catch { /* Keep the user-provided count when live stats are unavailable. */ }
    }
    void refresh();
    const interval = window.setInterval(refresh, 60_000);
    return () => { controller.abort(); window.clearInterval(interval); };
  }, []);
  return <span>{buyers} {buyers === 1 ? "persona ha comprado" : "personas han comprado"} esta colección</span>;
}

export function CollectionCheckout({ originalPrice }: { originalPrice: number }) {
  const [open, setOpen] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  useEffect(() => {
    const expire = () => setOpen(isFullCollectionOpen());
    const restore = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      pending.current = false;
      setBusy(false);
      expire();
    };
    expire();
    const timer = window.setTimeout(expire, Math.max(0, Date.parse(FULL_COLLECTION.endsAt) - Date.now()));
    document.addEventListener("visibilitychange", expire);
    window.addEventListener("pageshow", restore);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", expire);
      window.removeEventListener("pageshow", restore);
    };
  }, []);
  async function buy(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    if (!isFullCollectionOpen()) { setOpen(false); return; }
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      trackEbookEvent("ebook_checkout_requested", { offer_id: FULL_COLLECTION.id, item_count: FULL_COLLECTION.resources.length });
      const res = await fetch("/api/flow/create", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email, resources: FULL_COLLECTION.resources, offerId: FULL_COLLECTION.id, expectedAmount: FULL_COLLECTION.price,
          analyticsDistinctId: getEbookAnalyticsDistinctId(), analyticsAttribution: getEbookAnalyticsAttribution(),
        }),
      });
      const data = await res.json();
      if (res.status === 410) setOpen(false);
      if (!res.ok || !data.redirectUrl) throw new Error(data.error || "No pudimos iniciar el pago. Inténtalo nuevamente.");
      window.location.assign(data.redirectUrl);
    } catch (cause) {
      pending.current = false;
      setBusy(false);
      setError(cause instanceof Error && !(cause instanceof TypeError) && !(cause instanceof SyntaxError)
        ? cause.message : "No pudimos conectar con el pago. Inténtalo nuevamente.");
    }
  }
  if (!open) return <p>La promoción terminó. <a href="/ebooks">Explorar los ebooks disponibles</a></p>;
  const saving = originalPrice - FULL_COLLECTION.price;
  const percent = (saving * 100 / originalPrice).toLocaleString("es-CL", { maximumFractionDigits: 1 });
  return <form className="price-panel" onSubmit={buy}>
    <p className="old">Los 7 ebooks por separado <del>{formatCollectionPrice(originalPrice)}</del></p>
    <div className="offer-price"><span className="price">{formatCollectionPrice(FULL_COLLECTION.price)} <small>CLP</small></span>
      <span className="discount">{percent}% de descuento</span></div>
    <p className="saving">Ahorras <strong>{formatCollectionPrice(saving)}</strong> con la colección.</p>
    <label htmlFor="collection-email">Correo para recibir los libros</label>
    <input id="collection-email" name="email" type="email" required autoComplete="email" maxLength={254} placeholder="tu@correo.cl" />
    <button className="buy" disabled={busy}>{busy ? "Abriendo el pago…" : "Comprar los 7 ebooks"} <b aria-hidden="true">→</b></button>
    {error && <p role="alert">{error}</p>}
    <p className="meta">Pago único vía Flow · Descarga en PDF móvil y A4</p>
  </form>;
}
