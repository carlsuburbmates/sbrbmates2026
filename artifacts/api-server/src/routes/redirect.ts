import { Router, type IRouter } from "express";
import { getSupabase } from "../lib/supabase";

const router: IRouter = Router();

router.get("/redirect", async (req, res) => {
  let supabase;
  try {
    supabase = getSupabase();
  } catch {
    res.status(503).json({ error: "Database not configured" });
    return;
  }

  const { productId } = req.query;

  if (!productId || typeof productId !== "string") {
    res.status(400).json({ error: "productId query parameter is required" });
    return;
  }

  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(productId)) {
    res.status(400).json({ error: "productId must be a valid UUID" });
    return;
  }

  const { data: product, error } = await supabase
    .from("products")
    .select("id, external_url")
    .eq("id", productId)
    .eq("published", true)
    .single();

  if (error || !product) {
    res.status(404).json({ error: "Product not found or not published" });
    return;
  }

  let dest: URL;
  try {
    dest = new URL(product.external_url);
  } catch {
    res.status(422).json({ error: "Stored product URL is malformed" });
    return;
  }

  if (dest.protocol !== "http:" && dest.protocol !== "https:") {
    res.status(422).json({ error: "Destination URL has an unsupported scheme" });
    return;
  }

  try {
    const { error: clickError } = await supabase
      .from("outbound_clicks")
      .insert({ product_id: productId });
    if (clickError) {
      req.log.warn({ clickError, productId }, "Failed to log outbound click");
    }
  } catch (clickErr) {
    req.log.warn({ clickErr, productId }, "Unexpected error logging outbound click");
  }

  res.redirect(302, dest.href);
});

export default router;
