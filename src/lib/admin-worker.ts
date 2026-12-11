import { getCloudflareAccessLoginUrl, verifyCloudflareAccess } from "./admin-access";
import { handleAdminApiRequest, type AdminD1Environment } from "./admin-d1";

const ADMIN_PAGES = new Set(["/admin", "/dashboard", "/master"]);
const ADMIN_API_PATH = /^\/(?:dashboard|master)\/api\/.+$/;

export async function handleAdminWorkerRequest(
  request: Request,
  workerEnvironment: unknown,
): Promise<Response | null> {
  const url = new URL(request.url);
  const environment = toAdminEnvironment(workerEnvironment);
  const isAdminApi = ADMIN_API_PATH.test(url.pathname);
  const pathname = url.pathname.replace(/\/+$/, "") || "/";
  const isAdminEntry = pathname === "/admin" || pathname.startsWith("/admin/");
  const isAdminPage = ADMIN_PAGES.has(pathname) || isAdminEntry;

  if (!isAdminApi && !isAdminPage) return null;

  if (isLocalhost(url.hostname)) {
    if (isAdminApi) {
      return Response.json(
        { error: "Mode Dev - Aktifkan Cloudflare Access di production." },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      );
    }
    return htmlResponse(
      "Mode Dev - Aktifkan Cloudflare Access di production",
      "Akses admin hanya tersedia melalui Cloudflare Access di production.",
      200,
    );
  }

  const identity = await verifyCloudflareAccess(request, environment);
  if (!identity) {
    if (isAdminEntry) {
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
      return Response.json(
        { error: "Akses Ditolak - Login Admin Diperlukan." },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      );
    }
    return htmlResponse(
      "Akses Ditolak - Login Admin Diperlukan",
      "Silakan masuk melalui Cloudflare Access menggunakan akun admin.",
      403,
    );
  }

  if (isAdminApi) {
    return handleAdminApiRequest(request, environment, identity.email);
  }
  return null;
}

function toAdminEnvironment(value: unknown): AdminD1Environment {
  if (typeof value !== "object" || value === null) return {};
  return value as AdminD1Environment;
}

function isLocalhost(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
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
