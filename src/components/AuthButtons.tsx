import { useRouter } from "@tanstack/react-router";
import { LogIn, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable-client";

interface Props {
  /** Page to land on after signing in. */
  returnTo: "/akun" | "/buat" | "/admin";
  /** Runs right before leaving for the sign-in page, e.g. to keep a draft. */
  onBeforeSignIn?: () => void;
}

/** "Masuk" and "Buat Akun Baru"; the method (Google, email code, ...) is chosen on the sign-in page. */
export function AuthButtons({ returnTo, onBeforeSignIn }: Props) {
  const router = useRouter();
  const start = (kind: "signIn" | "signUp") => {
    onBeforeSignIn?.();
    const options = { callbackURL: returnTo, errorCallbackURL: "/akun", locale: "id" };
    const run = kind === "signIn" ? lovable.auth.signIn(options) : lovable.auth.signUp(options);
    void run.then(({ error }) => {
      if (error) toast.error("Belum berhasil masuk. Coba lagi ya.");
      else void router.invalidate();
    });
  };
  return (
    <div className="grid gap-2">
      <Button size="lg" className="h-14 text-base font-semibold" onClick={() => start("signIn")}>
        <LogIn className="size-5" aria-hidden />
        Masuk
      </Button>
      <Button
        variant="outline"
        size="lg"
        className="h-14 text-base font-semibold"
        onClick={() => start("signUp")}
      >
        <UserPlus className="size-5" aria-hidden />
        Buat Akun Baru
      </Button>
    </div>
  );
}
