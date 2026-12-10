export async function onRequestGet({ env }: any) {
  try {
    const { results } = await env.DB.prepare("SELECT id, user_email, package, amount, status, email_status, created_at FROM orders ORDER BY created_at DESC LIMIT 100").all();
    return new Response(JSON.stringify({ ok: true, orders: results }), { headers: { "Content-Type": "application/json" } });
  } catch (e: any) {
    return new Response(JSON.stringify({ ok: false, message: e.message }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
}
