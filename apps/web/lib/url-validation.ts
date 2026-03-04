import { URL } from "node:url";

const BLOCKED_RANGES = [
  /^127\./, // loopback
  /^10\./, // class A private
  /^172\.(1[6-9]|2\d|3[01])\./, // class B private
  /^192\.168\./, // class C private
  /^169\.254\./, // link-local
  /^0\./, // current network
  /^100\.(6[4-9]|[7-9]\d|1[0-2]\d)\./, // shared address space
];

const BLOCKED_HOSTS = ["localhost", "0.0.0.0", "[::]", "[::1]"];

export function isPublicUrl(input: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    return false;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return false;
  }

  const hostname = parsed.hostname.toLowerCase();

  if (BLOCKED_HOSTS.includes(hostname)) return false;

  for (const re of BLOCKED_RANGES) {
    if (re.test(hostname)) return false;
  }

  // block raw IPv6 loopback / private
  if (hostname.startsWith("[")) return false;

  return true;
}
