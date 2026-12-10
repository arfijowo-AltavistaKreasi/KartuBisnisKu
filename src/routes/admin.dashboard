import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";

export const Route = createFileRoute("/admin-dashboard")({
  head: () => ({
    meta: [
      { title: "Admin - KartuBisnisKu" },
      { name: "description", content: "Halaman admin KartuBisnisKu." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

type Order = {
  id: string;
  user_email: string;
  package: string;
  amount: number;
  status: string;
  email_status: string;
  created_at: string;
};

function AdminPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<Order[]>([
    { id: "1", user_email: "budi.test@gmail.com", package: "pro", amount: 99000, status: "paid", email_status: "terkirim", created_at: "2026-05-11" },
    { id: "2", user_email: "sari.test@gmail.com", package: "superpro", amount: 199000, status: "paid", email_status: "terkirim", created_at: "2026-05-11" },
    { id: "3", user_email: "sukamto.test@gmail.com", package: "pro", amount: 99000, status: "paid", email_status: "terkirim", created_at: "2026-05-11" },
    { id: "4", user_email: "tejo.test@gmail.com", package: "superpro", amount: 199000, status: "paid", email_status: "terkirim", created_at: "2026-05-11" },
  ]);

  useEffect(() => {
    if (typeof window !== "undefined" && localStorage.getItem("kb_admin") === "1") {
      setIsAdmin(true);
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

  if (!checked) {
    return (
      <div className="min-h-screen bg-muted/40">
        <SiteHeader showCta={false} />
        <main className="mx-auto max-w-md px-4 pt-10"><p className="text-sm text-gray-500">Memuat...</p></main>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-muted/40">
        <SiteHeader showCta={false} />
        <main className="mx-auto max-w-md px-4 pt-10">
          <div className="bg-white p-6 rounded-2xl border shadow-sm">
            <h1 className="text-xl font-bold">Admin: Paket Pengguna</h1>
            <p className="text-sm text-gray-500 mt-1">Masuk dengan akun admin untuk lanjut.</p>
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
          <h1 className="text-2xl font-bold">Dashboard Admin</h1>
          <button onClick={() => { localStorage.removeItem("kb_admin"); setIsAdmin(false); }} className="px-4 py-2 border rounded-lg bg-white">Keluar</button>
        </div>
        <div className="mt-6 bg-white rounded-2xl border overflow-hidden">
          <div className="px-4 py-3 font-semibold border-b">Order Terbaru - {orders.length} order</div>
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left">
              <tr><th className="px-4 py-2">Email</th><th className="px-4 py-2">Paket</th><th className="px-4 py-2">Status</th><th className="px-4 py-2">Email</th></tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-t">
                  <td className="px-4 py-2">{o.user_email}</td>
                  <td className="px-4 py-2">{o.package}</td>
                  <td className="px-4 py-2">{o.status}</td>
                  <td className="px-4 py-2">{o.email_status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-gray-400 mt-3">Versi kecil yang stabil. Fitur lengkap dipindah ke file kecil lain.</p>
        <div className="flex gap-2 mt-4">
          <a href="/admin-master" className="px-4 py-2 bg-black text-white rounded-lg text-sm font-semibold">Buka Master Key</a>
          <a href="/admin" className="px-4 py-2 bg-white border rounded-lg text-sm">Buka Admin Lama</a>
        </div>
      </main>
    </div>
  );
}ive", lastUpdatedBy: "admin", isFounder: false }, ...base.users] };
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
