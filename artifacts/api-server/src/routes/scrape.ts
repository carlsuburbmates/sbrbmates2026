import { Router, type IRouter } from "express";
import * as cheerio from "cheerio";
import { ScrapeUrlBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/scrape", async (req, res) => {
  const parsed = ScrapeUrlBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "url is required and must be a valid URI" });
    return;
  }

  const { url } = parsed.data;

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

  const title =
    getOg("og:title") ?? $("title").first().text().trim() ?? null;

  const description = getOg("og:description") ?? getOg("description") ?? null;

  const image = getOg("og:image") ?? null;

  res.json({
    title: title || null,
    description: description || null,
    image: image || null,
  });
});

export default router;
