import { Link } from "@tanstack/react-router";
import { Logo } from "./Logo";

export function SiteHeader({ showCta = true }: { showCta?: boolean }) {
  return (
    <header className="sticky top-0 z-30 border-b-2 border-gold bg-primary text-primary-foreground">
      <div className="mx-auto grid h-16 max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 sm:px-6">
        <Link to="/" className="min-w-0" aria-label="KartuBisnisKu - Halaman Utama">
          <Logo />
        </Link>
        {showCta && (
          <Link
            to="/buat"
            className="inline-flex h-11 shrink-0 items-center rounded-full bg-gold px-5 text-sm font-bold text-gold-foreground transition-colors hover:bg-gold/90"
          >
            Buat Kartu
          </Link>
        )}
      </div>
    </header>
  );
}
