export async function onRequestPost({ request, env }: any) {
  const { email, password } = await request.json();
  const ADMIN_EMAIL = "admin@kartubisnisku.my.id";
  const ADMIN_PASSWORD = "admin123";
  if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
    return new Response(JSON.stringify({ ok: true, role: "admin", email }), { headers: { "Content-Type": "application/json" } });
  }
  return new Response(JSON.stringify({ ok: false, message: "Email / password salah" }), { status: 401, headers: { "Content-Type": "application/json" } });
}
