import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";

export const Route = createFileRoute("/admin-master")({
  head: () => ({
    meta: [{ title: "Admin Master Key - KartuBisnisKu" }, { name: "robots", content: "noindex" }],
  }),
  component: MasterPage,
});

type User = {
  id: string;
  name: string;
  email: string;
  business: string;
  cardLink: string;
  tier: string;
  expiresAt: string;
  warnings: number;
  cardStatus: string;
};

function MasterPage() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [checked, setChecked] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<User | null>(null);
  const [note, setNote] = useState("");
  const [users, setUsers] = useState<User[]>([
    { id: "u1", name: "Budi Santoso", email: "budi.test@gmail.com", business: "Budi Fotokopi", cardLink: "kartubisnisku.my.id/budi", tier: "pro", expiresAt: "2027-05-11", warnings: 0, cardStatus: "active" },
    { id: "u2", name: "Sari Dewi", email: "sari.test@gmail.com", business: "Sari Salon", cardLink: "kartubisnisku.my.id/sari", tier: "superpro", expiresAt: "2027-05-11", warnings: 1, cardStatus: "active" },
    { id: "u3", name: "Bambang Nakal", email: "bambang@gmail.com", business: "Judi Online Gacor", cardLink: "kartubisnisku.my.id/bambang", tier: "pro", expiresAt: "2027-05-11", warnings: 3, cardStatus: "frozen" },
  ]);

  useEffect(() => {
    if (typeof window !== "undefined" && localStorage.getItem("kb_admin") === "1") setIsAdmin(true);
    setChecked(true);
  }, []);

  function login() {
    if (email.trim() === "admin@kartubisnisku.my.id" && password === "admin123") {
      localStorage.setItem("kb_admin", "1");
      setIsAdmin(true);
    } else {
      setError("Email atau password admin salah.");
    }
  }

  if (!checked) return <p className="p-4 text-sm">Memuat...</p>;

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-muted/40">
        <SiteHeader showCta={false} />
        <main className="mx-auto max-w-md px-4 pt-10">
          <div className="bg-white p-6 rounded-2xl border">
            <h1 className="text-xl font-bold">Admin - Master Key</h1>
            <p className="text-sm text-gray-500 mt-1">1 kunci buka semua akun.</p>
            <input className="w-full mt-4 px-3 py-2 border rounded-lg" placeholder="Email admin" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input className="w-full mt-3 px-3 py-2 border rounded-lg" placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            {error && <p className="text-red-600 text-sm mt-3">{error}</p>}
            <button onClick={login} className="w-full mt-4 py-2.5 bg-[#7A1F2B] text-white rounded-lg font-semibold">Masuk</button>
          </div>
        </main>
      </div>
    );
  }

  if (selected) {
    return (
      <div className="min-h-screen bg-muted/40">
        <div className="bg-red-600 text-white px-4 py-3 text-center">
          <p className="font-bold">MODE MASTER KEY AKTIF</p>
          <p className="text-sm">Membuka akun: {selected.name} ({selected.email})</p>
          <button onClick={() => setSelected(null)} className="mt-2 px-4 py-2 bg-white text-red-600 rounded-lg font-bold text-sm">Tutup - Kembali ke Admin</button>
        </div>
        <main className="mx-auto max-w-2xl px-4 pt-6">
          <div className="bg-white p-6 rounded-2xl border">
            <p className="text-2xl font-bold">{selected.name}</p>
            <p className="text-gray-500">{selected.business}</p>
            <p className="text-sm text-blue-600">{selected.cardLink}</p>
            <p className="text-sm mt-3">Tier: {selected.tier} | Aktif Sampai: {selected.expiresAt}</p>
            <p className="text-sm">Peringatan: {selected.warnings}x | Kartu: {selected.cardStatus}</p>
            <div className="mt-4 border rounded-xl p-4 bg-gray-50">
              <p className="font-bold">Preview Kartu</p>
              <p className="text-xl font-bold mt-2">{selected.name}</p>
              <p>{selected.business}</p>
              <p className="text-sm text-blue-600">{selected.cardLink}</p>
            </div>
            <button onClick={() => setSelected(null)} className="mt-4 px-4 py-2 bg-black text-white rounded-lg text-sm font-bold">Kembali ke Admin</button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/40">
      <SiteHeader showCta={false} />
      <main className="mx-auto max-w-5xl px-4 pb-16 pt-6">
        <h1 className="text-2xl font-bold">Master Key - Buka Akun Semua Pengguna</h1>
        <p className="text-sm text-gray-500 mt-1">Logika Hotel: 1 kunci buka semua kamar.</p>
        <input className="w-full mt-4 px-3 py-2 border rounded-lg bg-white" placeholder="Alasan buka akun..." value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="mt-4 bg-white rounded-2xl border overflow-hidden">
          {users.map((u) => (
            <div key={u.id} className="p-4 border-b">
              <p className="font-bold">{u.name} - {u.tier}</p>
              <p className="text-sm text-gray-500">{u.email} | {u.business} | {u.cardLink}</p>
              <p className="text-sm">Kartu: {u.cardStatus} | Peringatan: {u.warnings}x</p>
              <button onClick={() => setSelected(u)} className="mt-3 px-4 py-2 bg-black text-white rounded-lg text-sm font-bold">Buka Akun (Master Key)</button>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
