import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { loadAdminData, sendAdminAction } from "@/lib/admin-api";
import {
  type AdminAction,
  type AdminDatabase,
  type AdminOrder,
  type AdminUser,
  type AdminVoucher,
} from "@/lib/admin-d1";
import { SiteHeader } from "@/components/SiteHeader";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard Admin - KartuBisnisKu" },
      {
        name: "description",
        content: "Kelola data administrasi KartuBisnisKu di Cloudflare D1.",
      },
      { name: "robots", content: "noindex" },
      { name: "theme-color", content: "#6B0F2A" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "Admin KBK" },
    ],
    links: [{ rel: "manifest", href: "/dashboard-manifest.json" }],
  }),
  component: DashboardPage,
});

type AdminTab =
  | "database"
  | "orders"
  | "users"
  | "moderation"
  | "analytics"
  | "vouchers"
  | "reports"
  | "expiring"
  | "broadcasts"
  | "logs"
  | "profile";

type TierFilter = "all" | "free" | "pro" | "superpro" | "founder";
type TierChoice = "free" | "pro" | "superpro" | "founder";

const TABS: { id: AdminTab; label: string }[] = [
  { id: "database", label: "Database" },
  { id: "orders", label: "Order & Upgrade" },
  { id: "users", label: "Pengguna" },
  { id: "moderation", label: "Moderasi Kartu" },
  { id: "analytics", label: "Analitik" },
  { id: "vouchers", label: "Voucher" },
  { id: "reports", label: "Laporan" },
  { id: "expiring", label: "Mau Expired" },
  { id: "broadcasts", label: "Broadcast" },
  { id: "logs", label: "Log" },
  { id: "profile", label: "Profil Admin" },
];

const FORBIDDEN_TERMS = ["judi", "slot", "gacor", "pinjol", "togel", "porn", "penipuan"];

const EMPTY_DATABASE: AdminDatabase = {
  users: [],
  orders: [],
  cards: [],
  analytics: [],
  upgrades: [],
  publicCards: [],
  vouchers: [],
  reports: [],
  tickets: [],
  broadcasts: [],
  blockedEmails: [],
  logs: [],
  founderSlotsUsed: 0,
  founderSlotsTotal: 58,
};

interface UserForm {
  name: string;
  email: string;
  business: string;
  cardLink: string;
  tier: TierChoice;
  joinedMonth: string;
  joinedYear: number;
  expiresAt: string;
}

