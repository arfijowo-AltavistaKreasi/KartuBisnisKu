import { Link, useRouterState } from "@tanstack/react-router";
import { LogOut, UserRound } from "lucide-react";
import { useSessionUser } from "@/lib/membership";
import { cn } from "@/lib/utils";
import { Logo } from "./Logo";

const PILL =
  "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-all active:scale-[0.98]";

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
    <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-[#F7F7F5]/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
        <Link to="/" className="min-w-0" aria-label="KartuBisnisKu - Halaman Utama">
          <Logo />
        </Link>
        <div className="flex shrink-0 items-center gap-2">
          {isAdminRoute ? (
            <a href="/admin/logout" className={cn(PILL, "bg-red-600 text-white hover:bg-red-700")}>
              <LogOut className="size-4" aria-hidden />
              Keluar
            </a>
          ) : (
            <>
              <Link
                to="/akun"
                className={cn(
                  PILL,
                  "border border-zinc-200/90 bg-white text-zinc-800 shadow-xs hover:bg-zinc-50",
                )}
              >
                <UserRound className="size-4" aria-hidden />
                {user ? "Akun" : "Masuk"}
              </Link>
              {showCta && (
                <Link
                  to="/buat"
                  className={cn(PILL, "bg-emerald-700 text-white shadow-md hover:bg-emerald-800")}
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
