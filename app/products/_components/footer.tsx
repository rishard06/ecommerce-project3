import React, { Suspense } from "react";
import Link from "next/link";

/**
 * Atelier footer. Real routes only: the mockup's Craft, Repairs, Porto and
 * invented voice lines are omitted. The outline wordmark is decoration.
 */
const FOOTER_LINKS = [
  { label: "Shop", href: "/products" },
  { label: "Shipping", href: "/shipping" },
  { label: "Contact", href: "/contact" },
  { label: "Returns", href: "/returns" },
  { label: "FAQ", href: "/faq" },
  { label: "Terms", href: "/terms" },
  { label: "Privacy", href: "/privacy" },
  { label: "Account", href: "/account" },
  { label: "Orders", href: "/orders" },
] as const;

/**
 * Copyright year behind its own boundary, mirroring the shell Footer: reading
 * the clock is request-time work, so the static footer must not postpone with
 * it. The rest of the footer still commits instantly.
 */
function CopyrightYear() {
  return <>{new Date().getFullYear()}</>;
}

export function AtelierFooter() {
  return (
    <footer className="mt-16 pb-10 print:hidden">
      <div className="shell border-t border-line pt-10">
        <div className="flex flex-wrap items-start justify-between gap-8 pb-6">
          <div>
            <Link
              href="/"
              aria-label="tended. home"
              className="inline-flex items-center font-display text-2xl font-semibold tracking-tight text-foreground"
            >
              tended<span className="text-accent-text">.</span>
            </Link>
            <p className="mt-1 text-xs text-muted-foreground">
              Considered essentials
            </p>
          </div>

          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-ink-2">
              {FOOTER_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-11 items-center transition-colors hover:text-accent-text"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* Decorative outline wordmark; the accessible brand is the link above. */}
        <div className="wordmark mt-7" aria-hidden="true">
          tended<span>.</span>
        </div>

        <p className="mt-6 border-t border-line pt-4 text-sm text-ink-2">
          ©{" "}
          <Suspense fallback={null}>
            <CopyrightYear />
          </Suspense>{" "}
          tended. All rights reserved.
        </p>
      </div>
    </footer>
  );
}

export default AtelierFooter;
