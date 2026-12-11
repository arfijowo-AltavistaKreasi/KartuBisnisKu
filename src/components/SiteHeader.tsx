import { Link, useRouterState } from "@tanstack/react-router";
import { LogOut, UserRound } from "lucide-react";
import { useSessionUser } from "@/lib/membership";
import { Logo } from "./Logo";

export function SiteHeader({ showCta = true }: { showCta?: boolean }) {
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
    <header className="sticky top-0 z-30 border-b-2 border-gold bg-primary text-primary-foreground">
      <div className="mx-auto grid h-16 max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 sm:px-6">
        <Link to="/" className="min-w-0" aria-label="KartuBisnisKu - Halaman Utama">
          <Logo />
        </Link>
        <div className="flex shrink-0 items-center gap-2">
          {isAdminRoute ? (
            <a
              href="/admin/logout"
              className="inline-flex h-11 items-center gap-1.5 rounded-full bg-red-600 px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-red-700"
            >
              <LogOut className="size-4" aria-hidden />
              Keluar
            </a>
          ) : (
            <>
              <Link
                to="/akun"
                className="inline-flex h-11 items-center gap-1.5 rounded-full border border-gold/60 px-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-foreground/10"
              >
                <UserRound className="size-4" aria-hidden />
                {user ? "Akun" : "Masuk"}
              </Link>
              {showCta && (
                <Link
                  to="/buat"
                  className="inline-flex h-11 items-center rounded-full bg-gold px-4 text-sm font-bold text-gold-foreground transition-colors hover:bg-gold/90"
                >
                  Buat Kartu
                </Link>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
}
