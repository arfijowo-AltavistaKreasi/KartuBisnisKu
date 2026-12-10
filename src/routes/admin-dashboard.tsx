import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin - KartuBisnisKu" },
      { name: "description", content: "Halaman admin KartuBisnisKu untuk mengaktifkan paket pengguna." },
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
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [newEmail, setNewEmail] = useState("");
  const [newPackage, setNewPackage] = useState("pro");
  const [orders, setOrders] = useState<Order[]>([
    { id: "1", user_email: "budi.test@gmail.com", package: "pro", amount: 99000, status: "paid", email_status: "terkirim", created_at: "2026-05-11" },
    { id: "2", user_email: "sari.test@gmail.com", package: "superpro", amount: 199000, status: "pending", email_status: "belum_kirim", created_at: "2026-05-11" },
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

  function approve(id: string) {
    setOrders(orders.map((o) => (o.id === id ? { ...o, status: "paid" } : o)));
  }

  function setFree(id: string) {
    setOrders(orders.map((o) => (o.id === id ? { ...o, package: "free", amount: 0, status: "free" } : o)));
  }

  function markEmail(id: string) {
    setOrders(orders.map((o) => (o.id === id ? { ...o, email_status: "terkirim" } : o)));
  }

  function removeOrder(id: string) {
    setOrders(orders.filter((o) => o.id !== id));
  }

  function addOrder() {
    if (!newEmail.trim()) return;
    const amount = newPackage === "superpro" ? 199000 : newPackage === "pro" ? 99000 : 0;
    const newOrder: Order = { id: String(Date.now()), user_email: newEmail.trim(), package: newPackage, amount: amount, status: "pending", email_status: "belum_kirim", created_at: "2026-05-11" };
    setOrders([newOrder, ...orders]);
    setNewEmail("");
  }

  const totalOrders = orders.length;
  const totalPaid = orders.filter((o) => o.status === "paid").length;
  const totalPending = orders.filter((o) => o.status === "pending").length;
  let totalRevenue = 0;
  orders.forEach((o) => { if (o.status === "paid") totalRevenue += o.amount; });

  const filtered = orders.filter((o) => {
    const matchSearch = o.user_email.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === "all" ? true : o.status === filter;
    return matchSearch && matchFilter;
  });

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

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
          <div className="bg-white p-4 rounded-2xl border"><p className="text-xs text-gray-500">Total Order</p><p className="text-2xl font-bold">{totalOrders}</p></div>
          <div className="bg-white p-4 rounded-2xl border"><p className="text-xs text-gray-500">Omset Paid</p><p className="text-2xl font-bold">Rp {totalRevenue}</p></div>
          <div className="bg-white p-4 rounded-2xl border"><p className="text-xs text-gray-500">Paid</p><p className="text-2xl font-bold text-green-600">{totalPaid}</p></div>
          <div className="bg-white p-4 rounded-2xl border"><p className="text-xs text-gray-500">Pending</p><p className="text-2xl font-bold text-orange-600">{totalPending}</p></div>
        </div>

        <div className="bg-white p-4 rounded-2xl border mt-4">
          <p className="font-semibold text-sm">Tambah Order Manual (Transfer WA)</p>
          <div className="flex flex-col sm:flex-row gap-2 mt-3">
            <input className="flex-1 px-3 py-2 border rounded-lg" placeholder="Email pembeli, contoh: andi@gmail.com" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
            <select className="px-3 py-2 border rounded-lg" value={newPackage} onChange={(e) => setNewPackage(e.target.value)}>
              <option value="pro">PRO - Rp 99000</option>
              <option value="superpro">SUPERPRO - Rp 199000</option>
              <option value="free">FREE</option>
            </select>
            <button onClick={addOrder} className="px-4 py-2 bg-[#7A1F2B] text-white rounded-lg font-semibold">Tambah</button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 mt-4">
          <input className="flex-1 px-3 py-2 border rounded-lg bg-white" placeholder="Cari email..." value={search} onChange={(e) => setSearch(e.target.value)} />
          <div className="flex gap-2">
            <button onClick={() => setFilter("all")} className={filter === "all" ? "px-3 py-2 bg-black text-white rounded-lg text-sm" : "px-3 py-2 bg-white border rounded-lg text-sm"}>Semua</button>
            <button onClick={() => setFilter("paid")} className={filter === "paid" ? "px-3 py-2 bg-black text-white rounded-lg text-sm" : "px-3 py-2 bg-white border rounded-lg text-sm"}>Paid</button>
            <button onClick={() => setFilter("pending")} className={filter === "pending" ? "px-3 py-2 bg-black text-white rounded-lg text-sm" : "px-3 py-2 bg-white border rounded-lg text-sm"}>Pending</button>
          </div>
        </div>

        <div className="mt-4 bg-white rounded-2xl border overflow-hidden">
          <div className="px-4 py-3 font-semibold border-b">Order Terbaru - {filtered.length} order</div>
          {filtered.length === 0 ? (
            <p className="p-4 text-gray-500 text-sm">Tidak ada order yang cocok.</p>
          ) : (
            <div>
              {filtered.map((o) => (
                <div key={o.id} className="p-4 border-b">
                  <p className="font-bold">{o.user_email}</p>
                  <p className="text-sm text-gray-500">Paket: {o.package} - Rp {o.amount} - {o.created_at}</p>
                  <p className="text-sm mt-1">Status: {o.status} | Email: {o.email_status}</p>
                  <div className="flex flex-wrap gap-2 mt-3">
                    {o.status === "pending" && <button onClick={() => approve(o.id)} className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-sm font-semibold">Setujui Paid</button>}
                    <button onClick={() => markEmail(o.id)} className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm">Email Terkirim</button>
                    <button onClick={() => setFree(o.id)} className="px-3 py-1.5 bg-white border rounded-lg text-sm">Jadikan FREE</button>
                    <button onClick={() => removeOrder(o.id)} className="px-3 py-1.5 bg-white border text-red-600 rounded-lg text-sm">Hapus</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
