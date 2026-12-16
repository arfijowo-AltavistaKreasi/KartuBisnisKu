import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/SiteHeader";
import { loadAdminData, sendAdminAction } from "@/lib/admin-api";
import type { AdminAction, AdminDatabase, AdminUser } from "@/lib/admin-d1";

export const Route = createFileRoute("/master")({
  head: () => ({
    meta: [
      { title: "Master Key - KartuBisnisKu" },
      { name: "description", content: "Akses metadata administrasi D1." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MasterPage,
});

type RuntimeState = "checking" | "local" | "worker";

const EMPTY_USERS: AdminUser[] = [];

function MasterPage() {
  const [runtime, setRuntime] = useState<RuntimeState>("checking");
  const [data, setData] = useState<AdminDatabase | null>(null);
  const [loadError, setLoadError] = useState("");
  const [reason, setReason] = useState("");
  const [openReason, setOpenReason] = useState("");
  const [openUserId, setOpenUserId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [userPage, setUserPage] = useState(1);
  const [busy, setBusy] = useState(false);

  const loadDatabase = useCallback(async (): Promise<void> => {
    setLoadError("");
    try {
      setData(await loadAdminData("master"));
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Data admin tidak dapat dimuat.");
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (isLocalhost(window.location.hostname)) {
      setRuntime("local");
      return;
    }
    setRuntime("worker");
    void loadDatabase();
  }, [loadDatabase]);

  const users = data?.users ?? EMPTY_USERS;
  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase();
    return users.filter((user) => {
      return (
        !term ||
        user.name.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term) ||
        user.business.toLowerCase().includes(term)
      );
    });
  }, [search, users]);

  useEffect(() => {
    setUserPage(1);
  }, [search]);

  const USERS_PER_PAGE = 25;
  const pagedUsers = useMemo(() => {
    const start = (userPage - 1) * USERS_PER_PAGE;
    return filteredUsers.slice(start, start + USERS_PER_PAGE);
  }, [filteredUsers, userPage]);
  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / USERS_PER_PAGE));

  const selectedUser = users.find((user) => user.id === openUserId) ?? null;
  const selectedOrders = useMemo(
    () =>
      selectedUser
        ? (data?.orders ?? []).filter(
            (order) => order.email.toLowerCase() === selectedUser.email.toLowerCase(),
          )
        : [],
    [data?.orders, selectedUser],
  );
  const selectedCards = useMemo(
    () =>
      selectedUser
        ? (data?.cards ?? []).filter(
            (card) => card.userEmail.toLowerCase() === selectedUser.email.toLowerCase(),
          )
        : [],
    [data?.cards, selectedUser],
  );
  const masterLogs = (data?.logs ?? []).filter((entry) => entry.action.startsWith("MASTER KEY"));

  async function runAction(action: AdminAction, message: string): Promise<boolean> {
    setBusy(true);
    try {
      setData(await sendAdminAction(action, "master"));
      toast.success(message);
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Perubahan belum berhasil disimpan.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function openUser(user: AdminUser): Promise<void> {
    const adminReason = reason.trim();
    if (!adminReason) {
      toast.error("Isi alasan sebelum membuka metadata akun.");
      return;
    }
    const opened = await runAction(
      { type: "master.open", id: user.id, reason: adminReason },
      "Akses Master Key dicatat.",
    );
    if (opened) {
      setOpenReason(adminReason);
      setOpenUserId(user.id);
    }
  }

  async function closeUser(): Promise<void> {
    if (!selectedUser || !openReason) return;
    const closed = await runAction(
      { type: "master.close", id: selectedUser.id, reason: openReason },
      "Keluar dari metadata akun; aktivitas dicatat.",
    );
    if (closed) {
      setOpenUserId(null);
      setOpenReason("");
      setReason("");
    }
  }

  if (runtime === "checking") {
    return (
      <AdminShell>
        <p>Memeriksa akses...</p>
      </AdminShell>
    );
  }

  if (runtime === "local") {
    return (
      <AdminShell>
        <StatusMessage
          title="Mode Dev - Aktifkan Cloudflare Access di production"
          message="Master Key tidak tersedia di localhost dan tidak memakai password demo."
        />
      </AdminShell>
    );
  }

  if (loadError) {
    return (
      <AdminShell>
        <StatusMessage
          title="Akses Ditolak - Login Admin Diperlukan"
          message={loadError}
          retry={() => void loadDatabase()}
        />
      </AdminShell>
    );
  }

  if (!data) {
    return (
      <AdminShell>
        <p>Memuat metadata admin D1...</p>
      </AdminShell>
    );
  }

  if (selectedUser) {
    return (
      <AdminShell>
        <main className="grid gap-4 pb-16">
          <section className="rounded-2xl bg-destructive p-5 text-center text-white">
            <h1 className="text-xl font-extrabold">
              MODE MASTER KEY AKTIF - Anda sedang membuka akun {selectedUser.name}
            </h1>
            <p className="mt-1 text-sm">
              Alasan: {openReason} · Ini hanya metadata D1, bukan sesi atau kartu live pengguna.
            </p>
            <Button
              className="mt-4"
              variant="secondary"
              disabled={busy}
              onClick={() => void closeUser()}
            >
              Keluar dari Akun Ini - Kembali ke Admin
            </Button>
          </section>

          <section className="grid gap-3 rounded-2xl border border-border bg-card p-5">
            <h2 className="text-xl font-bold">{selectedUser.name}</h2>
            <p className="text-muted-foreground">{selectedUser.business}</p>
            <p className="break-all text-sm text-primary">
              {selectedUser.cardLink || "Belum ada link kartu"}
            </p>
            <p className="text-sm">
              Tier metadata: {selectedUser.tier} · Aktif sampai:{" "}
              {selectedUser.expiresAt ? formatDate(selectedUser.expiresAt) : "—"}
            </p>
            <p className="text-sm">
              Status metadata: {selectedUser.cardStatus} · Peringatan: {selectedUser.warnings}
            </p>
            <div className="rounded-xl border border-border bg-background p-4">
              <h3 className="font-bold">Preview kartu dari metadata D1</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Preview ini bukan renderer kartu live dan tidak membaca data D1.
              </p>
              <div className="mt-3 rounded-xl border border-border p-5 text-center">
                <p className="text-xl font-bold">{selectedUser.name}</p>
                <p className="mt-1 text-muted-foreground">{selectedUser.business}</p>
                {selectedUser.cardLink && (
                  <p className="mt-2 break-all text-sm text-primary">{selectedUser.cardLink}</p>
                )}
              </div>
              {selectedCards.map((card) => (
                <p key={card.id} className="mt-2 text-xs text-muted-foreground">
                  Data kartu D1: {card.status} · {card.cardData}
                </p>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                disabled={busy}
                onClick={() =>
                  void runAction(
                    { type: "user.action", id: selectedUser.id, action: "extend" },
                    "Masa berlaku metadata diperpanjang.",
                  )
                }
              >
                Perpanjang
              </Button>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() =>
                  void runAction(
                    { type: "user.action", id: selectedUser.id, action: "warning" },
                    "Peringatan metadata ditambahkan.",
                  )
                }
              >
                Peringatan +1
              </Button>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() =>
                  void runAction(
                    { type: "user.action", id: selectedUser.id, action: "freeze" },
                    "Metadata dibekukan.",
                  )
                }
              >
                Freeze
              </Button>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() =>
                  void runAction(
                    { type: "user.action", id: selectedUser.id, action: "unfreeze" },
                    "Metadata dibuka.",
                  )
                }
              >
                Buka Freeze
              </Button>
              <Button
                variant="destructive"
                disabled={busy}
                onClick={() =>
                  void runAction(
                    { type: "user.action", id: selectedUser.id, action: "block" },
                    "Metadata diblokir.",
                  )
                }
              >
                Blokir
              </Button>
            </div>
          </section>

          <section className="grid gap-2 rounded-2xl border border-border bg-card p-5">
            <h2 className="font-bold">Order pada D1 untuk {selectedUser.email}</h2>
            {selectedOrders.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada order yang dicatat.</p>
            ) : (
              selectedOrders.map((order) => (
                <article key={order.id} className="rounded-lg border border-border p-3 text-sm">
                  {order.paket} · {formatRupiah(order.nominal)} · {order.status} ·{" "}
                  {formatDate(order.created_at)}
                </article>
              ))
            )}
          </section>
        </main>
      </AdminShell>
    );
  }

  return (
    <AdminShell>
      <main className="grid gap-5 pb-16">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">Master Key</h1>
            <p className="text-sm text-muted-foreground">
              Mengakses metadata D1 saja; tidak membuka akun live pengguna.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link to="/dashboard">Ke Dashboard</Link>
          </Button>
        </header>

        <section className="grid gap-3 rounded-2xl border border-border bg-card p-4">
          <label className="grid gap-1 text-sm">
            Alasan membuka metadata akun (wajib)
            <textarea
              className="min-h-24 rounded-lg border border-input bg-background p-3"
              required
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Contoh: menindaklanjuti laporan pengguna"
            />
          </label>
          <label className="grid gap-1 text-sm">
            Cari pengguna
            <input
              className="h-10 rounded-lg border border-input bg-background px-3"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Nama, email, atau bisnis"
            />
          </label>
          {filteredUsers.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
              Belum ada metadata pengguna yang cocok.
            </p>
          ) : (
            pagedUsers.map((user) => (
              <article
                key={user.id}
                className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-[1fr_auto]"
              >
                <div>
                  <p className="font-semibold">
                    {user.name} · {user.tier}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {user.email} · {user.business}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Status: {user.cardStatus} · Peringatan: {user.warnings} · Expired:{" "}
                    {user.expiresAt ? formatDate(user.expiresAt) : "—"}
                  </p>
                </div>
                <Button disabled={busy || !reason.trim()} onClick={() => void openUser(user)}>
                  Buka Akun (Master Key)
                </Button>
              </article>
            ))
          )}
          {filteredUsers.length > USERS_PER_PAGE && (
            <div className="flex items-center justify-between gap-2 text-sm">
              <Button
                variant="outline"
                disabled={userPage <= 1}
                onClick={() => setUserPage((page) => Math.max(1, page - 1))}
              >
                Sebelumnya
              </Button>
              <span className="text-muted-foreground">
                Halaman {userPage} dari {totalPages}
              </span>
              <Button
                variant="outline"
                disabled={userPage >= totalPages}
                onClick={() => setUserPage((page) => Math.min(totalPages, page + 1))}
              >
                Berikutnya
              </Button>
            </div>
          )}
        </section>

        <section className="grid gap-2 rounded-2xl border border-border bg-card p-4">
          <h2 className="font-bold">Log Master Key</h2>
          {masterLogs.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada aktivitas Master Key.</p>
          ) : (
            masterLogs.map((entry) => (
              <article key={entry.id} className="rounded-lg border border-border p-3 text-sm">
                <p className="font-medium">
                  {entry.action} · {entry.actorEmail}
                </p>
                <p className="text-muted-foreground">
                  {formatDate(entry.createdAt)} · User {entry.targetId ?? "—"} · Alasan:{" "}
                  {entry.reason ?? "—"}
                </p>
              </article>
            ))
          )}
        </section>
      </main>
    </AdminShell>
  );
}

function AdminShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-muted/40">
      <SiteHeader />
      <div className="mx-auto max-w-5xl px-4 pb-10 pt-6 sm:px-6">{children}</div>
    </div>
  );
}

function StatusMessage({
  title,
  message,
  retry,
}: {
  title: string;
  message: string;
  retry?: () => void;
}) {
  return (
    <main className="mx-auto max-w-xl rounded-2xl border border-border bg-card p-6">
      <h1 className="text-xl font-bold">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{message}</p>
      {retry && (
        <Button className="mt-4" variant="outline" onClick={retry}>
          Coba lagi
        </Button>
      )}
    </main>
  );
}

function isLocalhost(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Tanggal tidak valid";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}
