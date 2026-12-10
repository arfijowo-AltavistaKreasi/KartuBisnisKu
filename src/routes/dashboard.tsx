import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";

export const Route = createFileRoute("/admin/dashboard")({
  head: () => ({
    meta: [
      { title: "Admin Dashboard - KartuBisnisKu" },
      { name: "description", content: "Dashboard Admin KartuBisnisKu." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

type Order = { id: string; user_email: string; package: string; amount: number; status: string; email_status: string; created_at: string };
type User = { id: string; name: string; email: string; business: string; cardLink: string; tier: string; joinedMonth: string; joinedYear: string; expiresAt: string; warnings: number; cardStatus: string; lastUpdatedBy: string; isFounder: boolean };
type Voucher = { id: string; code: string; discount: number; used: number; maxUse: number; active: boolean };
type Report = { id: string; reporter: string; reportedCard: string; reason: string; status: string; created_at: string };

function AdminPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState("database");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [monthFilter, setMonthFilter] = useState("all");
  const [yearFilter, setYearFilter] = useState("all");
  const [newEmail, setNewEmail] = useState("");
  const [newPackage, setNewPackage] = useState("pro");
  const [newName, setNewName] = useState("");
  const [newBusiness, setNewBusiness] = useState("");
  const [voucherCode, setVoucherCode] = useState("");
  const [voucherDiscount, setVoucherDiscount] = useState("50000");
  const [broadcastTitle, setBroadcastTitle] = useState("");
  const [broadcastMsg, setBroadcastMsg] = useState("");

  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [broadcasts, setBroadcasts] = useState<string[]>([]);
  const [logs, setLogs] = useState<string[]>([]);

  function getInitial() {
    return {
      orders: [
        { id: "1", user_email: "budi.test@gmail.com", package: "pro", amount: 99000, status: "paid", email_status: "terkirim", created_at: "2026-05-11" },
        { id: "2", user_email: "sari.test@gmail.com", package: "superpro", amount: 199000, status: "paid", email_status: "terkirim", created_at: "2026-05-11" },
        { id: "3", user_email: "sukamto.test@gmail.com", package: "pro", amount: 99000, status: "paid", email_status: "terkirim", created_at: "2026-05-11" },
        { id: "4", user_email: "tejo.test@gmail.com", package: "superpro", amount: 199000, status: "paid", email_status: "terkirim", created_at: "2026-05-11" },
      ],
      users: [
        { id: "u1", name: "Budi Santoso", email: "budi.test@gmail.com", business: "Budi Fotokopi", cardLink: "kartubisnisku.my.id/budi", tier: "pro", joinedMonth: "05", joinedYear: "2026", expiresAt: "2027-05-11", warnings: 0, cardStatus: "active", lastUpdatedBy: "system", isFounder: true },
        { id: "u2", name: "Sari Dewi", email: "sari.test@gmail.com", business: "Sari Salon", cardLink: "kartubisnisku.my.id/sari", tier: "superpro", joinedMonth: "05", joinedYear: "2026", expiresAt: "2027-05-11", warnings: 1, cardStatus: "active", lastUpdatedBy: "system", isFounder: false },
        { id: "u3", name: "Bambang Nakal", email: "bambang@gmail.com", business: "Judi Online Gacor", cardLink: "kartubisnisku.my.id/bambang", tier: "pro", joinedMonth: "05", joinedYear: "2026", expiresAt: "2027-05-11", warnings: 3, cardStatus: "frozen", lastUpdatedBy: "admin", isFounder: false },
        { id: "u4", name: "Tejo Prasetyo", email: "tejo.test@gmail.com", business: "Tejo Bengkel Las", cardLink: "kartubisnisku.my.id/tejo", tier: "superpro", joinedMonth: "05", joinedYear: "2026", expiresAt: "2026-05-20", warnings: 0, cardStatus: "active", lastUpdatedBy: "system", isFounder: true },
        { id: "u5", name: "Andi Free", email: "andi.free@gmail.com", business: "Andi Pulsa", cardLink: "kartubisnisku.my.id/andi", tier: "free", joinedMonth: "04", joinedYear: "2026", expiresAt: "-", warnings: 0, cardStatus: "active", lastUpdatedBy: "system", isFounder: false },
      ],
      vouchers: [{ id: "v1", code: "FOUNDER50", discount: 50000, used: 2, maxUse: 100, active: true }],
      reports: [{ id: "r1", reporter: "budi.test@gmail.com", reportedCard: "kartubisnisku.my.id/bambang", reason: "Kartu isinya judi online", status: "pending", created_at: "2026-05-11" }],
      broadcasts: [],
      logs: ["Database Fondasi dibuat - Admin sumber data"],
    };
  }

  function saveAll(next: any) {
    if (typeof window !== "undefined") localStorage.setItem("kb_admin_db", JSON.stringify(next));
    setOrders(next.orders); setUsers(next.users); setVouchers(next.vouchers); setReports(next.reports); setBroadcasts(next.broadcasts); setLogs(next.logs);
  }
  function currentDB() {
    return { orders, users, vouchers, reports, broadcasts, logs };
  }
  function pushLog(text: string, base: any) {
    return { ...base, logs: [new Date().toLocaleString() + " - " + text, ...base.logs] };
  }

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (localStorage.getItem("kb_admin") === "1") setIsAdmin(true);
      const saved = localStorage.getItem("kb_admin_db");
      if (saved) {
        try {
          const p = JSON.parse(saved);
          setOrders(p.orders || []); setUsers(p.users || []); setVouchers(p.vouchers || []); setReports(p.reports || []); setBroadcasts(p.broadcasts || []); setLogs(p.logs || []);
        } catch {
          const init = getInitial(); saveAll(init);
        }
      } else {
        const init = getInitial();
        localStorage.setItem("kb_admin_db", JSON.stringify(init));
        setOrders(init.orders); setUsers(init.users); setVouchers(init.vouchers); setReports(init.reports); setBroadcasts(init.broadcasts); setLogs(init.logs);
      }
    }
    setChecked(true);
  }, []);

  async function login() {
    setError(""); setLoading(true);
    if (email.trim() === "admin@kartubisnisku.my.id" && password === "admin123") {
      localStorage.setItem("kb_admin", "1"); setIsAdmin(true);
    } else setError("Email atau password admin salah.");
    setLoading(false);
  }

  function approve(id: string) {
    const base = currentDB();
    saveAll(pushLog("Order " + id + " Paid", { ...base, orders: base.orders.map((o: Order) => (o.id === id ? { ...o, status: "paid" } : o)) }));
  }
  function refundOrder(id: string) {
    const base = currentDB();
    saveAll(pushLog("Order " + id + " Refund", { ...base, orders: base.orders.map((o: Order) => (o.id === id ? { ...o, status: "refunded" } : o)) }));
  }
  function markEmail(id: string) {
    const base = currentDB();
    saveAll(pushLog("Email " + id + " terkirim", { ...base, orders: base.orders.map((o: Order) => (o.id === id ? { ...o, email_status: "terkirim" } : o)) }));
  }
  function addOrder() {
    if (!newEmail.trim()) return;
    const amount = newPackage === "superpro" ? 199000 : newPackage === "pro" ? 99000 : 0;
    const base = currentDB();
    saveAll(pushLog("Order manual: " + newEmail, { ...base, orders: [{ id: String(Date.now()), user_email: newEmail.trim(), package: newPackage, amount: amount, status: "pending", email_status: "belum_kirim", created_at: "2026-05-11" }, ...base.orders] }));
    setNewEmail("");
  }
  function addUser() {
    if (!newEmail.trim() || !newName.trim()) return;
    const base = currentDB();
    saveAll(pushLog("User baru: " + newName, { ...base, users: [{ id: String(Date.now()), name: newName.trim(), email: newEmail.trim(), business: newBusiness.trim() || "-", cardLink: "kartubisnisku.my.id/" + newName.trim().toLowerCase(), tier: newPackage, joinedMonth: "05", joinedYear: "2026", expiresAt: "2027-05-11", warnings: 0, cardStatus: "active", lastUpdatedBy: "admin", isFounder: false }, ...base.users] }));
    setNewName(""); setNewEmail(""); setNewBusiness("");
  }
  function giveWarning(id: string) {
    const base = currentDB();
    saveAll(pushLog("Peringatan ke " + id, { ...base, users: base.users.map((u: User) => {
      if (u.id !== id) return u;
      const w = u.warnings + 1;
      return { ...u, warnings: w, cardStatus: w >= 3 ? "frozen" : "warning", lastUpdatedBy: "admin" };
    }) }));
  }
  function freezeCard(id: string) {
    const base = currentDB();
    saveAll(pushLog("Freeze " + id, { ...base, users: base.users.map((u: User) => (u.id === id ? { ...u, cardStatus: "frozen", lastUpdatedBy: "admin" } : u)) }));
  }
  function unfreezeCard(id: string) {
    const base = currentDB();
    saveAll(pushLog("Buka freeze " + id, { ...base, users: base.users.map((u: User) => (u.id === id ? { ...u, cardStatus: "active", warnings: 0, lastUpdatedBy: "admin" } : u)) }));
  }
  function blockUser(id: string) {
    const base = currentDB();
    saveAll(pushLog("Blokir " + id, { ...base, users: base.users.map((u: User) => (u.id === id ? { ...u, cardStatus: "blocked", lastUpdatedBy: "admin" } : u)) }));
  }
  function extendUser(id: string) {
    const base = currentDB();
    saveAll(pushLog("Perpanjang " + id, { ...base, users: base.users.map((u: User) => (u.id === id ? { ...u, expiresAt: "2028-05-11", lastUpdatedBy: "admin" } : u)) }));
  }
  function addVoucher() {
    if (!voucherCode.trim()) return;
    const base = currentDB();
    saveAll(pushLog("Voucher: " + voucherCode, { ...base, vouchers: [{ id: String(Date.now()), code: voucherCode.trim().toUpperCase(), discount: Number(voucherDiscount) || 0, used: 0, maxUse: 100, active: true }, ...base.vouchers] }));
    setVoucherCode("");
  }
  function toggleVoucher(id: string) {
    const base = currentDB();
    saveAll(pushLog("Voucher on/off " + id, { ...base, vouchers: base.vouchers.map((v: Voucher) => (v.id === id ? { ...v, active: !v.active } : v)) }));
  }
  function resolveReport(id: string, action: string) {
    const base = currentDB();
    saveAll(pushLog("Laporan " + id + " -> " + action, { ...base, reports: base.reports.map((r: Report) => (r.id === id ? { ...r, status: action } : r)) }));
  }
  function addBroadcast() {
    if (!broadcastTitle.trim()) return;
    const base = currentDB();
    saveAll(pushLog("Broadcast: " + broadcastTitle, { ...base, broadcasts: [broadcastTitle + " - " + broadcastMsg, ...base.broadcasts] }));
    setBroadcastTitle(""); setBroadcastMsg("");
  }
  function exportDB() {
    const db = currentDB();
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "kartubisnisku-database.json"; a.click(); URL.revokeObjectURL(url);
  }
  function resetDB() {
    const init = getInitial(); saveAll(init);
  }
  function isBanned(text: string) {
    const l = text.toLowerCase();
    return l.includes("judi") || l.includes("slot") || l.includes("gacor") || l.includes("pinjol") || l.includes("togel") || l.includes("porn");
  }

  const totalOrders = orders.length;
  const totalPaid = orders.filter((o) => o.status === "paid").length;
  const totalPending = orders.filter((o) => o.status === "pending").length;
  let totalRevenue = 0;
  orders.forEach((o) => { if (o.status === "paid") totalRevenue += o.amount; });
  const totalUsers = users.length;
  const frozenCount = users.filter((u) => u.cardStatus === "frozen" || u.cardStatus === "blocked").length;
  const founderCount = users.filter((u) => u.isFounder).length;
  const bannedUsers = users.filter((u) => isBanned(u.business));
  const expiringUsers = users.filter((u) => u.expiresAt === "2026-05-20");
  const pendingReports = reports.filter((r) => r.status === "pending").length;

  const filteredOrders = orders.filter((o) => {
    const m1 = o.user_email.toLowerCase().includes(search.toLowerCase());
    const m2 = filter === "all" ? true : o.status === filter;
    return m1 && m2;
  });
  const filteredUsers = users.filter((u) => {
    const m1 = u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()) || u.business.toLowerCase().includes(search.toLowerCase());
    const m2 = monthFilter === "all" ? true : u.joinedMonth === monthFilter;
    const m3 = yearFilter === "all" ? true : u.joinedYear === yearFilter;
    const m4 = filter === "all" ? true : u.tier === filter;
    return m1 && m2 && m3 && m4;
  });

  if (!checked) return <div className="min-h-screen bg-muted/40"><SiteHeader showCta={false} /><main className="mx-auto max-w-md px-4 pt-10"><p className="text-sm text-gray-500">Memuat...</p></main></div>;
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-muted/40">
        <SiteHeader showCta={false} />
        <main className="mx-auto max-w-md px-4 pt-10">
          <div className="bg-white p-6 rounded-2xl border shadow-sm">
            <h1 className="text-xl font-bold">Admin Dashboard</h1>
            <p className="text-sm text-gray-500 mt-1">Masuk dengan akun admin.</p>
            <input className="w-full mt-4 px-3 py-2 border rounded-lg" placeholder="Email admin" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input className="w-full mt-3 px-3 py-2 border rounded-lg" placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            {error && <p className="text-red-600 text-sm mt-3">{error}</p>}
            <button onClick={login} disabled={loading} className="w-full mt-4 py-2.5 bg-[#7A1F2B] text-white rounded-lg font-semibold">{loading ? "Masuk..." : "Masuk"}</button>
            <p className="text-xs text-gray-400 mt-3 text-center">Demo: admin@kartubisnisku.my.id / admin123</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/40">
      <SiteHeader showCta={false} />
      <main className="mx-auto max-w-5xl px-4 pb-16 pt-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold">Admin Dashboard - Sumber Database</h1>
          <button onClick={() => { localStorage.removeItem("kb_admin"); setIsAdmin(false); }} className="px-4 py-2 border rounded-lg bg-white">Keluar</button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
          <div className="bg-white p-4 rounded-2xl border"><p className="text-xs text-gray-500">Pengguna</p><p className="text-2xl font-bold">{totalUsers}</p><p className="text-xs text-gray-400">Founder: {founderCount}</p></div>
          <div className="bg-white p-4 rounded-2xl border"><p className="text-xs text-gray-500">Omset Paid</p><p className="text-2xl font-bold">Rp {totalRevenue}</p><p className="text-xs text-gray-400">Pending: {totalPending}</p></div>
          <div className="bg-white p-4 rounded-2xl border"><p className="text-xs text-gray-500">Moderasi</p><p className="text-2xl font-bold text-red-600">{bannedUsers.length}</p><p className="text-xs text-gray-400">Laporan: {pendingReports}</p></div>
          <div className="bg-white p-4 rounded-2xl border"><p className="text-xs text-gray-500">Freeze</p><p className="text-2xl font-bold text-red-600">{frozenCount}</p><p className="text-xs text-gray-400">Expired: {expiringUsers.length}</p></div>
        </div>
        <div className="flex gap-2 mt-6 flex-wrap">
          <button onClick={() => setTab("database")} className={tab === "database" ? "px-3 py-2 bg-black text-white rounded-lg text-sm font-semibold" : "px-3 py-2 bg-white border rounded-lg text-sm"}>Database</button>
          <button onClick={() => setTab("orders")} className={tab === "orders" ? "px-3 py-2 bg-black text-white rounded-lg text-sm font-semibold" : "px-3 py-2 bg-white border rounded-lg text-sm"}>Order</button>
          <button onClick={() => setTab("users")} className={tab === "users" ? "px-3 py-2 bg-black text-white rounded-lg text-sm font-semibold" : "px-3 py-2 bg-white border rounded-lg text-sm"}>Pengguna</button>
          <button onClick={() => setTab("moderation")} className={tab === "moderation" ? "px-3 py-2 bg-black text-white rounded-lg text-sm font-semibold" : "px-3 py-2 bg-white border rounded-lg text-sm"}>Moderasi</button>
          <button onClick={() => setTab("voucher")} className={tab === "voucher" ? "px-3 py-2 bg-black text-white rounded-lg text-sm font-semibold" : "px-3 py-2 bg-white border rounded-lg text-sm"}>Voucher</button>
          <button onClick={() => setTab("reports")} className={tab === "reports" ? "px-3 py-2 bg-black text-white rounded-lg text-sm font-semibold" : "px-3 py-2 bg-white border rounded-lg text-sm"}>Laporan</button>
          <button onClick={() => setTab("expiry")} className={tab === "expiry" ? "px-3 py-2 bg-black text-white rounded-lg text-sm font-semibold" : "px-3 py-2 bg-white border rounded-lg text-sm"}>Mau Expired</button>
          <button onClick={() => setTab("help")} className={tab === "help" ? "px-3 py-2 bg-black text-white rounded-lg text-sm font-semibold" : "px-3 py-2 bg-white border rounded-lg text-sm"}>Broadcast</button>
          <button onClick={() => setTab("logs")} className={tab === "logs" ? "px-3 py-2 bg-black text-white rounded-lg text-sm font-semibold" : "px-3 py-2 bg-white border rounded-lg text-sm"}>Log</button>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 mt-4">
          <input className="flex-1 px-3 py-2 border rounded-lg bg-white" placeholder="Cari nama / email / bisnis..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="px-3 py-2 border rounded-lg bg-white" value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)}>
            <option value="all">Semua Bulan</option><option value="01">Januari</option><option value="02">Februari</option><option value="03">Maret</option><option value="04">April</option><option value="05">Mei</option><option value="06">Juni</option><option value="07">Juli</option><option value="08">Agustus</option><option value="09">September</option><option value="10">Oktober</option><option value="11">November</option><option value="12">Desember</option>
          </select>
          <select className="px-3 py-2 border rounded-lg bg-white" value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}>
            <option value="all">Semua Tahun</option><option value="2025">2025</option><option value="2026">2026</option><option value="2027">2027</option>
          </select>
        </div>
        {tab === "database" && (
          <div className="bg-white p-4 rounded-2xl border mt-4">
            <p className="font-semibold">Database - Sumber Tunggal</p>
            <p className="text-sm text-gray-500 mt-1">Semua perubahan tersimpan otomatis. Refresh tidak menghilangkan data.</p>
            <div className="flex flex-wrap gap-2 mt-4">
              <button onClick={exportDB} className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold">Export Database (JSON)</button>
              <button onClick={resetDB} className="px-4 py-2 bg-white border text-red-600 rounded-lg text-sm">Reset</button>
              <a href="/admin/master" className="px-4 py-2 bg-black text-white rounded-lg text-sm font-semibold">Buka Master Key</a>
            </div>
          </div>
        )}
        {tab === "orders" && (
          <div>
            <div className="bg-white p-4 rounded-2xl border mt-4">
              <p className="font-semibold text-sm">Tambah Order Manual</p>
              <div className="flex flex-col sm:flex-row gap-2 mt-3">
                <input className="flex-1 px-3 py-2 border rounded-lg" p
