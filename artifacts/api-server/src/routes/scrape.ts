import { Router, type IRouter } from "express";
import * as cheerio from "cheerio";
import { ScrapeUrlBody } from "@workspace/api-zod";

const router: IRouter = Router();

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
  "::1",
]);

const PRIVATE_IP_RE =
  /^(10\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|169\.254\.|fc00:|fe80:)/i;

function isSafeUrl(rawUrl: string): { safe: boolean; reason?: string } {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { safe: false, reason: "Invalid URL" };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { safe: false, reason: "Only http and https URLs are allowed" };
  }

  const hostname = parsed.hostname.toLowerCase();

  if (BLOCKED_HOSTNAMES.has(hostname)) {
    return { safe: false, reason: "URL hostname is not allowed" };
  }

  if (PRIVATE_IP_RE.test(hostname)) {
    return { safe: false, reason: "Private/internal IP addresses are not allowed" };
  }

  // Block AWS metadata endpoint
  if (hostname === "169.254.169.254" || hostname === "metadata.google.internal") {
    return { safe: false, reason: "Cloud metadata endpoints are not allowed" };
  }

  return { safe: true };
}

router.post("/scrape", async (req, res) => {
  const parsed = ScrapeUrlBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "url is required and must be a valid URI" });
    return;
  }

  const { url } = parsed.data;

  const safety = isSafeUrl(url);
  if (!safety.safe) {
    res.status(422).json({ error: safety.reason ?? "URL is not allowed" });
    return;
  }

  let html: string;
  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; Suburbmates-Scraper/1.0; +https://suburbmates.com)",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      res
        .status(422)
        .json({ error: `Failed to fetch URL: HTTP ${response.status}` });
      return;
    }

    html = await response.text();
  } catch (fetchErr) {
    req.log.warn({ fetchErr, url }, "Failed to fetch URL for scraping");
    res.status(422).json({ error: "Could not fetch the provided URL" });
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
