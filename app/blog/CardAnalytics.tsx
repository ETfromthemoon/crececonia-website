"use client";

import { useEffect } from "react";
import { trackEvent } from "@/lib/analytics";

export default function CardAnalytics() {
  useEffect(() => {
    const cards = document.querySelectorAll<HTMLAnchorElement>("a[data-blog-card]");
    function track(card: HTMLAnchorElement, name: string) {
      trackEvent(name, { article_slug: card.dataset.blogCard, placement: card.dataset.position });
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio < 0.5) continue;
        track(entry.target as HTMLAnchorElement, "blog_card_viewed");
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.5 });
    cards.forEach(card => observer.observe(card));
    function onClick(event: MouseEvent) {
      if (event.type === "auxclick" && event.button !== 1) return;
      const card = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[data-blog-card]") : null;
      if (card) track(card, "blog_card_opened");
    }
    document.addEventListener("click", onClick);
    document.addEventListener("auxclick", onClick);
    return () => {
      observer.disconnect();
      document.removeEventListener("click", onClick);
      document.removeEventListener("auxclick", onClick);
    };
  }, []);
  return null;
}
