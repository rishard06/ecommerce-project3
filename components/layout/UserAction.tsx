"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { authClient, signOut, useSession } from "../../lib/auth-client";
import { useCartStore } from "@/lib/store/cart-store";
import { useFavoritesStore } from "@/lib/store/favorites-store";
import { cn } from "@/lib/utils";

export default function UserAction() {
  const { data: session } = useSession();
  const router = useRouter();
  const clearCart = useCartStore((state) => state.clearCart);
  const clearFavorites = useFavoritesStore((state) => state.clearFavorites);

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            "rounded-full border border-line text-gray-secondary hover:border-action hover:bg-action hover:text-action-foreground",
            session?.user?.image ? "overflow-hidden p-0" : "bg-surface-light",
          )}
          aria-label={session?.user ? "Account menu" : "Sign in"}
        >
          {session?.user?.image ? (
            <img
              src={session.user.image}
              alt=""
              className="size-full object-cover"
            />
          ) : (
            <UserIcon className="size-5" aria-hidden="true" />
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="glass-component w-56 px-4 py-2">
        <DropdownMenuLabel className="p-0">
          {session?.user ? session.user.name : "My Account"}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {session?.user ? (
          <>
            <DropdownMenuItem onClick={() => router.push("/account")} className="cursor-pointer">
              Dashboard
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/account/orders")} className="cursor-pointer">
              Orders
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/account/profile")} className="cursor-pointer">
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/account/settings")} className="cursor-pointer">
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={async () => {
                await authClient.revokeSessions();
                await signOut();
                router.push("/");
                clearCart();
                clearFavorites();
              }}
              className="cursor-pointer"
            >
              Log Out
            </DropdownMenuItem>
          </>
        ) : (
          <DropdownMenuItem
            onClick={() => router.push("/login")}
            className="cursor-pointer"
          >
            Sign In
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
