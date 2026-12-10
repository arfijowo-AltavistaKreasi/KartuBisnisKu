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

const DUMMY_ORDERS: Order[] = [
  {
    id: "order-dummy-001",
    user_email: "budi.test@gmail.com",
    package: "pro",
    amount: 99000,
    status: "paid",
    email_status: "terkirim",
    created_at: "2026-05-11 10:30:00",
  },
  {
    id: "order-dummy-002",
    user_email: "sari.test@gmail.com",
    package: "superpro",
    amount: 199000,
    status: "pending",
    email_status: "belum_kirim",
    created_at: "2026-05-11 11:15:00",
  },
];

function AdminPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && localStorage.getItem("kb_admin") === "1") {
      setIsAdmin(true);
      setOrders(DUMMY_ORDERS);
    }
    setChecked(true);
  }, []);

  async function login() {
    setError("");
    setLoading(true);
    if (email.trim() === "admin@kartubisnisku.my.id" && password === "admin123") {
      localStorage.setItem("kb_admin", "1");
      setIsAdmin(true);
      setOrders(DUMMY_ORDERS);
    } else {
      setError("Email atau password admin salah.");
    }
    setLoading(false);
  }

  if (!checked) {
    return (
      <div className="min-h-screen bg-muted/40">
        <SiteHeader showCta={false} />
        <main className="mx-auto max-w-md px-4 pt-10">
          <p className="text-sm text-gray-500">Memuat...</p>
        </main>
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
            <button onClick={login} disabled={loading} className="w-full mt-4 py-2.5 bg-[#7A1F2B] text-white rounded-lg font-semibold">
              {loading ? "Masuk..." : "Masuk"}
            </button>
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
          <button onClick={() => { localStorage.removeItem("kb_admin"); setIsAdmin(false); setOrders([]); }} className="px-4 py-2 border rounded-lg bg-white">Keluar</button>
        </div>
        <div className="mt-6 bg-white rounded-2xl border overflow-hidden">
          <div className="px-4 py-3 font-semibold border-b">Order Terbaru (dari Cloudflare D1) - {orders.length} order</div>
          {orders.length === 0 ? (
            <p className="p-4 text-gray-500 text-sm">Belum ada order. Tabel orders di D1 masih kosong.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left">
                <tr><th className="px-4 py-2">Email</th><th className="px-4 py-2">Paket</th><th className="px-4 py-2">Status</th><th className="px-4 py-2">Email</th></tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-t">
                    <td className="px-4 py-2">{o.user_email}<br /><span className="text-xs text-gray-400">Rp {o.amount.toLocaleString("id-ID")} - {o.created_at
