import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AuthButtons } from "@/components/AuthButtons";
import { FounderCounter } from "@/components/FounderCounter";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  adminMembershipsKey,
  adminSetMembership,
  founderSlotsKey,
  listMemberships,
  useIsAdmin,
  useSessionUser,
} from "@/lib/membership";
import { activeTier, formatDate, offerFor, type Membership } from "@/lib/pricing";
import { TIER_RULES, type Tier } from "@/lib/templates";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin - KartuBisnisKu" },
      {
        name: "description",
        content: "Halaman admin KartuBisnisKu untuk mengaktifkan paket pengguna.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const user = useSessionUser();
  const isAdmin = useIsAdmin(user?.id);

  return (
    <div className="min-h-screen bg-muted/40">
      <SiteHeader showCta={false} />
      <main className="mx-auto grid max-w-2xl gap-5 px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          Admin: Paket Pengguna
        </h1>
        {!user ? (
          <section className="grid gap-4 rounded-2xl border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground">Masuk dengan akun admin untuk lanjut.</p>
            <AuthButtons returnTo="/admin" />
          </section>
        ) : isAdmin.isLoading ? (
          <p className="text-sm text-muted-foreground">Memuat...</p>
        ) : !isAdmin.data ? (
          <p className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
            Halaman ini khusus admin. Akun {user.email ?? "ini"} bukan admin.
          </p>
        ) : (
          <AdminList />
        )}
      </main>
    </div>
  );
}

function AdminList() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState("");
  const list = useQuery({ queryKey: adminMembershipsKey, queryFn: listMemberships });
  const setTier = useMutation({
    mutationFn: ({ userId, tier }: { userId: string; tier: Tier }) =>
      adminSetMembership(userId, tier),
    onSuccess: async (_data, { tier }) => {
      toast.success(
        tier === "free"
          ? "Pengguna kembali ke FREE."
          : `Paket ${TIER_RULES[tier].label} aktif 1 tahun.`,
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminMembershipsKey }),
        queryClient.invalidateQueries({ queryKey: founderSlotsKey }),
        queryClient.invalidateQueries({ queryKey: ["membership"] }),
      ]);
    },
    onError: () => toast.error("Gagal mengubah paket. Coba lagi."),
  });

  const q = filter.trim().toLowerCase();
  const rows = (list.data ?? [])
    .filter((m) => !q || m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q))
    .sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending"));
  const pendingCount = (list.data ?? []).filter((m) => m.status === "pending").length;

  return (
    <>
      <FounderCounter />
      <p className="text-sm text-muted-foreground">
        {pendingCount} pengguna Menunggu Verifikasi. Cek bukti transfer di WhatsApp, lalu aktifkan
        paketnya. Slot Founder baru berkurang saat kamu mengaktifkan.
      </p>
      <Input
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder="Cari nama atau email"
        aria-label="Cari nama atau email"
        className="h-12 bg-card text-base"
      />
      {list.isLoading && <p className="text-sm text-muted-foreground">Memuat pengguna...</p>}
      {list.isError && <p className="text-sm text-destructive">Daftar pengguna gagal dimuat.</p>}
      {list.data && rows.length === 0 && (
        <p className="rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground">
          Belum ada pengguna.
        </p>
      )}
      <ul className="grid gap-3">
        {rows.map((m) => (
          <UserRow
            key={m.userId}
            m={m}
            busy={setTier.isPending}
            onSet={(tier) => setTier.mutate({ userId: m.userId, tier })}
          />
        ))}
      </ul>
    </>
  );
}

function UserRow({
  m,
  busy,
  onSet,
}: {
  m: Membership;
  busy: boolean;
  onSet: (tier: Tier) => void;
}) {
  const tier = activeTier(m);
  const request =
    m.status === "pending" && m.requestedTier
      ? offerFor(m.requestedTier, m.requestedFounder)
      : null;
  return (
    <li className="grid gap-3 rounded-2xl border border-border bg-card p-4">
      <div className="min-w-0">
        <p className="truncate text-base font-bold text-foreground">{m.name || "(tanpa nama)"}</p>
        <p className="truncate text-sm text-muted-foreground">{m.email || "(tanpa email)"}</p>
        <p className="mt-1 text-sm text-foreground">
          Paket: <span className="font-bold">{TIER_RULES[tier].label}</span>
          {tier !== "free" && m.isFounder ? " Founder" : ""}
          {tier !== "free" && m.expiresAt ? `, aktif sampai ${formatDate(m.expiresAt)}` : ""}
          {tier === "free" && m.tier !== "free" && m.expiresAt
            ? ` (${TIER_RULES[m.tier].label} berakhir ${formatDate(m.expiresAt)})`
            : ""}
        </p>
        {request && (
          <p className="mt-2 rounded-lg bg-gold/20 px-3 py-2 text-sm font-semibold text-gold-foreground">
            Menunggu Verifikasi: {request.name}, {request.price}
            {m.requestedAt ? `, ${formatDate(m.requestedAt)}` : ""}
          </p>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Button
          className="h-12 whitespace-normal px-2 text-sm font-semibold"
          disabled={busy}
          onClick={() => onSet("pro")}
        >
          Aktifkan PRO
        </Button>
        <Button
          className="h-12 whitespace-normal px-2 text-sm font-semibold"
          disabled={busy}
          onClick={() => onSet("superpro")}
        >
          Aktifkan SUPER PRO
        </Button>
        <Button
          variant="outline"
          className="h-12 whitespace-normal px-2 text-sm font-semibold"
          disabled={busy || (m.tier === "free" && m.status === "none")}
          onClick={() => onSet("free")}
        >
          Jadikan FREE
        </Button>
      </div>
    </li>
  );
}
