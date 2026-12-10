import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";

export const Route = createFileRoute("/admin/master")({
  head: () => ({
    meta: [
      { title: "Admin Master Key - KartuBisnisKu" },
      { name: "description", content: "Master Key buka akun semua pengguna." },
      { name: "robots", content: "noindex" },
    ],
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
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [selected, setSelected] = useState<User | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [users, setUsers] = useState<User[]>([
    { id: "u1", name: "Budi Santoso", email: "budi.test@gmail.com", business: "Budi Fotokopi", cardLink: "kartubisnisku.my.id/budi", tier: "pro", expiresAt: "2027-05-11", warnings: 0, cardStatus: "active" },
    { id: "u2", name: "Sari Dewi", email: "sari.test@gmail.com", business: "Sari Salon", cardLink: "kartubisnisku.my.id/sari", tier: "superpro", expiresAt: "2027-05-11", warnings: 1, cardStatus: "active" },
    { id: "u3", name: "Bambang Nakal", email: "bambang@gmail.com", business: "Judi Online Gacor", cardLink: "kartubisnisku.my.id/bambang", tier: "pro", expiresAt: "2027-05-11", warnings: 3, cardStatus: "frozen" },
    { id: "u4", name: "Tejo Prasetyo", email: "tejo.test@gmail.com", business: "Tejo Bengkel Las", cardLink: "kartubisnisku.my.id/tejo", tier: "superpro", expiresAt: "2026-05-20", warnings: 0, cardStatus: "active" },
    { id: "u5", name: "Andi Free", email: "andi.free@gmail.com", business: "Andi Pulsa", cardLink: "kartubisnisku.my.id/andi", tier: "free", expiresAt: "-", warnings: 0, cardStatus: "active" },
  ]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (localStorage.getItem("kb_admin") === "1") setIsAdmin(true);
      const saved = localStorage.getItem("kb_master_logs");
      if (saved) {
        try { setLogs(JSON.parse(saved)); } catch { setLogs([]); }
      }
    }
    setChecked(true);
  }, []);

  function saveLogs(next: string[]) {
    setLogs(next);
    if (typeof window !== "undefined") localStorage.setItem("kb_master_logs", JSON.stringify(next));
  }

  function login() {
    if (email.trim() === "admin@kartubisnisku.my.id" && password === "admin123") {
      localStorage.setItem("kb_admin", "1");
      setIsAdmin(true);
    } else {
      setError("Email atau password admin salah.");
    }
  }

  function openAsUser(u: User) {
    const next = [new Date().toLocaleString() + " - MASTER KEY: Admin membuka akun " + u.name + " (" + u.email + ") - Alasan: " + (note || "cek akun"), ...logs];
    saveLogs(next);
    setSelected(u);
  }

  function closeMaster() {
    if (selected) {
      const next = [new Date().toLocaleString() + " - MASTER KEY: Admin menutup akun " + selected.name, ...logs];
      saveLogs(next);
    }
    setSelected(null);
  }

  function warnUser(id: string) {
    setUsers(users.map((u) => {
      if (u.id !== id) return u;
      const w = u.warnings + 1;
      return { ...u, warnings: w, cardStatus: w >= 3 ? "frozen" : "warning" };
    }));
  }

  function freezeUser(id: string) {
    setUsers(users.map((u) => (u.id === id ? { ...u, cardStatus: "frozen" } : u)));
  }

  function unfreezeUser(id: string) {
    setUsers(users.map((u) => (u.id === id ? { ...u, cardStatus: "active", warnings: 0 } : u)));
  }

  if (!checked) return <p className="p-4 text-sm">Memuat...</p>;

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-muted/40">
        <SiteHeader showCta={false} />
        <main className="mx-auto max-w-md px-4 pt-10">
          <div className="bg-white p-6 rounded-2xl border shadow-sm">
            <h1 className="text-xl font-bold">Admin - Master Key</h1>
            <p className="text-sm text-gray-500 mt-1">1 kunci buka semua akun. Semua pembukaan dicatat.</p>
            <input className="w-full mt-4 px-3 py-2 border rounded-lg" placeholder="Email admin" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input className="w-full mt-3 px-3 py-2 border rounded-lg" placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            {error && <p className="text-red-600 text-sm mt-3">{error}</p>}
            <button onClick={login} className="w-full mt-4 py-2.5 bg-[#7A1F2B] text-white rounded-lg font-semibold">Masuk</button>
            <p className="text-xs text-gray-400 mt-3 text-center">Demo: admin@kartubisnisku.my.id / admin123</p>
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
          <p className="text-sm">Membuka akun: {selected.name} ({selected.email}) - Bukan akun Anda!</p>
          <button onClick={closeMaster} className="mt-2 px-4 py-2 bg-white text-red-600 rounded-lg font-bold text-sm">Tutup - Kembali ke Admin</button>
        </div>
        <main className="mx-auto max-w-2xl px-4 pt-6 pb-16">
          <div className="bg-white p-6 rounded-2xl border">
            <p className="text-2xl font-bold">{selected.name}</p>
            <p className="text-gray-500">{selected.business}</p>
            <p className="text-sm text-blue-600">{selected.cardLink}</p>
            <p className="text-sm mt-3">Tier: {selected.tier} | Aktif Sampai: {selected.expiresAt}</p>
            <p className="text-sm">Peringatan: {selected.warnings}x | Kartu: {selected.cardStatus}</p>
            <div className="mt-4 border rounded-xl p-4 bg-gray-50">
              <p className="font-bold">Preview Kartu (Seperti dilihat orang lain)</p>
              <p className="text-xl font-bold mt-2">{selected.name}</p>
              <p>{selected.business}</p>
              <p className="text-sm text-blue-600">{selected.cardLink}</p>
              <p className="text-xs text-gray-400 mt-2">Admin cek di sini kalau ada laporan konten terlarang.</p>
            </div>
            <div className="flex flex-wrap gap-2 mt-4">
              <button onClick={() => warnUser(selected.id)} className="px-3 py-2 bg-orange-500 text-white rounded-lg text-sm">Peringatan +1</button>
              <button onClick={() => freezeUser(selected.id)} className="px-3 py-2 bg-yellow-500 text-white rounded-lg text-sm">Freeze Kartu</button>
              <button onClick={() => unfreezeUser(selected.id)} className="px-3 py-2 bg-green-600 text-white rounded-lg text-sm">Buka Freeze</button>
              <button onClick={closeMaster} className="px-3 py-2 bg-black text-white rounded-lg text-sm font-bold">Kembali ke Admin</button>
            </div>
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
          <h1 className="text-2xl font-bold">Master Key - Buka Akun Semua Pengguna</h1>
          <a href="/admin/dashboard" className="px-4 py-2 border rounded-lg bg-white text-sm">Ke Dashboard</a>
        </div>
        <p className="text-sm text-gray-500 mt-1">Logika Hotel: 1 kunci buka semua kamar. Semua pembukaan tercatat di Log.</p>
        <input className="w-full mt-4 px-3 py-2 border rounded-lg bg-white" placeholder="Alasan buka akun, contoh: Cek laporan judi / Bantu user lupa password" value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="mt-4 bg-white rounded-2xl border overflow-hidden">
          <div className="px-4 py-3 font-semibold border-b">Daftar Pengguna - {users.length} orang</div>
          {users.map((u) => (
            <div key={u.id} className="p-4 border-b">
              <p className="font-bold">{u.name} - {u.tier.toUpperCase()}</p>
              <p className="text-sm text-gray-500">{u.email} | {u.business} | {u.cardLink}</p>
              <p className="text-sm mt-1">Aktif Sampai: {u.expiresAt} | Peringatan: {u.warnings}x | Kartu: {u.cardStatus}</p>
              <button onClick={() => openAsUser(u)} className="mt-3 px-4 py-2 bg-black text-white rounded-lg text-sm font-bold">Buka Akun (Master Key)</button>
            </div>
          ))}
        </div>
        <div className="mt-4 bg-white rounded-2xl border p-4">
          <p className="font-semibold">Log Master Key (CCTV Hotel)</p>
          {logs.length === 0 ? <p className="text-sm text-gray-500 mt-2">Belum ada pembukaan akun.</p> : logs.map((l, i) => (
            <p key={i} className="text-sm mt-1 border-b py-1">{l}</p>
          ))}
        </div>
      </main>
    </div>
  );
        }
