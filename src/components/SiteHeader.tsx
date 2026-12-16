import { Link, useRouterState } from "@tanstack/react-router";
import { LogOut, UserRound } from "lucide-react";
import { useSessionUser } from "@/lib/membership";
import { cn } from "@/lib/utils";
import { Logo } from "./Logo";

const PILL =
  "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-all active:scale-[0.98]";

export function SiteHeader() {
  const user = useSessionUser();
  const pathname = useRouterState({
    select: (state) => state.location.pathname.replace(/\/+$/, "") || "/",
  });
  const isAdminRoute =
    pathname === "/dashboard" ||
    pathname === "/master" ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/");

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
        <Link to="/" className="min-w-0" aria-label="KartuBisnisKu - Halaman Utama">
          <Logo />
        </Link>
        <div className="flex shrink-0 items-center gap-2">
          {isAdminRoute ? (
            <a
              href="/admin/logout"
              className={cn(PILL, "bg-primary text-primary-foreground hover:bg-primary/90")}
            >
              <LogOut className="size-4" aria-hidden />
              Keluar
            </a>
          ) : (
            <>
              <Link
                to="/sampelkartubisnisku"
                className={cn(
                  PILL,
                  "border border-border bg-white text-foreground shadow-xs hover:bg-muted",
                )}
              >
                Contoh Kartu
              </Link>
              <Link
                to="/buat"
                className={cn(
                  PILL,
                  "bg-primary text-primary-foreground shadow-md hover:bg-primary/90",
                )}
              >
                Buat Kartu
              </Link>
              <Link
                to="/akun"
                className={cn(
                  PILL,
                  "border border-border bg-white text-foreground shadow-xs hover:bg-muted",
                )}
              >
                <UserRound className="size-4" aria-hidden />
                {user ? "Akun" : "Masuk"}
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
