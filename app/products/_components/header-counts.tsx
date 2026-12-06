"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { HeartIcon } from "lucide-react";

import { CartBadge } from "@/features/cart/components/CartBadge";
import { useFavoritesStore } from "@/lib/store/favorites-store";

/**
 * Client leaves for the atelier header's live counts. The header itself stays
 * a server component; only the store subscriptions live here, guarded by a
 * mount flag so the first client paint matches the server markup (count 0).
 */
/** Shell NavBar ghost treatment: outline ring, ghost fill, lime fill with a dark icon on hover. */
const TOOL_CLASS =
  "relative inline-flex min-h-11 items-center justify-center rounded-full border border-line text-gray-secondary transition-colors hover:border-action hover:bg-action hover:text-action-foreground";

export function FavoritesLink() {
  const [mounted, setMounted] = useState(false);
  const items = useFavoritesStore((state) => state.items);
  const count = mounted ? items.length : 0;

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <Link
      href="/favorites"
      aria-label={`Favorites, ${count} saved`}
      className={`${TOOL_CLASS} size-11`}
    >
      <HeartIcon className="size-[17px]" aria-hidden="true" />
      <CartBadge count={count} />
    </Link>
  );
}
