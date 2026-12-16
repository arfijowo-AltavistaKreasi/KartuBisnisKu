import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { LogIn, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { postJson } from "@/lib/api";
import { accountKey } from "@/lib/membership";

interface Props {
  /** Page to land on after signing in. */
  returnTo: "/akun" | "/buat" | "/admin";
  /** Runs right before the form is sent, e.g. to keep a draft. */
  onBeforeSignIn?: () => void;
}

/** Email and password sign-in, stored in Cloudflare D1. */
export function AuthButtons({ onBeforeSignIn }: Props) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [business, setBusiness] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onBeforeSignIn?.();
    setBusy(true);
    setError("");
    const body =
      mode === "login"
        ? { action: "login", email, password }
        : { action: "register", email, password, name, business };
    void postJson("/api/user/auth", body)
      .then(async () => {
        await queryClient.invalidateQueries({ queryKey: accountKey });
        await queryClient.invalidateQueries({ queryKey: ["founder-slots"] });
        await router.invalidate();
        toast.success(mode === "login" ? "Kamu sudah masuk." : "Akun dibuat. Kamu sudah masuk.");
        setPassword("");
      })
      .catch((caught: unknown) => {
        const message =
          caught instanceof Error ? caught.message : "Belum berhasil masuk. Coba lagi.";
        setError(message);
        toast.error(message);
      })
      .finally(() => setBusy(false));
  };

  return (
    <form onSubmit={submit} className="grid gap-3">
      {error && (
        <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      {mode === "register" && (
        <>
          <div className="grid gap-1.5">
            <Label htmlFor="auth-name" className="text-sm font-medium">
              Nama
            </Label>
            <Input
              id="auth-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              className="h-12 text-base"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="auth-business" className="text-sm font-medium">
              Nama Bisnis (opsional)
            </Label>
            <Input
              id="auth-business"
              value={business}
              onChange={(event) => setBusiness(event.target.value)}
              autoComplete="organization"
              className="h-12 text-base"
            />
          </div>
        </>
      )}
      <div className="grid gap-1.5">
        <Label htmlFor="auth-email" className="text-sm font-medium">
          Email
        </Label>
        <Input
          id="auth-email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          placeholder="nama@gmail.com"
          className="h-12 text-base"
        />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="auth-password" className="text-sm font-medium">
          Password
        </Label>
        <Input
          id="auth-password"
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          placeholder="Minimal 8 karakter"
          className="h-12 text-base"
        />
      </div>
      <Button
        type="submit"
        className="h-12 rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-md transition-all hover:bg-primary/90 active:scale-[0.98]"
        disabled={busy}
      >
        <LogIn className="size-4" aria-hidden />
        {busy ? "Memproses..." : mode === "login" ? "Masuk" : "Buat Akun"}
      </Button>
      <Button
        type="button"
        variant="outline"
        className="h-12 rounded-full border-border bg-white text-sm font-semibold text-foreground shadow-xs transition-all hover:bg-muted active:scale-[0.98]"
        disabled={busy}
        onClick={() => {
          setMode(mode === "login" ? "register" : "login");
          setError("");
        }}
      >
        <UserPlus className="size-4" aria-hidden />
        {mode === "login" ? "Buat Akun Baru" : "Sudah punya akun? Masuk"}
      </Button>
    </form>
  );
}
