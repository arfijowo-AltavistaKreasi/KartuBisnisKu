import {
  getCloudflareAccessLoginUrl,
  handleCustomAdminAuthRoute,
  verifyCloudflareAccess,
  type AdminAccessEnvironment,
} from "./admin-access";
import { ensureAdminAccounts, handleAdminApiRequest, type AdminD1Environment } from "./admin-d1";
import { ensureSchema } from "./schema.server";

const ADMIN_PAGES = new Set(["/admin", "/dashboard", "/master"]);
const ADMIN_API_PATH = /^\/(?:dashboard|master)\/api\/.+$/;

export async function handleAdminWorkerRequest(
  request: Request,
  workerEnvironment?: unknown,
): Promise<Response | null> {
  const url = new URL(request.url);
  const environment = await resolveAdminEnvironment(workerEnvironment);
  if (environment.DB) {
    await ensureSchema(environment.DB);
    await ensureAdminAccounts(environment.DB);
  }
  const isAdminApi = ADMIN_API_PATH.test(url.pathname);
  const pathname = url.pathname.replace(/\/+$/, "") || "/";
  const isAdminEntry = pathname === "/admin" || pathname.startsWith("/admin/");
  const isAdminPage = ADMIN_PAGES.has(pathname) || isAdminEntry;

  if (!isAdminApi && !isAdminPage) return null;

  const authResponse = await handleCustomAdminAuthRoute(request, environment);
  if (authResponse) return authResponse;

  const identity = await verifyCloudflareAccess(request, environment);
  if (!identity) {
    if (isAdminPage) {
      const loginUrl = getCloudflareAccessLoginUrl(request, environment);
      if (loginUrl) {
        return new Response(null, {
          status: 302,
          headers: {
            "Cache-Control": "private, no-store",
            Location: loginUrl,
          },
        });
      }
    }

    if (isAdminApi) {
      // The dashboard needs a clear next step, not only an error: send the login page back.
      const loginUrl = `/admin/login?redirect=${encodeURIComponent(url.pathname + url.search)}`;
      return Response.json(
        { error: "Akses Ditolak - Login Admin Diperlukan.", loginUrl },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      );
    }
    return htmlResponse(
      "Akses Ditolak - Login Admin Diperlukan",
      "Silakan masuk melalui halaman login menggunakan akun admin.",
      403,
    );
  }

  if (isAdminApi) {
    return handleAdminApiRequest(request, environment, identity.email);
  }
  return null;
}

async function resolveAdminEnvironment(
  value: unknown,
): Promise<AdminAccessEnvironment & AdminD1Environment> {
  const passed =
    typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
  const procEnv =
    typeof process !== "undefined" && typeof process.env === "object" && process.env !== null
      ? (process.env as Record<string, unknown>)
      : {};

  let cfRuntimeEnv: Record<string, unknown> = {};
  try {
    const modName = "cloudflare:workers";
    const cfWorkers = await import(/* @vite-ignore */ modName);
    if (cfWorkers && typeof cfWorkers.env === "object" && cfWorkers.env !== null) {
      cfRuntimeEnv = cfWorkers.env as Record<string, unknown>;
    }
  } catch {
    // Abaikan jika berjalan di luar runtime Cloudflare Workers
  }

  return {
    ...procEnv,
    ...passed,
    ...cfRuntimeEnv,
  } as AdminAccessEnvironment & AdminD1Environment;
}

function htmlResponse(title: string, message: string, status: number): Response {
  return new Response(
    `<!doctype html>
<html lang="id">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title}</title>
  </head>
  <body>
    <main>
      <h1>${title}</h1>
      <p>${message}</p>
    </main>
  </body>
</html>`,
    {
      status,
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Type": "text/html; charset=utf-8",
      },
    },
  );
}
