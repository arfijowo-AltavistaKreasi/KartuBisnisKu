import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  createAdminTestOrder,
  loadAdminData,
  loadAdminOverview,
  sendAdminAction,
  type AdminOverview,
} from "@/lib/admin-api";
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
    ],
  }),
  component: DashboardPage,
});

type AdminTab =
  | "database"
  | "orders"
  | "users"
  | "moderation"
  | "vouchers"
  | "reports"
  | "expiring"
  | "broadcasts"
  | "logs";

type RuntimeState = "checking" | "local" | "worker";

type OrderFilter = "all" | "paid" | "pending";

type TierFilter = "all" | "free" | "pro" | "superpro";

const TABS: { id: AdminTab; label: string }[] = [
  { id: "database", label: "Database" },
  { id: "orders", label: "Order" },
  { id: "users", label: "Pengguna" },
  { id: "moderation", label: "Moderasi" },
  { id: "vouchers", label: "Voucher" },
  { id: "reports", label: "Laporan" },
  { id: "expiring", label: "Mau Expired" },
  { id: "broadcasts", label: "Broadcast" },
  { id: "logs", label: "Log" },
];

const FORBIDDEN_TERMS = ["judi", "slot", "gacor", "pinjol", "togel", "porn", "penipuan"];
const MONTHS = Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, "0"));
const YEARS = [2025, 2026, 2027];

const EMPTY_DATABASE: AdminDatabase = {
  users: [],
  orders: [],
  cards: [],
  vouchers: [],
  reports: [],
  tickets: [],
  broadcasts: [],
  blockedEmails: [],
  logs: [],
};

interface UserForm {
  name: string;
  email: string;
  business: string;
  cardLink: string;
  tier: "free" | "pro" | "superpro" | "founder";
  joinedMonth: string;
  joinedYear: number;
  expiresAt: string;
}

