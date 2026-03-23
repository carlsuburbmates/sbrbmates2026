import { Router, type IRouter } from "express";
import * as cheerio from "cheerio";
import dns from "node:dns/promises";
import { ScrapeUrlBody } from "@workspace/api-zod";

const router: IRouter = Router();

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
  "::1",
  "metadata.google.internal",
]);

const PRIVATE_IP_RE =
  /^(10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|192\.168\.\d+\.\d+|169\.254\.\d+\.\d+|127\.\d+\.\d+\.\d+|0\.0\.0\.0|::1$|fc[0-9a-f]{2}:|fe[89ab][0-9a-f]:)/i;

function isHostnameSafe(hostname: string): { safe: boolean; reason?: string } {
  const h = hostname.toLowerCase();
  if (BLOCKED_HOSTNAMES.has(h)) {
    return { safe: false, reason: "Blocked hostname" };
  }
  if (PRIVATE_IP_RE.test(h)) {
    return { safe: false, reason: "Private or loopback IP address" };
  }
  return { safe: true };
}

async function isUrlSafe(rawUrl: string): Promise<{ safe: boolean; reason?: string }> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { safe: false, reason: "Invalid URL" };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { safe: false, reason: "Only http and https URLs are allowed" };
  }

  const hostnameCheck = isHostnameSafe(parsed.hostname);
  if (!hostnameCheck.safe) return hostnameCheck;

  try {
    const { address } = await dns.lookup(parsed.hostname, { family: 4 });
    const ipCheck = isHostnameSafe(address);
    if (!ipCheck.safe) {
      return { safe: false, reason: `Hostname resolves to a blocked IP: ${address}` };
    }
  } catch {
    return { safe: false, reason: "Could not resolve hostname" };
  }

  return { safe: true };
}

const MAX_REDIRECTS = 5;

async function safeFetch(url: string, redirectsLeft = MAX_REDIRECTS): Promise<Response> {
  const urlCheck = await isUrlSafe(url);
  if (!urlCheck.safe) {
    throw new Error(`SSRF: ${urlCheck.reason}`);
  }

  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; Suburbmates-Scraper/1.0; +https://suburbmates.com)",
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    },
    signal: AbortSignal.timeout(10_000),
    redirect: "manual",
  });

  if (response.status >= 301 && response.status <= 308) {
    const location = response.headers.get("location");
    if (!location) {
      throw new Error("Redirect without Location header");
    }
    if (redirectsLeft <= 0) {
      throw new Error("Too many redirects");
    }
    const redirectUrl = new URL(location, url).href;
    return safeFetch(redirectUrl, redirectsLeft - 1);
  }

  return response;
}

router.post("/scrape", async (req, res) => {
  const parsed = ScrapeUrlBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "url is required and must be a valid URI" });
    return;
  }

  const { url } = parsed.data;

  let html: string;
  try {
    const response = await safeFetch(url);

    if (!response.ok) {
      res.status(422).json({ error: `Failed to fetch URL: HTTP ${response.status}` });
      return;
    }

    html = await response.text();
  } catch (fetchErr) {
    const msg = fetchErr instanceof Error ? fetchErr.message : "Unknown error";
    req.log.warn({ url, msg }, "safeFetch failed");
    if (msg.startsWith("SSRF:")) {
      res.status(422).json({ error: msg });
    } else {
      res.status(422).json({ error: "Could not fetch the provided URL" });
    }
    return;
  }

  const $ = cheerio.load(html);

  const getOg = (property: string): string | null =>
    $(`meta[property="${property}"]`).attr("content") ??
    $(`meta[name="${property}"]`).attr("content") ??
    null;

  const rawTitle = getOg("og:title") ?? $("title").first().text().trim();
  const title = rawTitle || null;

  const description = getOg("og:description") ?? getOg("description") ?? null;
  const image = getOg("og:image") ?? null;

  res.json({
    title: title || null,
    description: description || null,
    image: image || null,
  });
});

export default router;
