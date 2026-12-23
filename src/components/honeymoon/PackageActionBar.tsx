"use client";

import { useEffect, useState } from "react";
import { formatINR } from "@/lib/format";

type Props = {
  name: string;
  fromPrice?: number;
};

/**
 * Mobile sticky bar from the package reference: price + request CTA, shown
 * after the hero. Hidden on desktop (CSS).
 */
export function PackageActionBar({ name, fromPrice }: Props) {
  const [on, setOn] = useState(false);

  useEffect(() => {
    const onScroll = () => setOn(window.scrollY > window.innerHeight * 0.55);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className={`hbar${on ? " on" : ""}`} aria-hidden={!on} inert={!on ? true : undefined}>
      <div>
        <span>{name}</span>
        {fromPrice !== undefined ? <b>From {formatINR(fromPrice)}</b> : <b>On request</b>}
      </div>
      <a className="btn" href="#enquire" tabIndex={on ? 0 : -1}>
        Request to book
      </a>
    </div>
  );
}
