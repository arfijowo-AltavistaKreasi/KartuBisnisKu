import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";

export const Route = createFileRoute("/admin-dashboard")({
  head: () => ({
    meta: [
      { title: "Admin Master Key - KartuBisnisKu" },
      { name: "description", content: "Admin Master Key bisa buka akun semua pengguna." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

type Order = { id: string; user_email: string; package: string; amount: number; status: string; email_status: string; created_at: string };
type User = { id: string; name: string; email: string; business: string; cardLink: string; tier: string; joinedMonth: string; joinedYear: string; expiresAt: string; warnings: number; cardStatus: string; lastUpdatedBy: string; isFounder: boolean };
type Voucher = { id: string; code: string; discount: number; used: number; maxUse: number; active: boolean };
type Report = { id: string; reporter: string; reportedCard: string; reason: string; status: string; created_at: string };
type Ticket = { id: string; user_email: string; message: string; status: string };
type Broadcast = { id: string; title: string; message: string; created_at: string };
type BlockedEmail = { id: string; email: string; reason: string };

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
  const [reportReason, setReportReason] = useState("");
  const [reportCard, setReportCard] = useState("");
  const [blockedEmail, setBlockedEmail] = useState("");
  const [masterUser, setMasterUser] = useState<User | null>(null);
  const [masterNote, setMasterNote] = useState("");

  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>([]);
  const [blockedList, setBlockedList] = useState<BlockedEmail[]>([]);
  const [logs, setLogs] = useState<string[]>([]);

  function getInitialDB() {
    return {
      orders: [
        { id: "1", user_email: "budi.test@gmail.com", package: "pro", amount: 99000, status: "paid", email_status: "terkirim", created_at: "2026-05-11" },
        { id: "2", user_email: "sari.test@gmail.com", package: "superpro", amount: 199000, status: "paid", email_status: "terkirim", created_at: "2026-05-11" },
      ],
      users: [
        { id: "u1", name: "Budi Santoso", email: "budi.test@gmail.com", business: "Budi Fotokopi", cardLink: "kartubisnisku.my.id/budi", tier: "pro", joinedMonth: "05", joinedYear: "2026", expiresAt: "2027-05-11", warnings: 0, cardStatus: "active", lastUpdatedBy: "system", isFounder: true },
        { id: "u2", name: "Sari Dewi", email: "sari.test@gmail.com", business: "Sari Salon", cardLink: "kartubisnisku.my.id/sari", tier: "superpro", joinedMonth: "05", joinedYear: "2026", expiresAt: "2027-05-11", warnings: 1, cardStatus: "active", lastUpdatedBy: "system", isFounder: false },
        { id: "u3", name: "Bambang Nakal", email: "bambang@gmail.com", business: "Judi Online Gacor", cardLink: "kartubisnisku.my.id/bambang", tier: "pro", joinedMonth: "05", joinedYear: "2026", expiresAt: "2027-05-11", warnings: 3, cardStatus: "frozen", lastUpdatedBy: "admin", isFounder: false },
        { id: "u4", name: "Tejo Prasetyo", email: "tejo.test@gmail.com", business: "Tejo Bengkel Las", cardLink: "kartubisnisku.my.id/tejo", tier: "superpro", joinedMonth: "05", joinedYear: "2026", expiresAt: "2026-05-20", warnings: 0, cardStatus: "active", lastUpdatedBy: "system", isFounder: true },
        { id: "u5", name: "Andi Free", email: "andi.free@gmail.com", business: "Andi Pulsa", cardLink: "kartubisnisku.my.id/andi", tier: "free", joinedMonth: "04", joinedYear: "2026", expiresAt: "-", warnings: 0, cardStatus: "active", lastUpdatedBy: "system", isFounder: false },
      ],
      vouchers: [{ id: "v1", code: "FOUNDER50", discount: 50000, used: 2, maxUse: 100, active: true }],
      reports: [{ id: "r1", reporter: "budi.test@gmail.com", reportedCard: "kartubisnisku.my.id/bambang", reason: "Kartu ini isinya judi online", status: "pending", created_at: "2026-05-11" }],
      tickets: [{ id: "t1", user_email: "sari.test@gmail.com", message: "Kartu saya tidak bisa dibuka", status: "open" }],
      broadcasts: [],
      blockedList: [],
      logs: ["Fondasi Komplit + Master Key dibuat - Admin adalah sumber data"],
    };
  }

  function saveAll(next: any) {
    if (typeof window !== "undefined") localStorage.setItem("kb_admin_db", JSON.stringify(next));
    setOrders(next.orders);
    setUsers(next.users);
    setVouchers(next.vouchers);
    setReports(next.reports);
    setTickets(next.tickets);
    setBroadcasts(next.broadcasts);
    setBlockedList(next.blockedList);
    setLogs(next.logs);
  }
  function currentDB() {
    return { orders, users, vouchers, reports, tickets, broadcasts, blockedList, logs };
  }
  function pushLog(text: string, base: any) {
    const nextLogs = [new Date().toLocaleString() + " - " + text, ...base.logs];
    return { ...base, logs: nextLogs };
  }

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (localStorage.getItem("kb_admin") === "1") setIsAdmin(true);
      const saved = localStorage.getItem("kb_admin_db");
      if (saved) {
        try {
          const p = JSON.parse(saved);
          setOrders(p.orders || []);
          setUsers(p.users || []);
          setVouchers(p.vouchers || []);
          setReports(p.reports || []);
          setTickets(p.tickets || []);
          setBroadcasts(p.broadcasts || []);
          setBlockedList(p.blockedList || []);
          setLogs(p.logs || []);
        } catch {
          const init = getInitialDB();
          saveAll(init);
        }
      } else {
        const init = getInitialDB();
        localStorage.setItem("kb_admin_db", JSON.stringify(init));
        setOrders(init.orders);
        setUsers(init.users);
        setVouchers(init.vouchers);
        setReports(init.reports);
        setTickets(init.tickets);
        setBroadcasts(init.broadcasts);
        setBlockedList(init.blockedList);
        setLogs(init.logs);
      }
    }
    setChecked(true);
  }, []);

  async function login() {
    setError("");
    setLoading(true);
    if (email.trim() === "admin@kartubisnisku.my.id" && password === "admin123") {
      localStorage.setItem("kb_admin", "1");
      setIsAdmin(true);
    } else {
      setError("Email atau password admin salah.");
    }
    setLoading(false);
  }

  function openAsUser(user: User) {
    const base = currentDB();
    const next = pushLog("MASTER KEY: Admin membuka akun " + user.name + " (" + user.email + ") - Alasan: " + (masterNote || "cek akun"), base);
    saveAll(next);
    setMasterUser(user);
    setMasterNote("");
  }
  function closeMasterKey() {
    if (!masterUser) return;
    const base = currentDB();
    const next = pushLog("MASTER KEY: Admin menutup akun " + masterUser.name + " dan kembali ke Admin", base);
    saveAll(next);
    setMasterUser(null);
  }

  function approve(id: string) {
    const base = currentDB();
    const next = { ...base, orders: base.orders.map((o: Order) => (o.id === id ? { ...o, status: "paid" } : o)) };
    saveAll(pushLog("Order " + id + " disetujui Paid", next));
  }
  function refundOrder(id: string) {
    const base = currentDB();
    const next = { ...base, orders: base.orders.map((o: Order) => (o.id === id ? { ...o, status: "refunded" } : o)) };
    saveAll(pushLog("Order " + id + " di-refund", next));
  }
  function markEmail(id: string) {
    const base = currentDB();
    const next = { ...base, orders: base.orders.map((o: Order) => (o.id === id ? { ...o, email_status: "terkirim" } : o)) };
    saveAll(pushLog("Email order " + id + " terkirim", next));
  }
  function removeOrder(id: string) {
    const base = currentDB();
    const next = { ...base, orders: base.orders.filter((o: Order) => o.id !== id) };
    saveAll(pushLog("Order " + id + " dihapus", next));
  }
  function addOrder() {
    if (!newEmail.trim()) return;
    const amount = newPackage === "superpro" ? 199000 : newPackage === "pro" ? 99000 : 0;
    const base = currentDB();
    const next = { ...base, orders: [{ id: String(Date.now()), user_email: newEmail.trim(), package: newPackage, amount: amount, status: "pending", email_status: "belum_kirim", created_at: "2026-05-11" }, ...base.orders] };
    saveAll(pushLog("Order manual: " + newEmail, next));
    setNewEmail("");
  }
  function addUser() {
    if (!newEmail.trim() || !newName.trim()) return;
    const base = currentDB();
    const next = { ...base, users: [{ id: String(Date.now()), name: newName.trim(), email: newEmail.trim(), business: newBusiness.trim() || "-", cardLink: "kartubisnisku.my.id/" + newName.trim().toLowerCase(), tier: newPackage, joinedMonth: "05", joinedYear: "2026", expiresAt: "2027-05-11", warnings: 0, cardStatus: "active", lastUpdatedBy: "admin", isFounder: false }, ...base.users] };
    saveAll(pushLog("User baru: " + newName, next));
    setNewName(""); setNewEmail(""); setNewBusiness("");
  }
  function giveWarning(id: string) {
    const base = currentDB();
    const next = { ...base, users: base.users.map((u: User) => {
      if (u.id !== id) return u;
      const w = u.warnings + 1;
      return { ...u, warnings: w, cardStatus: w >= 3 ? "frozen" : "warning", lastUpdatedBy: "admin" };
    }) };
    saveAll(pushLog("Peringatan ke " + id, next));
  }
  function freezeCard(id: string) {
    const base = currentDB();
    const next = { ...base, users: base.users.map((u: User) => (u.id === id ? { ...u, cardStatus: "frozen", lastUpdatedBy: "admin" } : u)) };
    saveAll(pushLog("Freeze " + id, next));
  }
  function unfreezeCard(id: string) {
    const base = currentDB();
    const next = { ...base, users: base.users.map((u: User) => (u.id === id ? { ...u, cardStatus: "active", warnings: 0, lastUpdatedBy: "admin" } : u)) };
    saveAll(pushLog("Buka freeze " + id, next));
  }
  function blockUser(id: string) {
    const base = currentDB();
    const next = { ...base, users: base.users.map((u: User) => (u.id === id ? { ...u, cardStatus: "blocked", lastUpdatedBy: "admin" } : u)) };
    saveAll(pushLog("Blokir " + id, next));
  }
  function extendUser(id: string) {
    const base = currentDB();
    const next = { ...base, users: base.users.map((u: User) => (u.id === id ? { ...u, expiresAt: "2028-05-11", lastUpdatedBy: "admin" } : u)) };
    saveAll(pushLog("Perpanjang " + id, next));
  }
  function addVoucher() {
    if (!voucherCode.trim()) return;
    const base = currentDB();
    const next = { ...base, vouchers: [{ id: String(Date.now()), code: voucherCode.trim().toUpperCase(), discount: Number(voucherDiscount) || 0, used: 0, maxUse: 100, active: true }, ...base.vouchers] };
    saveAll(pushLog("Voucher: " + voucherCode, next));
    setVoucherCode("");
  }
  function toggleVoucher(id: string) {
    const base = currentDB();
    const next = { ...base, vouchers: base.vouchers.map((v: Voucher) => (v.id === id ? { ...v, active: !v.active } : v)) };
    saveAll(pushLog("Voucher on/off " + id, next));
  }
  function resolveReport(id: string, action: string) {
    const base = currentDB();
    const next = { ...base, reports: base.reports.map((r: Report) => (r.id === id ? { ...r, status: action } : r)) };
    saveAll(pushLog("Laporan " + id + " -> " + action, next));
  }
  function addBroadcast() {
    if (!broadcastTitle.trim()) return;
    const base = currentDB();
    const next = { ...base, broadcasts: [{ id: String(Date.now()), title: broadcastTitle.trim(), message: broadcastMsg.trim(), created_at: "2026-05-11" }, ...base.broadcasts] };
    saveAll(pushLog("Broadcast: " + broadcastTitle, next));
    setBroadcastTitle(""); setBroadcastMsg("");
  }
  function addBlocked() {
    if (!blockedEmail.trim()) return;
    const base = currentDB();
    const next = { ...base, blockedList: [{ id: String(Date.now()), email: blockedEmail.trim(), reason: "Spam" }, ...base.blockedList] };
    saveAll(pushLog("Blokir email: " + blockedEmail, next));
    setBlockedEmail("");
  }
  function exportDB() {
    const db = currentDB();
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "kartubisnisku-database.json";
    a.click();
    URL.revokeObjectURL(url);
  }
  function resetDB() {
    const init = getInitialDB();
    saveAll(init);
    setMasterUser(null);
  }

  function isBannedWord(text: string) {
    const lower = text.toLowerCase();
    return lower.includes("judi") || lower.includes("slot") || lower.includes("gacor") || lower.includes("pinjol") || lower.includes("togel") || lower.includes("porn") || lower.includes("penipuan");
  }

  const totalOrders = orders.length;
  const totalPaid = orders.filter((o) => o.status === "paid").length;
  const totalPending = orders.filter((o) => o.status === "pending").length;
  let totalRevenue = 0;
  orders.forEach((o) => { if (o.status === "paid") totalRevenue += o.amount; });
  const totalUsers = users.length;
  const frozenCount = users.filter((u) => u.cardStatus === "frozen" || u.cardStatus === "blocked").length;
  const founderCount = users.filter((u) => u.isFounder).length;
  const bannedUsers = users.filter((u) => isBannedWord(u.business));
  const expiringUsers = users.filter((u) => u.expiresAt === "2026-05-20");
  const pendingReports = reports.filter((r) => r.status === "pending").length;
  const openTickets = tickets.filter((t) => t.status === "open").length;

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

  if (!checked) {
    return (
      <div className="min-h-screen bg-muted/40">
        <SiteHeader showCta={false} />
        <main className="mx-auto max-w-md px-4 pt-10"><p className="text-sm text-gray-500">Memuat Master Key...</p></main>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-muted/40">
        <SiteHeader showCta={false} />
        <main className="mx-auto max-w-md px-4 pt-10">
          <div className="bg-white p-6 rounded-2xl border shadow-sm">
            <h1 className="text-xl font-bold">Admin - Master Key</h1>
            <p className="text-sm text-gray-500 mt-1">1 kunci untuk buka semua akun. Semua pembukaan akun dicatat di Log.</p>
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

  if (masterUser) {
    const userOrders = orders.filter((o) => o.user_email === masterUser.email);
    return (
      <div className="min-h-screen bg-muted/40">
        <div className="bg-red-600 text-white px-4 py-3 text-center">
          <p className="font-bold">🔑 MODE MASTER KEY AKTIF</p>
          <p className="text-sm">Anda sedang membuka akun: {masterUser.name} ({masterUser.email}) - Bukan akun Anda sendiri!</p>
          <button onClick={closeMasterKey} className="mt-2 px-4 py-2 bg-white text-red-600 rounded-lg font-bold text-sm">Keluar dari Akun Ini - Kembali ke Admin</button>
        </div>
        <SiteHeader showCta={false} />
        <main className="mx-auto max-w-5xl px-4 pb-16 pt-6">
          <h1 className="text-2xl font-bold">Akun Pengguna - Dilihat via Master Key</h1>
          <div className="bg-white p-6 rounded-2xl border mt-4">
            <div className="flex justify-between">
              <div>
                <p className="text-2xl font-bold">{masterUser.name}</p>
                <p className="text-gray-500">{masterUser.business}</p>
                <p className="text-sm text-blue-600 mt-1">{masterUser.cardLink}</p>
              </div>
              <p className="px-3 py-1 bg-gray-100 rounded-full text-sm h-fit font-bold">{masterUser.tier.toUpperCase()} {masterUser.isFounder ? "Founder" : ""}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 mt-4 text-sm">
              <div className="bg-gray-50 p-3 rounded-xl"><p className="text-gray-500 text-xs">Email</p><p className="font-semibold">{masterUser.email}</p></div>
              <div className="bg-gray-50 p-3 rounded-xl"><p className="text-gray-500 text-xs">Aktif Sampai</p><p className="font-semibold">{masterUser.expiresAt}</p></div>
              <div className="bg-gray-50 p-3 rounded-xl"><p className="text-gray-500 text-xs">Status Kartu</p><p className="font-semibold">{masterUser.cardStatus}</p></div>
              <div className="bg-gray-50 p-3 rounded-xl"><p className="text-gray-500 text-xs">Peringatan</p><p className="font-semibold">{masterUser.warnings}x</p></div>
            </div>
            <div className="mt-4 border rounded-xl p-4 bg-gray-50">
              <p className="font-bold">Preview Kartu (Seperti yang dilihat orang lain)</p>
              <p className="text-2xl font-bold mt-2">{masterUser.name}</p>
              <p>{masterUser.business}</p>
              <p className="text-blue-600 text-sm">{masterUser.cardLink}</p>
              <p className="text-xs text-gray-400 mt-2">Ini yang admin cek kalau ada laporan konten terlarang.</p>
            </div>
            <p className="text-sm font-semibold mt-4">Order Pengguna Ini ({userOrders.length})</p>
            {userOrders.map((o) => (
              <p key={o.id} className="text-sm mt-1">- {o.package} - Rp {o.amount} - {o.status} - {o.created_at}</p>
            ))}
            <div className="flex flex-wrap gap-2 mt-4">
              <button onClick={() => extendUser(masterUser.id)} className="px-3 py-2 bg-green-600 text-white rounded-lg text-sm">Perpanjang Akun Ini</button>
              <button
