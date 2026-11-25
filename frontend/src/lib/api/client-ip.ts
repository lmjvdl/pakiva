/** Forward the real client IP (set by the reverse proxy) to the backend for throttling and lockouts. */
export function clientIpHeaders(request: Request): Record<string, string> {
  const ip = request.headers.get("x-real-ip");
  return ip ? { "X-Real-IP": ip } : {};
}
