"use client";

import { useEffect, useState } from "react";
import type { SubnavSection } from "@/components/profile/StickySubnav";

type Props = { sections: SubnavSection[] };

/**
 * Ivory sticky section chips from the vendor-profile reference. Scrollspy
 * underlines the section in view; narrow screens scroll sideways.
 */
export function ProfileChipNav({ sections }: Props) {
  const [active, setActive] = useState(sections[0]?.id ?? "");

  useEffect(() => {
    const targets = sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => el !== null);
    if (targets.length === 0) return;

    const visible = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.set(entry.target.id, entry.intersectionRatio);
          else visible.delete(entry.target.id);
        }
        for (const section of sections) {
          if (visible.has(section.id)) {
            setActive(section.id);
            return;
          }
        }
      },
      { rootMargin: "-20% 0px -60% 0px", threshold: [0, 0.1, 0.5] },
    );
    targets.forEach((t) => observer.observe(t));

    const onScroll = () => {
      if (window.scrollY < window.innerHeight * 0.35) setActive(sections[0]?.id ?? "");
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [sections]);

  if (sections.length === 0) return null;

  return (
    <nav className="vp-chipnav" aria-label="Profile sections">
      <ul>
        {sections.map((section) => (
          <li key={section.id}>
            <a href={`#${section.id}`} className={active === section.id ? "on" : undefined}>
              {section.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
