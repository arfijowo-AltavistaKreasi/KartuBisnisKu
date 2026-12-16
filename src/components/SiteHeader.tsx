import { Link, useRouterState } from "@tanstack/react-router";
import { LogOut, UserRound } from "lucide-react";
import { useSessionUser } from "@/lib/membership";
import { cn } from "@/lib/utils";
import { Logo } from "./Logo";

const PILL =
  "inline-flex min-h-[40px] items-center justify-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition-all active:scale-[0.98] sm:min-h-[44px] sm:gap-1.5 sm:px-4 sm:py-2 sm:text-sm";

const ACTIVE = "bg-primary text-primary-foreground shadow-md hover:bg-primary/90";
const INACTIVE = "border border-border bg-white text-foreground shadow-xs hover:bg-muted";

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

  const isSampel = pathname === "/sampelkartubisnisku";
  const isBuat = pathname === "/buat";
  const isAkun = pathname === "/akun";

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-12 max-w-6xl items-center justify-between gap-2 px-3 sm:h-16 sm:gap-3 sm:px-6">
        <Link to="/" className="min-w-0" aria-label="KartuBisnisKu - Halaman Utama">
          <Logo />
        </Link>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {isAdminRoute ? (
            <a
              href="/admin/logout"
              className={cn(PILL, "bg-primary text-primary-foreground hover:bg-primary/90")}
            >
              <LogOut className="size-3.5 sm:size-4" aria-hidden />
              Keluar
            </a>
          ) : (
            <>
              <Link
                to="/sampelkartubisnisku"
                className={cn(PILL, isSampel ? ACTIVE : INACTIVE)}
                aria-current={isSampel ? "page" : undefined}
              >
                Contoh Kartu
              </Link>
              <Link
                to="/buat"
                className={cn(PILL, isBuat ? ACTIVE : INACTIVE)}
                aria-current={isBuat ? "page" : undefined}
              >
                Buat Kartu
              </Link>
              <Link
                to="/akun"
                className={cn(PILL, isAkun ? ACTIVE : INACTIVE)}
                aria-current={isAkun ? "page" : undefined}
              >
                <UserRound className="size-3.5 sm:size-4" aria-hidden />
                <span className="inline-flex items-center gap-1">{user ? "Akun" : "Masuk"}</span>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