function DashboardPage() {
  const [data, setData] = useState<AdminDatabase | null>(null);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>("database");
  const [userSearch, setUserSearch] = useState("");
  const [userTier, setUserTier] = useState<TierFilter>("all");
  const [cardSearch, setCardSearch] = useState("");
  const [userPage, setUserPage] = useState(1);
  const [cardPage, setCardPage] = useState(1);
  const [tierDraft, setTierDraft] = useState<Record<string, TierChoice>>({});
  const [userForm, setUserForm] = useState<UserForm>({
    name: "",
    email: "",
    business: "",
    cardLink: "",
    tier: "free",
    joinedMonth: String(new Date().getMonth() + 1).padStart(2, "0"),
    joinedYear: new Date().getFullYear(),
    expiresAt: "",
  });
  const [orderForm, setOrderForm] = useState({
    email: "",
    packageName: "pro",
    amount: "0",
    status: "pending" as AdminOrder["status"],
  });
  const [blockEmailForm, setBlockEmailForm] = useState({ email: "", reason: "" });
  const [voucherForm, setVoucherForm] = useState({ code: "", discountAmount: "", maxUse: "" });
  const [reportForm, setReportForm] = useState({ reporter: "", reportedCard: "", reason: "" });
  const [ticketForm, setTicketForm] = useState({ email: "", subject: "", message: "" });
  const [broadcastForm, setBroadcastForm] = useState({ title: "", body: "" });
  const [adminProfile, setAdminProfile] = useState<{ email: string; name: string } | null>(null);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [installPrompt, setInstallPrompt] = useState<
    (Event & { prompt: () => Promise<void> }) | null
  >(null);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("/sw-dashboard.js").catch(() => undefined);
      });
    }
    const handler = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as Event & { prompt: () => Promise<void> });
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const database = data ?? EMPTY_DATABASE;
  const users = database.users;

  const filteredUsers = useMemo(() => {
    const search = userSearch.trim().toLowerCase();
    return users.filter((user) => {
      const matchesSearch =
        !search ||
        user.name.toLowerCase().includes(search) ||
        user.email.toLowerCase().includes(search) ||
        user.business.toLowerCase().includes(search) ||
        user.slug.toLowerCase().includes(search);
      const matchesTier = userTier === "all" || user.tier === userTier;
      return matchesSearch && matchesTier;
    });
  }, [users, userSearch, userTier]);

  const filteredCards = useMemo(() => {
    const search = cardSearch.trim().toLowerCase();
    if (!search) return database.publicCards;
    return database.publicCards.filter(
      (card) =>
        card.slug.toLowerCase().includes(search) ||
        (card.email ?? "").toLowerCase().includes(search),
    );
  }, [cardSearch, database.publicCards]);

  useEffect(() => {
    setUserPage(1);
  }, [userSearch, userTier]);
  useEffect(() => {
    setCardPage(1);
  }, [cardSearch]);

  const ADMIN_PAGE_SIZE = 25;
  const pagedUsers = useMemo(() => {
    const start = (userPage - 1) * ADMIN_PAGE_SIZE;
    return filteredUsers.slice(start, start + ADMIN_PAGE_SIZE);
  }, [filteredUsers, userPage]);
  const pagedCards = useMemo(() => {
    const start = (cardPage - 1) * ADMIN_PAGE_SIZE;
    return filteredCards.slice(start, start + ADMIN_PAGE_SIZE);
  }, [filteredCards, cardPage]);
  const userTotalPages = Math.max(1, Math.ceil(filteredUsers.length / ADMIN_PAGE_SIZE));
  const cardTotalPages = Math.max(1, Math.ceil(filteredCards.length / ADMIN_PAGE_SIZE));

  const flaggedUsers = useMemo(
    () =>
      users.filter((user) =>
        FORBIDDEN_TERMS.some((term) => user.business.toLowerCase().includes(term)),
      ),
    [users],
  );

  const expiringUsers = useMemo(() => {
    const cutoff = Date.now() + 30 * 24 * 60 * 60 * 1000;
    return users.filter((user) => {
      if (!user.expiresAt) return false;
      const expiresAt = new Date(user.expiresAt).getTime();
      return Number.isFinite(expiresAt) && expiresAt <= cutoff;
    });
  }, [users]);

  const pendingUpgrades = database.upgrades.filter((entry) => entry.status === "pending");
  const otherUpgrades = database.upgrades.filter((entry) => entry.status !== "pending");
  const founderRemaining = Math.max(0, database.founderSlotsTotal - database.founderSlotsUsed);
  const totalViews = database.analytics.reduce((total, row) => total + row.views, 0);
  const totalClicks = database.analytics.reduce((total, row) => total + row.clicks, 0);
  const paidOrders = database.orders.filter((order) => order.status === "paid");
  const revenue = paidOrders.reduce((total, order) => total + order.nominal, 0);

  const loadDatabase = useCallback(async (): Promise<void> => {
    setLoadError("");
    try {
      setData(await loadAdminData());
    } catch (error) {
      const message = error instanceof Error ? error.message : "Data admin tidak dapat dimuat.";
      setLoadError(message);
    }
  }, []);

  useEffect(() => {
    void loadDatabase();
    void fetch("/dashboard/api/me", { credentials: "include", cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return null;
        return (await response.json()) as { email: string; name: string };
      })
      .then((profile) => {
        if (profile) setAdminProfile(profile);
      })
      .catch(() => undefined);
  }, [loadDatabase]);

  async function runAction(action: AdminAction, successMessage: string): Promise<boolean> {
    setBusy(true);
    try {
      setData(await sendAdminAction(action));
      toast.success(successMessage);
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Perubahan belum berhasil disimpan.";
      toast.error(message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  function submitUser(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    void runAction(
      { type: "user.create", ...userForm, expiresAt: userForm.expiresAt || null },
      "Metadata pengguna disimpan di D1.",
    ).then((saved) => {
      if (saved) {
        setUserForm((current) => ({ ...current, name: "", email: "", business: "", cardLink: "" }));
      }
    });
  }

  function submitOrder(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    void runAction(
      {
        type: "order.create",
        userEmail: orderForm.email,
        packageName: orderForm.packageName,
        amount: Number(orderForm.amount),
        status: orderForm.status,
      },
      "Order ditambahkan di D1.",
    ).then((saved) => {
      if (saved) setOrderForm((current) => ({ ...current, email: "", amount: "0" }));
    });
  }

  function submitBlockEmail(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    void runAction(
      { type: "email.block", email: blockEmailForm.email, reason: blockEmailForm.reason },
      "Email ditambahkan ke daftar blokir.",
    ).then((saved) => {
      if (saved) setBlockEmailForm({ email: "", reason: "" });
    });
  }

  function submitVoucher(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    void runAction(
      {
        type: "voucher.create",
        code: voucherForm.code,
        discountAmount: Number(voucherForm.discountAmount),
        maxUse: Number(voucherForm.maxUse),
      },
      "Voucher dibuat.",
    ).then((saved) => {
      if (saved) setVoucherForm({ code: "", discountAmount: "", maxUse: "" });
    });
  }

  function submitReport(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    void runAction({ type: "report.create", ...reportForm }, "Laporan dicatat di D1.").then(
      (saved) => {
        if (saved) setReportForm({ reporter: "", reportedCard: "", reason: "" });
      },
    );
  }

  function submitTicket(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    void runAction(
      {
        type: "ticket.create",
        userEmail: ticketForm.email,
        subject: ticketForm.subject,
        message: ticketForm.message,
      },
      "Tiket dicatat di D1.",
    ).then((saved) => {
      if (saved) setTicketForm({ email: "", subject: "", message: "" });
    });
  }

  function submitBroadcast(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    void runAction(
      { type: "broadcast.create", ...broadcastForm },
      "Broadcast disimpan di D1.",
    ).then((saved) => {
      if (saved) setBroadcastForm({ title: "", body: "" });
    });
  }

  async function submitPassword(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error("Konfirmasi password baru tidak cocok.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/dashboard/api/password", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });
      const payload = (await response.json()) as { error?: string; detail?: string };
      if (!response.ok) {
        const detail = payload.detail ? ` (${payload.detail})` : "";
        throw new Error((payload.error || "Password gagal diperbarui.") + detail);
      }
      toast.success("Password admin diperbarui.");
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Password gagal diperbarui.");
    } finally {
      setBusy(false);
    }
  }

  function exportDatabase(): void {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `kartubisnisku-admin-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function resetDatabase(): void {
    if (!window.confirm("Hapus semua data admin di D1? Tindakan ini tidak dapat dibatalkan.")) {
      return;
    }
    void runAction({ type: "database.reset", confirmation: "RESET" }, "Data admin D1 direset.");
  }

  if (!data && !loadError) {
    return (
      <AdminShell>
        <p className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
          Memuat database admin...
        </p>
      </AdminShell>
    );
  }

  if (loadError) {
    return (
      <AdminShell>
        <section className="mx-auto grid max-w-xl gap-3 rounded-2xl border border-border bg-card p-6">
          <h1 className="text-xl font-bold text-foreground">Login Admin Diperlukan</h1>
          <p className="text-sm text-muted-foreground">{loadError}</p>
          <p className="text-sm text-muted-foreground">
            Masuk dengan email dan password admin. Dashboard menerima dua sumber akun: secret
            ADMIN_USERS, atau akun users yang memiliki is_admin = 1.
          </p>
          <div className="flex flex-wrap gap-2">
            <a
              className="inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground"
              href="/admin/login"
            >
              Buka Login Admin
            </a>
            <Button type="button" variant="outline" onClick={() => void loadDatabase()}>
              Coba lagi
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Jika login berhasil tetapi halaman ini tetap menolak, pastikan secret JWT_SECRET sudah
            diset dan binding DB = kartubisnisku-db aktif di Worker.
          </p>
        </section>
      </AdminShell>
    );
  }

  return (
    <AdminShell>
      <main className="grid gap-5 pb-16">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              Dashboard Admin
            </h1>
            <p className="text-sm text-muted-foreground">
              Data pengguna, kartu, order dan statistik dibaca langsung dari Cloudflare D1 (binding
              DB).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {installPrompt ? (
              <Button
                type="button"
                variant="outline"
                onClick={async () => {
                  await installPrompt.prompt();
                  setInstallPrompt(null);
                }}
              >
                Install App
              </Button>
            ) : null}
            <Button type="button" variant="outline" onClick={() => void loadDatabase()}>
              Muat ulang
            </Button>
            <a
              className="inline-flex h-10 items-center justify-center rounded-lg border border-input bg-background px-4 text-sm font-semibold text-foreground hover:bg-muted"
              href="/admin/logout"
            >
              Logout Admin
            </a>
          </div>
        </header>

        <nav className="flex gap-2 overflow-x-auto pb-2" aria-label="Tab dashboard admin">
          {TABS.map((tab) => (
            <Button
              key={tab.id}
              type="button"
              size="sm"
              variant={activeTab === tab.id ? "default" : "outline"}
              aria-current={activeTab === tab.id ? "page" : undefined}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </Button>
          ))}
        </nav>

        {activeTab === "database" && (
          <Panel title="Ringkasan Database D1">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard label="Akun pengguna" value={users.length} />
              <StatCard label="Kartu publik" value={database.publicCards.length} />
              <StatCard label="Order" value={database.orders.length} />
              <StatCard label="Upgrade pending" value={pendingUpgrades.length} />
              <StatCard label="Slot PROMO58 tersisa" value={founderRemaining} />
              <StatCard label="Log" value={database.logs.length} />
              <StatCard label="Email diblokir" value={database.blockedEmails.length} />
              <StatCard label="Voucher" value={database.vouchers.length} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={exportDatabase}>
                Export Database JSON
              </Button>
              <Button type="button" variant="destructive" disabled={busy} onClick={resetDatabase}>
                Reset Data Admin
              </Button>
            </div>
            <form
              className="grid gap-3 rounded-xl border border-border p-4 sm:grid-cols-3"
              onSubmit={submitBlockEmail}
            >
              <Field
                label="Email spam"
                type="email"
                required
                value={blockEmailForm.email}
                onChange={(value) => setBlockEmailForm({ ...blockEmailForm, email: value })}
              />
              <Field
                label="Alasan blokir"
                required
                value={blockEmailForm.reason}
                onChange={(value) => setBlockEmailForm({ ...blockEmailForm, reason: value })}
              />
              <Button className="self-end" disabled={busy}>
                Blokir email
              </Button>
            </form>
            <DataList
              title="Daftar email diblokir"
              items={database.blockedEmails.map((entry) => `${entry.email} — ${entry.reason}`)}
            />
            <form
              className="grid gap-3 rounded-xl border border-border p-4"
              onSubmit={submitTicket}
            >
              <h3 className="font-semibold">Catat tiket dukungan</h3>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field
                  label="Email pengguna"
                  type="email"
                  required
                  value={ticketForm.email}
                  onChange={(value) => setTicketForm({ ...ticketForm, email: value })}
                />
                <Field
                  label="Subjek"
                  required
                  value={ticketForm.subject}
                  onChange={(value) => setTicketForm({ ...ticketForm, subject: value })}
                />
                <Field
                  label="Isi tiket"
                  required
                  value={ticketForm.message}
                  onChange={(value) => setTicketForm({ ...ticketForm, message: value })}
                />
              </div>
              <Button className="w-fit" disabled={busy}>
                Simpan tiket
              </Button>
            </form>
            <div className="grid gap-2">
              <h3 className="font-semibold">Tiket</h3>
              {database.tickets.length === 0 ? (
                <EmptyMessage text="Belum ada tiket." />
              ) : (
                database.tickets.map((ticket) => (
                  <article key={ticket.id} className="rounded-lg border border-border p-3">
                    <p className="font-medium">{ticket.subject}</p>
                    <p className="text-sm text-muted-foreground">
                      {ticket.userEmail} · {ticket.status}
                    </p>
                    <p className="mt-1 text-sm">{ticket.message}</p>
                    <div className="mt-2 flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() =>
                          void runAction(
                            { type: "ticket.action", id: ticket.id, status: "in_progress" },
                            "Status tiket diperbarui.",
                          )
                        }
                      >
                        Proses
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() =>
                          void runAction(
                            { type: "ticket.action", id: ticket.id, status: "closed" },
                            "Tiket ditutup.",
                          )
                        }
                      >
                        Tutup
                      </Button>
                    </div>
                  </article>
                ))
              )}
            </div>
          </Panel>
        )}

        {activeTab === "orders" && (
          <Panel title="Order & Upgrade">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard label="Pengajuan pending" value={pendingUpgrades.length} />
              <StatCard label="Catatan order" value={database.orders.length} />
              <StatCard label="Paid" value={paidOrders.length} />
              <StatCard label="Omset paid (catatan)" value={formatRupiah(revenue)} />
            </div>

            <section className="grid gap-2">
              <h3 className="font-semibold">Pengajuan upgrade dari pengguna</h3>
              <p className="text-xs text-muted-foreground">
                Setujui untuk mengaktifkan tier, menambah masa aktif 1 tahun, memberi slot Founder
                (bila masih tersedia) dan memperbarui tier kartu publik.
              </p>
              {pendingUpgrades.length === 0 ? (
                <EmptyMessage text="Tidak ada pengajuan upgrade yang menunggu." />
              ) : (
                pendingUpgrades.map((upgrade) => (
                  <article
                    key={upgrade.id}
                    className="grid gap-3 rounded-lg border border-primary/40 bg-primary/5 p-3 sm:grid-cols-[1fr_auto]"
                  >
                    <div>
                      <p className="font-semibold">{upgrade.email}</p>
                      <p className="text-sm text-muted-foreground">
                        Paket {upgrade.tier.toUpperCase()} · {formatRupiah(upgrade.amount)} ·{" "}
                        {upgrade.founder ? "minta slot Founder · " : ""}
                        {formatDate(upgrade.createdAt)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        disabled={busy}
                        onClick={() =>
                          void runAction(
                            { type: "upgrade.approve", id: upgrade.id },
                            "Upgrade disetujui dan paket diaktifkan.",
                          )
                        }
                      >
                        Setujui / Aktifkan
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() =>
                          void runAction(
                            { type: "upgrade.reject", id: upgrade.id },
                            "Pengajuan ditolak.",
                          )
                        }
                      >
                        Tolak
                      </Button>
                    </div>
                  </article>
                ))
              )}
              {otherUpgrades.length > 0 && (
                <details className="rounded-lg border border-border p-3">
                  <summary className="cursor-pointer text-sm font-semibold">
                    Riwayat pengajuan ({otherUpgrades.length})
                  </summary>
                  <ul className="mt-2 grid gap-1 text-sm text-muted-foreground">
                    {otherUpgrades.map((upgrade) => (
                      <li key={upgrade.id}>
                        {upgrade.email} · {upgrade.tier.toUpperCase()} · {upgrade.status} ·{" "}
                        {formatDate(upgrade.createdAt)}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </section>

            <section className="grid gap-2">
              <h3 className="font-semibold">Catatan order admin (admin_orders)</h3>
              <form
                className="grid gap-3 rounded-xl border border-border p-4 sm:grid-cols-4"
                onSubmit={submitOrder}
              >
                <Field
                  label="Email pengguna"
                  type="email"
                  required
                  value={orderForm.email}
                  onChange={(value) => setOrderForm({ ...orderForm, email: value })}
                />
                <Field
                  label="Paket"
                  required
                  value={orderForm.packageName}
                  onChange={(value) => setOrderForm({ ...orderForm, packageName: value })}
                />
                <Field
                  label="Jumlah (Rp)"
                  type="number"
                  min="0"
                  required
                  value={orderForm.amount}
                  onChange={(value) => setOrderForm({ ...orderForm, amount: value })}
                />
                <label className="grid gap-1 text-sm">
                  Status
                  <select
                    className={inputClass}
                    value={orderForm.status}
                    onChange={(event) =>
                      setOrderForm({
                        ...orderForm,
                        status: event.target.value as AdminOrder["status"],
                      })
                    }
                  >
                    <option value="pending">Pending</option>
                    <option value="paid">Paid</option>
                    <option value="refunded">Refunded</option>
                    <option value="free">Free</option>
                  </select>
                </label>
                <Button className="w-fit" disabled={busy}>
                  Tambah order manual
                </Button>
              </form>
              {database.orders.length === 0 ? (
                <EmptyMessage text="Belum ada catatan order." />
              ) : (
                database.orders.map((order) => (
                  <OrderCard key={order.id} order={order} busy={busy} runAction={runAction} />
                ))
              )}
            </section>
          </Panel>
        )}

        {activeTab === "users" && (
          <Panel title="Pengguna terdaftar (users)">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                label="Cari nama/email/kartu"
                type="search"
                value={userSearch}
                onChange={setUserSearch}
              />
              <label className="grid gap-1 text-sm">
                Tier
                <select
                  className={inputClass}
                  value={userTier}
                  onChange={(event) => setUserTier(event.target.value as TierFilter)}
                >
                  <option value="all">Semua</option>
                  <option value="free">Free</option>
                  <option value="pro">Pro</option>
                  <option value="superpro">Super Pro</option>
                  <option value="founder">Founder</option>
                </select>
              </label>
            </div>
            {filteredUsers.length === 0 ? (
              <EmptyMessage text="Belum ada akun pengguna yang cocok." />
            ) : (
              <div className="grid gap-2">
                {pagedUsers.map((user) => (
                  <UserRow
                    key={user.id}
                    user={user}
                    busy={busy}
                    runAction={runAction}
                    tierDraft={tierDraft[user.id] ?? (user.tier as TierChoice)}
                    onTierDraft={(value) =>
                      setTierDraft((current) => ({ ...current, [user.id]: value }))
                    }
                  />
                ))}
              </div>
            )}
            {filteredUsers.length > ADMIN_PAGE_SIZE && (
              <div className="flex items-center justify-between gap-2 text-sm">
                <Button
                  variant="outline"
                  disabled={userPage <= 1}
                  onClick={() => setUserPage((page) => Math.max(1, page - 1))}
                >
                  Sebelumnya
                </Button>
                <span className="text-muted-foreground">
                  Halaman {userPage} dari {userTotalPages}
                </span>
                <Button
                  variant="outline"
                  disabled={userPage >= userTotalPages}
                  onClick={() => setUserPage((page) => Math.min(userTotalPages, page + 1))}
                >
                  Berikutnya
                </Button>
              </div>
            )}
            <details className="rounded-lg border border-border p-3">
              <summary className="cursor-pointer text-sm font-semibold">
                Tambah metadata pengguna manual
              </summary>
              <form className="mt-3 grid gap-3 sm:grid-cols-3" onSubmit={submitUser}>
                <Field
                  label="Nama"
                  required
                  value={userForm.name}
                  onChange={(value) => setUserForm({ ...userForm, name: value })}
                />
                <Field
                  label="Email"
                  type="email"
                  required
                  value={userForm.email}
                  onChange={(value) => setUserForm({ ...userForm, email: value })}
                />
                <Field
                  label="Bisnis"
                  required
                  value={userForm.business}
                  onChange={(value) => setUserForm({ ...userForm, business: value })}
                />
                <Field
                  label="Link kartu (catatan)"
                  value={userForm.cardLink}
                  onChange={(value) => setUserForm({ ...userForm, cardLink: value })}
                />
                <label className="grid gap-1 text-sm">
                  Tier
                  <select
                    className={inputClass}
                    value={userForm.tier}
                    onChange={(event) =>
                      setUserForm({ ...userForm, tier: event.target.value as TierChoice })
                    }
                  >
                    <option value="free">Free</option>
                    <option value="pro">Pro</option>
                    <option value="superpro">Super Pro</option>
                    <option value="founder">Founder</option>
                  </select>
                </label>
                <Field
                  label="Masa berlaku"
                  type="date"
                  value={userForm.expiresAt}
                  onChange={(value) => setUserForm({ ...userForm, expiresAt: value })}
                />
                <Button className="self-end" disabled={busy}>
                  Tambah metadata pengguna
                </Button>
              </form>
            </details>
          </Panel>
        )}

        {activeTab === "moderation" && (
          <Panel title="Moderasi Kartu Publik">
            <p className="text-sm text-muted-foreground">
              Semua kartu dari public_cards. Bekukan atau blokir kartu untuk menutup akses publik
              dan menandai akun pemiliknya.
            </p>
            <Field
              label="Cari slug/email"
              type="search"
              value={cardSearch}
              onChange={setCardSearch}
            />
            {filteredCards.length === 0 ? (
              <EmptyMessage text="Belum ada kartu publik yang cocok." />
            ) : (
              <div className="grid gap-2">
                {pagedCards.map((card) => (
                  <article
                    key={card.slug}
                    className={`grid gap-3 rounded-lg border p-3 sm:grid-cols-[1fr_auto] ${
                      card.status === "active"
                        ? "border-border"
                        : "border-destructive bg-destructive/5"
                    }`}
                  >
                    <div>
                      <a
                        className="break-all font-semibold text-primary underline"
                        href={`/k/${card.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        /k/{card.slug}
                      </a>
                      <p className="text-sm text-muted-foreground">
                        {card.email ?? "tanpa akun"} · tier {card.tier.toUpperCase()} · status{" "}
                        {card.status} · diperbarui {formatDate(card.updatedAt)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <a
                        className="inline-flex h-8 items-center justify-center rounded-lg border border-input px-3 text-sm font-medium hover:bg-muted"
                        href={`/k/${card.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Pratinjau
                      </a>
                      {card.status !== "frozen" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() =>
                            void runAction(
                              { type: "card.status", slug: card.slug, status: "frozen" },
                              "Kartu dibekukan.",
                            )
                          }
                        >
                          Bekukan
                        </Button>
                      )}
                      {card.status !== "blocked" && (
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={busy}
                          onClick={() =>
                            void runAction(
                              { type: "card.status", slug: card.slug, status: "blocked" },
                              "Kartu diblokir.",
                            )
                          }
                        >
                          Blokir
                        </Button>
                      )}
                      {card.status !== "active" && (
                        <Button
                          size="sm"
                          disabled={busy}
                          onClick={() =>
                            void runAction(
                              { type: "card.status", slug: card.slug, status: "active" },
                              "Kartu aktif kembali.",
                            )
                          }
                        >
                          Aktifkan Kembali
                        </Button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
            {filteredCards.length > ADMIN_PAGE_SIZE && (
              <div className="flex items-center justify-between gap-2 text-sm">
                <Button
                  variant="outline"
                  disabled={cardPage <= 1}
                  onClick={() => setCardPage((page) => Math.max(1, page - 1))}
                >
                  Sebelumnya
                </Button>
                <span className="text-muted-foreground">
                  Halaman {cardPage} dari {cardTotalPages}
                </span>
                <Button
                  variant="outline"
                  disabled={cardPage >= cardTotalPages}
                  onClick={() => setCardPage((page) => Math.min(cardTotalPages, page + 1))}
                >
                  Berikutnya
                </Button>
              </div>
            )}
            <section className="grid gap-2">
              <h3 className="font-semibold">Metadata bisnis dengan kata terlarang</h3>
              {flaggedUsers.length === 0 ? (
                <EmptyMessage text="Tidak ada metadata bisnis yang cocok dengan kata terlarang." />
              ) : (
                flaggedUsers.map((user) => {
                  const terms = FORBIDDEN_TERMS.filter((term) =>
                    user.business.toLowerCase().includes(term),
                  );
                  return (
                    <article
                      key={user.id}
                      className="grid gap-1 rounded-lg border border-destructive bg-destructive/5 p-3"
                    >
                      <p className="font-semibold">
                        {user.name} · {user.email}
                      </p>
                      <p className="text-sm">{user.business}</p>
                      <p className="text-sm font-semibold text-destructive">
                        Kata terdeteksi: {terms.join(", ")}
                      </p>
                    </article>
                  );
                })
              )}
            </section>
          </Panel>
        )}

        {activeTab === "analytics" && (
          <Panel title="Analitik & Slot Founder">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard
                label="Slot PROMO58 terpakai"
                value={`${database.founderSlotsUsed}/${database.founderSlotsTotal}`}
              />
              <StatCard label="Slot tersisa" value={founderRemaining} />
              <StatCard label="Total kunjungan" value={totalViews} />
              <StatCard label="Total klik tombol" value={totalClicks} />
            </div>
            <p className="text-xs text-muted-foreground">
              Slot Founder dihitung dari users dan admin_users dengan is_founder = 1. Kunjungan dan
              klik dihitung per baris card_analytics.
            </p>
            {database.analytics.length === 0 ? (
              <EmptyMessage text="Belum ada kunjungan yang tercatat." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="py-2 pr-3 font-semibold">Kartu</th>
                      <th className="py-2 pr-3 font-semibold">Dilihat</th>
                      <th className="py-2 pr-3 font-semibold">Klik</th>
                      <th className="py-2 font-semibold">Terakhir</th>
                    </tr>
                  </thead>
                  <tbody>
                    {database.analytics.map((row) => (
                      <tr key={row.slug} className="border-b border-border/60">
                        <td className="py-2 pr-3">
                          <a
                            className="font-medium text-primary underline"
                            href={`/k/${row.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            /k/{row.slug}
                          </a>
                        </td>
                        <td className="py-2 pr-3 tabular-nums">{row.views}</td>
                        <td className="py-2 pr-3 tabular-nums">{row.clicks}</td>
                        <td className="py-2 text-muted-foreground">
                          {row.lastSeen ? formatDate(row.lastSeen) : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        )}

        {activeTab === "vouchers" && (
          <Panel title="Voucher">
            <form
              className="grid gap-3 rounded-xl border border-border p-4 sm:grid-cols-4"
              onSubmit={submitVoucher}
            >
              <Field
                label="Kode voucher"
                required
                value={voucherForm.code}
                onChange={(value) => setVoucherForm({ ...voucherForm, code: value })}
              />
              <Field
                label="Diskon (Rp)"
                type="number"
                min="1"
                required
                value={voucherForm.discountAmount}
                onChange={(value) => setVoucherForm({ ...voucherForm, discountAmount: value })}
              />
              <Field
                label="Maks. penggunaan"
                type="number"
                min="1"
                required
                value={voucherForm.maxUse}
                onChange={(value) => setVoucherForm({ ...voucherForm, maxUse: value })}
              />
              <Button className="self-end" disabled={busy}>
                Buat voucher
              </Button>
            </form>
            <VoucherList vouchers={database.vouchers} busy={busy} runAction={runAction} />
          </Panel>
        )}

        {activeTab === "reports" && (
          <Panel title="Laporan">
            <form
              className="grid gap-3 rounded-xl border border-border p-4 sm:grid-cols-3"
              onSubmit={submitReport}
            >
              <Field
                label="Pelapor"
                required
                value={reportForm.reporter}
                onChange={(value) => setReportForm({ ...reportForm, reporter: value })}
              />
              <Field
                label="Kartu dilaporkan"
                required
                value={reportForm.reportedCard}
                onChange={(value) => setReportForm({ ...reportForm, reportedCard: value })}
              />
              <Field
                label="Alasan"
                required
                value={reportForm.reason}
                onChange={(value) => setReportForm({ ...reportForm, reason: value })}
              />
              <Button className="w-fit" disabled={busy}>
                Catat laporan
              </Button>
            </form>
            <div className="grid gap-2">
              {database.reports.length === 0 ? (
                <EmptyMessage text="Belum ada laporan di D1." />
              ) : (
                database.reports.map((report) => (
                  <article
                    key={report.id}
                    className="grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-[1fr_auto]"
                  >
                    <div>
                      <p className="font-semibold">{report.reportedCard}</p>
                      <p className="text-sm text-muted-foreground">
                        Pelapor: {report.reporter} · {report.status}
                      </p>
                      <p className="text-sm">{report.reason}</p>
                    </div>
                    {report.status === "pending" && (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          disabled={busy}
                          onClick={() =>
                            void runAction(
                              { type: "report.action", id: report.id, action: "acted" },
                              "Laporan ditindak.",
                            )
                          }
                        >
                          Tindak
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() =>
                            void runAction(
                              { type: "report.action", id: report.id, action: "rejected" },
                              "Laporan ditolak.",
                            )
                          }
                        >
                          Tolak
                        </Button>
                      </div>
                    )}
                  </article>
                ))
              )}
            </div>
          </Panel>
        )}

        {activeTab === "expiring" && (
          <Panel title="Mau Expired (30 hari ke depan)">
            <p className="text-sm text-muted-foreground">
              Menampilkan akun yang sudah kedaluwarsa atau berakhir dalam 30 hari.
            </p>
            {expiringUsers.length === 0 ? (
              <EmptyMessage text="Tidak ada akun yang akan kedaluwarsa." />
            ) : (
              <div className="grid gap-2">
                {expiringUsers.map((user) => (
                  <article
                    key={user.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3"
                  >
                    <div>
                      <p className="font-semibold">
                        {user.name || user.email} · {user.tier.toUpperCase()}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {user.email} · Expired {user.expiresAt ? formatDate(user.expiresAt) : "-"}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        void runAction(
                          { type: "user.action", id: user.id, action: "extend" },
                          "Masa berlaku diperpanjang 365 hari.",
                        )
                      }
                    >
                      Perpanjang +365 Hari
                    </Button>
                  </article>
                ))}
              </div>
            )}
          </Panel>
        )}

        {activeTab === "broadcasts" && (
          <Panel title="Broadcast">
            <form
              className="grid gap-3 rounded-xl border border-border p-4"
              onSubmit={submitBroadcast}
            >
              <Field
                label="Judul"
                required
                value={broadcastForm.title}
                onChange={(value) => setBroadcastForm({ ...broadcastForm, title: value })}
              />
              <label className="grid gap-1 text-sm">
                Isi pengumuman
                <textarea
                  className={inputClass}
                  required
                  rows={4}
                  value={broadcastForm.body}
                  onChange={(event) =>
                    setBroadcastForm({ ...broadcastForm, body: event.target.value })
                  }
                />
              </label>
              <Button className="w-fit" disabled={busy}>
                Buat broadcast
              </Button>
            </form>
            <div className="grid gap-2">
              {database.broadcasts.length === 0 ? (
                <EmptyMessage text="Belum ada broadcast." />
              ) : (
                database.broadcasts.map((broadcast) => (
                  <article key={broadcast.id} className="rounded-lg border border-border p-3">
                    <h3 className="font-semibold">{broadcast.title}</h3>
                    <p className="mt-1 whitespace-pre-wrap text-sm">{broadcast.body}</p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {broadcast.createdBy} · {formatDate(broadcast.createdAt)}
                    </p>
                  </article>
                ))
              )}
            </div>
          </Panel>
        )}

        {activeTab === "profile" && (
          <Panel title="Profil Admin">
            <div className="grid gap-3 rounded-xl border border-border p-4">
              <p className="text-sm">
                <span className="font-semibold">Nama: </span>
                {adminProfile?.name ?? "-"}
              </p>
              <p className="text-sm">
                <span className="font-semibold">Email: </span>
                {adminProfile?.email ?? "-"}
              </p>
              <p className="text-xs text-muted-foreground">
                Semua admin memiliki wewenang yang sama. Gunakan email dan password akun ini untuk
                masuk ke dashboard.
              </p>
            </div>
            <form
              className="grid gap-3 rounded-xl border border-border p-4"
              onSubmit={submitPassword}
            >
              <h3 className="font-semibold">Ubah Password</h3>
              <Field
                label="Password lama"
                type="password"
                required
                value={passwordForm.currentPassword}
                onChange={(value) =>
                  setPasswordForm((current) => ({ ...current, currentPassword: value }))
                }
              />
              <Field
                label="Password baru"
                type="password"
                required
                value={passwordForm.newPassword}
                onChange={(value) =>
                  setPasswordForm((current) => ({ ...current, newPassword: value }))
                }
              />
              <Field
                label="Konfirmasi password baru"
                type="password"
                required
                value={passwordForm.confirmPassword}
                onChange={(value) =>
                  setPasswordForm((current) => ({ ...current, confirmPassword: value }))
                }
              />
              <Button className="w-fit" disabled={busy}>
                Simpan Password Baru
              </Button>
            </form>
          </Panel>
        )}

        {activeTab === "logs" && (
          <Panel title="Log Admin">
            <DataList
              title="Aktivitas terbaru"
              items={database.logs.map(
                (entry) =>
                  `${formatDate(entry.createdAt)} · ${entry.actorEmail} · ${entry.action} · ${entry.targetType}${entry.targetId ? ` ${entry.targetId}` : ""}${entry.reason ? ` · ${entry.reason}` : ""}`,
              )}
            />
          </Panel>
        )}
      </main>
    </AdminShell>
  );
}

function UserRow({
  user,
  busy,
  runAction,
  tierDraft,
  onTierDraft,
}: {
  user: AdminUser;
  busy: boolean;
  runAction: (action: AdminAction, message: string) => Promise<boolean>;
  tierDraft: TierChoice;
  onTierDraft: (value: TierChoice) => void;
}) {
  return (
    <article className="grid gap-3 rounded-lg border border-border p-3">
      <div>
        <p className="font-semibold">
          {user.name || user.email} · {user.tier.toUpperCase()}
          {user.isFounder ? " · FOUNDER PROMO58" : ""}
          {user.isAdmin ? " · ADMIN" : ""}
        </p>
        <p className="text-sm text-muted-foreground">
          {user.email} · {user.business || "bisnis belum diisi"}
        </p>
        <p className="text-sm">
          Kartu:{" "}
          {user.slug ? (
            <a
              className="text-primary underline"
              href={`/k/${user.slug}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              /k/{user.slug}
            </a>
          ) : (
            <span className="text-muted-foreground">belum ada</span>
          )}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Bergabung {user.joinedMonth}/{user.joinedYear} · Expired{" "}
          {user.expiresAt ? formatDate(user.expiresAt) : "—"} · Status kartu {user.cardStatus} ·
          Peringatan {user.warnings}
        </p>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="grid gap-1 text-xs font-semibold text-muted-foreground">
          Ubah tier
          <select
            className={`${inputClass} h-9`}
            value={tierDraft}
            onChange={(event) => onTierDraft(event.target.value as TierChoice)}
          >
            <option value="free">Free</option>
            <option value="pro">Pro</option>
            <option value="superpro">Super Pro</option>
            <option value="founder">Founder</option>
          </select>
        </label>
        <Button
          size="sm"
          disabled={busy}
          onClick={() =>
            void runAction(
              { type: "user.set-tier", id: user.id, tier: tierDraft },
              "Tier pengguna diperbarui.",
            )
          }
        >
          Simpan Tier
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() =>
            void runAction(
              { type: "user.action", id: user.id, action: "extend" },
              "Masa berlaku diperpanjang 365 hari.",
            )
          }
        >
          Perpanjang +365 Hari
        </Button>
        {user.isRegistered && (
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() =>
              void runAction(
                { type: "user.set-admin", id: user.id, isAdmin: !user.isAdmin },
                user.isAdmin ? "Akses admin dicabut." : "Pengguna kini admin.",
              )
            }
          >
            {user.isAdmin ? "Cabut Admin" : "Jadikan Admin"}
          </Button>
        )}
        {user.isRegistered && (
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() =>
              void runAction(
                { type: "user.action", id: user.id, action: "warning" },
                "Peringatan ditambahkan.",
              )
            }
          >
            Peringatan +1
          </Button>
        )}
      </div>
    </article>
  );
}

function OrderCard({
  order,
  busy,
  runAction,
}: {
  order: AdminOrder;
  busy: boolean;
  runAction: (action: AdminAction, message: string) => Promise<boolean>;
}) {
  return (
    <article className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-[1fr_auto]">
      <div>
        <p className="font-semibold">{order.email}</p>
        <p className="text-sm text-muted-foreground">
          {order.id_order ? `ID ${order.id_order} · ` : ""}
          {order.paket} · {formatRupiah(order.nominal)} · {order.status} ·{" "}
          {formatDate(order.created_at)}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {order.status === "pending" && (
          <Button
            size="sm"
            disabled={busy}
            onClick={() =>
              void runAction(
                { type: "order.action", id: order.id, action: "paid" },
                "Order disetujui dan paket diaktifkan.",
              )
            }
          >
            Setujui / Aktifkan
          </Button>
        )}
        {order.status !== "refunded" && (
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() =>
              void runAction(
                { type: "order.action", id: order.id, action: "refunded" },
                "Order ditandai refund.",
              )
            }
          >
            Refund
          </Button>
        )}
        <Button
          size="sm"
          variant="destructive"
          disabled={busy}
          onClick={() => {
            if (window.confirm("Hapus catatan order ini?")) {
              void runAction({ type: "order.delete", id: order.id }, "Order dihapus.");
            }
          }}
        >
          Hapus
        </Button>
      </div>
    </article>
  );
}

function VoucherList({
  vouchers,
  busy,
  runAction,
}: {
  vouchers: AdminVoucher[];
  busy: boolean;
  runAction: (action: AdminAction, message: string) => Promise<boolean>;
}) {
  if (vouchers.length === 0) return <EmptyMessage text="Belum ada voucher." />;

  return (
    <div className="grid gap-2">
      {vouchers.map((voucher) => (
        <article
          key={voucher.id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3"
        >
          <div>
            <p className="font-semibold">
              {voucher.code} · diskon {formatRupiah(voucher.discountAmount)}
            </p>
            <p className="text-sm text-muted-foreground">
              Terpakai {voucher.usedCount} / {voucher.maxUse} ·{" "}
              {voucher.isActive ? "Aktif" : "Nonaktif"}
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() =>
              void runAction(
                { type: "voucher.toggle", id: voucher.id },
                "Status voucher diperbarui.",
              )
            }
          >
            {voucher.isActive ? "Nonaktifkan" : "Aktifkan"}
          </Button>
        </article>
      ))}
    </div>
  );
}

function AdminShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-muted/40">
      <SiteHeader showCta={false} />
      <div className="mx-auto max-w-6xl px-4 pb-10 pt-6 sm:px-6">{children}</div>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
      <h2 className="text-lg font-bold text-foreground">{title}</h2>
      {children}
    </section>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-border bg-background p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-bold tabular-nums text-foreground">{value}</p>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  min,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  min?: string;
}) {
  return (
    <label className="grid gap-1 text-sm">
      {label}
      <input
        className={inputClass}
        type={type}
        min={min}
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function DataList({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="grid gap-2">
      <h3 className="font-semibold">{title}</h3>
      {items.length === 0 ? (
        <EmptyMessage text="Belum ada data." />
      ) : (
        <ul className="grid gap-1">
          {items.map((item, index) => (
            <li
              key={`${index}-${item}`}
              className="break-words rounded-lg border border-border px-3 py-2 text-sm"
            >
              {item}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function EmptyMessage({ text }: { text: string }) {
  return (
    <p className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
      {text}
    </p>
  );
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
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

const inputClass =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground";