export function DashboardPage() {
  const [runtime, setRuntime] = useState<RuntimeState>("checking");
  const [data, setData] = useState<AdminDatabase | null>(null);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>("database");
  const [userSearch, setUserSearch] = useState("");
  const [userMonth, setUserMonth] = useState("all");
  const [userYear, setUserYear] = useState("all");
  const [userTier, setUserTier] = useState<TierFilter>("all");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderFilter, setOrderFilter] = useState<OrderFilter>("all");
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
  const [voucherForm, setVoucherForm] = useState({
    code: "",
    discountAmount: "",
    maxUse: "",
  });
  const [reportForm, setReportForm] = useState({
    reporter: "",
    reportedCard: "",
    reason: "",
  });
  const [ticketForm, setTicketForm] = useState({
    email: "",
    subject: "",
    message: "",
  });
  const [broadcastForm, setBroadcastForm] = useState({ title: "", body: "" });

  const users = data?.users ?? EMPTY_DATABASE.users;
  const orders = data?.orders ?? EMPTY_DATABASE.orders;
  const filteredUsers = useMemo(() => {
    const search = userSearch.trim().toLowerCase();
    return users.filter((user) => {
      const matchesSearch =
        !search ||
        user.name.toLowerCase().includes(search) ||
        user.email.toLowerCase().includes(search) ||
        user.business.toLowerCase().includes(search);
      const matchesMonth = userMonth === "all" || user.joinedMonth === userMonth;
      const matchesYear = userYear === "all" || String(user.joinedYear) === userYear;
      const matchesTier = userTier === "all" || user.tier === userTier;
      return matchesSearch && matchesMonth && matchesYear && matchesTier;
    });
  }, [users, userMonth, userSearch, userTier, userYear]);

  const filteredOrders = useMemo(() => {
    const search = orderSearch.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesSearch = !search || order.user_email.toLowerCase().includes(search);
      const matchesFilter = orderFilter === "all" || order.status === orderFilter;
      return matchesSearch && matchesFilter;
    });
  }, [orderFilter, orderSearch, orders]);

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

  const loadDatabase = useCallback(async (): Promise<void> => {
    setLoadError("");
    try {
      const [database, adminOverview] = await Promise.all([loadAdminData(), loadAdminOverview()]);
      setData(database);
      setOverview(adminOverview);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Data admin tidak dapat dimuat.";
      setLoadError(message);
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

  async function runAction(action: AdminAction, successMessage: string): Promise<boolean> {
    setBusy(true);
    try {
      const database = await sendAdminAction(action);
      const adminOverview = await loadAdminOverview();
      setData(database);
      setOverview(adminOverview);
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

  async function addTestOrder(): Promise<void> {
    setBusy(true);
    try {
      await createAdminTestOrder();
      const [database, adminOverview] = await Promise.all([loadAdminData(), loadAdminOverview()]);
      setLoadError("");
      setData(database);
      setOverview(adminOverview);
      toast.success("Order tes berhasil dibuat.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Order tes tidak dapat dibuat.";
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  function submitUser(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    void runAction(
      {
        type: "user.create",
        ...userForm,
        expiresAt: userForm.expiresAt || null,
      },
      "Metadata pengguna disimpan di D1.",
    ).then((saved) => {
      if (saved) {
        setUserForm((current) => ({
          ...current,
          name: "",
          email: "",
          business: "",
          cardLink: "",
        }));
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
        <AccessMessage
          title="Mode Dev - Aktifkan Cloudflare Access di production"
          message="Dashboard admin tidak tersedia di localhost. Gunakan Worker production yang dilindungi Cloudflare Access."
        />
      </AdminShell>
    );
  }

  if (loadError) {
    return (
      <AdminShell>
        <AccessMessage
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
        <p>Memuat database admin...</p>
      </AdminShell>
    );
  }

  const paidOrders = orders.filter((order) => order.status === "paid");
  const revenue = paidOrders.reduce((total, order) => total + order.amount, 0);

  return (
    <AdminShell>
      <main className="grid gap-5 pb-16">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
              Dashboard Admin
            </h1>
            <p className="text-sm text-muted-foreground">
              Data ini tersimpan terpisah di D1 dan tidak mengubah akun atau kartu live.
            </p>
          </div>
          <Button type="button" variant="outline" onClick={() => void loadDatabase()}>
            Muat ulang
          </Button>
        </header>

        <section className="grid gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard label="Total order" value={overview?.stats.totalOrders ?? "—"} />
            <StatCard
              label="Total revenue"
              value={formatRupiah(overview?.stats.totalRevenue ?? 0)}
            />
            <StatCard label="Total customer" value={overview?.stats.totalCustomers ?? "—"} />
            <StatCard label="Order pending" value={overview?.stats.pendingOrders ?? "—"} />
          </div>
        </section>

        <section className="grid gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
          <h2 className="text-lg font-bold text-foreground">Order Terbaru</h2>
          {!overview ? (
            <p className="text-sm text-muted-foreground">Memuat order...</p>
          ) : overview.orders.data.length === 0 ? (
            <div className="grid justify-items-center gap-3 rounded-xl border border-dashed border-border px-4 py-8 text-center">
              <p className="font-medium text-foreground">Belum ada order</p>
              <p className="text-sm text-muted-foreground">
                Order yang tersimpan di D1 akan muncul di sini.
              </p>
              <Button type="button" disabled={busy} onClick={() => void addTestOrder()}>
                Buat Order Tes
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-border text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-medium">Customer</th>
                    <th className="px-3 py-2 font-medium">Paket</th>
                    <th className="px-3 py-2 font-medium">Jumlah</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                    <th className="px-3 py-2 font-medium">Tanggal</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.orders.data.map((order) => (
                    <tr key={order.id} className="border-b border-border last:border-0">
                      <td className="px-3 py-3">
                        <p className="font-medium text-foreground">
                          {order.customer_name || order.user_email}
                        </p>
                        {order.customer_name && (
                          <p className="text-xs text-muted-foreground">{order.user_email}</p>
                        )}
                      </td>
                      <td className="px-3 py-3">{order.package}</td>
                      <td className="px-3 py-3">{formatRupiah(order.amount)}</td>
                      <td className="px-3 py-3 capitalize">{order.status}</td>
                      <td className="px-3 py-3">{formatDate(order.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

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
          <Panel title="Database D1">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard label="Users" value={data.users.length} />
              <StatCard label="Orders" value={data.orders.length} />
              <StatCard label="Cards" value={data.cards.length} />
              <StatCard label="Logs" value={data.logs.length} />
              <StatCard label="Blocked email" value={data.blockedEmails.length} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={exportDatabase}>
                Export Database JSON
              </Button>
              <Button type="button" variant="destructive" disabled={busy} onClick={resetDatabase}>
                Reset Database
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
              items={data.blockedEmails.map((entry) => `${entry.email} — ${entry.reason}`)}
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
              {data.tickets.length === 0 ? (
                <EmptyMessage text="Belum ada tiket." />
              ) : (
                data.tickets.map((ticket) => (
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
          <Panel title="Order">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard label="Total order" value={orders.length} />
              <StatCard label="Omset paid (catatan)" value={formatRupiah(revenue)} />
              <StatCard label="Paid" value={paidOrders.length} />
              <StatCard
                label="Pending"
                value={orders.filter((order) => order.status === "pending").length}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Omset hanya dihitung dari catatan order admin D1, bukan transaksi terverifikasi.
            </p>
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
            <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
              <Field
                label="Cari email"
                type="search"
                value={orderSearch}
                onChange={setOrderSearch}
              />
              <label className="grid gap-1 text-sm">
                Filter
                <select
                  className={inputClass}
                  value={orderFilter}
                  onChange={(event) => setOrderFilter(event.target.value as OrderFilter)}
                >
                  <option value="all">Semua</option>
                  <option value="paid">Paid</option>
                  <option value="pending">Pending</option>
                </select>
              </label>
            </div>
            <div className="grid gap-2">
              {filteredOrders.length === 0 ? (
                <EmptyMessage text="Belum ada order yang cocok." />
              ) : (
                filteredOrders.map((order) => (
                  <OrderCard key={order.id} order={order} busy={busy} runAction={runAction} />
                ))
              )}
            </div>
          </Panel>
        )}

        {activeTab === "users" && (
          <Panel title="Pengguna — metadata admin D1">
            <form
              className="grid gap-3 rounded-xl border border-border p-4 sm:grid-cols-3"
              onSubmit={submitUser}
            >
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
                Tier metadata
                <select
                  className={inputClass}
                  value={userForm.tier}
                  onChange={(event) =>
                    setUserForm({ ...userForm, tier: event.target.value as UserForm["tier"] })
                  }
                >
                  <option value="free">Free</option>
                  <option value="pro">Pro</option>
                  <option value="superpro">Super Pro</option>
                  <option value="founder">Founder</option>
                </select>
              </label>
              <Field
                label="Bulan bergabung"
                type="month"
                value={`${userForm.joinedYear}-${userForm.joinedMonth}`}
                onChange={(value) => {
                  const [year, month] = value.split("-");
                  setUserForm({
                    ...userForm,
                    joinedYear: Number(year),
                    joinedMonth: month ?? userForm.joinedMonth,
                  });
                }}
              />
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
            <div className="grid gap-3 sm:grid-cols-4">
              <Field
                label="Cari nama/email/bisnis"
                type="search"
                value={userSearch}
                onChange={setUserSearch}
              />
              <label className="grid gap-1 text-sm">
                Bulan
                <select
                  className={inputClass}
                  value={userMonth}
                  onChange={(event) => setUserMonth(event.target.value)}
                >
                  <option value="all">Semua</option>
                  {MONTHS.map((month) => (
                    <option key={month} value={month}>
                      {month}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm">
                Tahun
                <select
                  className={inputClass}
                  value={userYear}
                  onChange={(event) => setUserYear(event.target.value)}
                >
                  <option value="all">Semua</option>
                  {YEARS.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </label>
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
                </select>
              </label>
            </div>
            <UserList users={filteredUsers} busy={busy} runAction={runAction} />
          </Panel>
        )}

        {activeTab === "moderation" && (
          <Panel title="Moderasi">
            <p className="text-sm text-muted-foreground">
              Pemeriksaan dilakukan pada metadata bisnis D1; tindakan tidak mengubah kartu live.
            </p>
            <UserList users={flaggedUsers} busy={busy} runAction={runAction} moderation />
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
            <VoucherList vouchers={data.vouchers} busy={busy} runAction={runAction} />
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
              {data.reports.length === 0 ? (
                <EmptyMessage text="Belum ada laporan di D1." />
              ) : (
                data.reports.map((report) => (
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
          <Panel title="Mau Expired — metadata D1">
            <p className="text-sm text-muted-foreground">
              Menampilkan catatan yang sudah kedaluwarsa atau berakhir dalam 30 hari.
            </p>
            <UserList users={expiringUsers} busy={busy} runAction={runAction} compact />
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
              {data.broadcasts.length === 0 ? (
                <EmptyMessage text="Belum ada broadcast." />
              ) : (
                data.broadcasts.map((broadcast) => (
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

        {activeTab === "logs" && (
          <Panel title="Log Admin">
            <DataList
              title="Aktivitas terbaru"
              items={data.logs.map(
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
        <p className="font-semibold">{order.user_email}</p>
        <p className="text-sm text-muted-foreground">
          {order.package} · {formatRupiah(order.amount)} · {order.status} ·{" "}
          {formatDate(order.created_at)}
        </p>
        <p className="text-xs text-muted-foreground">Email: {order.email_status}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {order.status === "pending" && (
          <Button
            size="sm"
            disabled={busy}
            onClick={() =>
              void runAction(
                { type: "order.action", id: order.id, action: "paid" },
                "Order ditandai paid.",
              )
            }
          >
            Setujui Paid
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
          variant="outline"
          disabled={busy}
          onClick={() =>
            void runAction(
              { type: "order.action", id: order.id, action: "email-sent" },
              "Status email diperbarui.",
            )
          }
        >
          Tandai Email Terkirim
        </Button>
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

function UserList({
  users,
  busy,
  runAction,
  moderation = false,
  compact = false,
}: {
  users: AdminUser[];
  busy: boolean;
  runAction: (action: AdminAction, message: string) => Promise<boolean>;
  moderation?: boolean;
  compact?: boolean;
}) {
  if (users.length === 0) {
    return (
      <EmptyMessage
        text={
          moderation
            ? "Tidak ada metadata bisnis yang cocok dengan kata terlarang."
            : "Belum ada pengguna yang cocok."
        }
      />
    );
  }

  return (
    <div className="grid gap-2">
      {users.map((user) => (
        <article
          key={user.id}
          className={`grid gap-3 rounded-lg border p-3 ${moderation ? "border-destructive bg-destructive/5" : "border-border"}`}
        >
          <div>
            <p className="font-semibold">
              {user.name} · {user.tier.toUpperCase()}
            </p>
            <p className="text-sm text-muted-foreground">
              {user.email} · {user.business}
            </p>
            {user.cardLink && <p className="break-all text-sm text-primary">{user.cardLink}</p>}
            <p className="mt-1 text-xs text-muted-foreground">
              Bergabung {user.joinedMonth}/{user.joinedYear} · Expired:{" "}
              {user.expiresAt ? formatDate(user.expiresAt) : "—"} · Status metadata:{" "}
              {user.cardStatus} · Peringatan: {user.warnings}
            </p>
            {moderation && (
              <p className="mt-1 text-sm font-semibold text-destructive">
                Kata terdeteksi:{" "}
                {FORBIDDEN_TERMS.filter((term) => user.business.toLowerCase().includes(term)).join(
                  ", ",
                )}
              </p>
            )}
          </div>
          {!compact && (
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() =>
                  void runAction(
                    { type: "user.action", id: user.id, action: "extend" },
                    "Masa berlaku metadata diperpanjang satu tahun.",
                  )
                }
              >
                Perpanjang 1 Tahun
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() =>
                  void runAction(
                    { type: "user.action", id: user.id, action: "warning" },
                    "Peringatan metadata ditambahkan.",
                  )
                }
              >
                Peringatan +1
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() =>
                  void runAction(
                    { type: "user.action", id: user.id, action: "freeze" },
                    "Status metadata dibekukan.",
                  )
                }
              >
                Freeze
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() =>
                  void runAction(
                    { type: "user.action", id: user.id, action: "unfreeze" },
                    "Status metadata dibuka.",
                  )
                }
              >
                Buka Freeze
              </Button>
              <Button
                size="sm"
                variant="destructive"
                disabled={busy}
                onClick={() =>
                  void runAction(
                    { type: "user.action", id: user.id, action: "block" },
                    "Status metadata diblokir.",
                  )
                }
              >
                Blokir
              </Button>
            </div>
          )}
        </article>
      ))}
    </div>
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

function AccessMessage({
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
      <h1 className="text-xl font-bold text-foreground">{title}</h1>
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
