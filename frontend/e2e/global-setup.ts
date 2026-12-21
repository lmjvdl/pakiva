/** Signs the panel's superuser in once (the API throttles sign-ins) so every worker reuses the token. Skipped when no backend is configured. */
export default async function globalSetup(): Promise<void> {
  const api = process.env.E2E_API;
  if (!api) return;
  const response = await fetch(`${api}/admin/auth/login/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: process.env.E2E_ADMIN_USER ?? "javad", password: process.env.E2E_ADMIN_PASSWORD ?? "e2e-pass-1234" }),
  });
  const body = (await response.json()) as { data: { access: string } | null };
  if (!body.data) throw new Error(`E2E admin login failed with HTTP ${response.status}`);
  process.env.E2E_ADMIN_TOKEN = body.data.access;
}
