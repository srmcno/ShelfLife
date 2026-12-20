// Stripe-hosted Checkout for a single, one-time web license.
// Deploy with --no-verify-jwt. Auth validates each checkout bearer token.
// The separate webhook route authenticates the untouched request with Stripe.
import Stripe from "npm:stripe@23.4.0";

const origin = "https://shelflife-game.vercel.app";
const base = Deno.env.get("SUPABASE_URL")!;
const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const restricted = Deno.env.get("SHELF_STRIPE_KEY") || "";
const signing = Deno.env.get("SHELF_STRIPE_WEBHOOK") || "";
const priceId = Deno.env.get("SHELF_STRIPE_PRICE") || "";
const cors = {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
const reply = (body: object, status = 200) =>
  Response.json(body, { status, headers: cors });
const ready = restricted.startsWith("rk_live_") &&
  signing.startsWith("whsec_") && /^price_[a-zA-Z0-9]+$/.test(priceId);
const stripe = ready
  ? new Stripe(restricted, {
    httpClient: Stripe.createFetchHttpClient(),
    maxNetworkRetries: 1,
  })
  : null;

async function rpc(name: string, args: object, token = secret) {
  const result = await fetch(base + "/rest/v1/rpc/" + name, {
    method: "POST",
    headers: {
      apikey: secret,
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });
  if (!result.ok) throw new Error("Could not confirm order");
  return result.json();
}

async function webhook(req: Request, api: Stripe) {
  let event: Stripe.Event;
  try {
    event = await api.webhooks.constructEventAsync(
      await req.text(),
      req.headers.get("stripe-signature") || "",
      signing,
      300,
      Stripe.createSubtleCryptoProvider(),
    );
  } catch {
    return reply({ error: "invalid_signature" }, 400);
  }
  if (!event.livemode) return reply({ ignored: true });
  let sessionId: string;
  let revoke = false;
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
    case "checkout.session.async_payment_failed":
    case "checkout.session.expired":
      sessionId = event.data.object.id;
      break;
    case "charge.refunded":
    case "charge.dispute.created": {
      const pi = event.data.object.payment_intent;
      if (typeof pi !== "string") return reply({ ignored: true });
      const match =
        (await api.checkout.sessions.list({ payment_intent: pi, limit: 1 }))
          .data[0];
      if (!match) return reply({ ignored: true });
      sessionId = match.id;
      revoke = true;
      break;
    }
    default:
      return reply({ ignored: true });
  }
  const s = await api.checkout.sessions.retrieve(sessionId, {
    expand: ["line_items"],
  });
  if (s.metadata?.product !== "shelf_cosmetics_v1") {
    return reply({ ignored: true });
  }
  const lines = s.line_items, line = lines?.data[0], price = line?.price;
  if (
    !s.livemode || s.mode !== "payment" || !s.client_reference_id ||
    s.currency !== "usd" ||
    !price || line.quantity !== 1 || lines?.has_more ||
    lines?.data.length !== 1 ||
    s.amount_subtotal !== price.unit_amount || price.id !== s.metadata.price ||
    !s.amount_total || s.amount_total < s.amount_subtotal!
  ) throw new Error("Invalid receipt");
  const paid = s.status === "complete" && s.payment_status === "paid";
  const status = revoke ? "revoked" : paid ? "paid" : s.status === "expired" ||
      event.type === "checkout.session.async_payment_failed"
    ? "failed"
    : "processing";
  await rpc("shelf_receipt", {
    p_order: s.client_reference_id,
    p_session: s.id,
    p_price: price.id,
    p_cents: s.amount_subtotal,
    p_payment: s.payment_intent,
    p_status: status,
  });
  return reply({ received: true });
}

export async function store(req: Request) {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return reply({ error: "method" }, 405);
  const route = new URL(req.url).pathname.split("/").at(-1);
  try {
    if (route === "webhook") {
      return stripe
        ? await webhook(req, stripe)
        : reply({ error: "unavailable" }, 503);
    }
    if (
      !["quote", "checkout"].includes(route || "") ||
      req.headers.get("origin") !== origin
    ) return reply({ error: "unavailable" }, 403);
    if (!stripe) {
      return reply({ available: false }, route === "quote" ? 200 : 503);
    }
    const auth = req.headers.get("authorization");
    if (!auth?.startsWith("Bearer ")) return reply({ error: "login" }, 401);
    const user = await fetch(base + "/auth/v1/user", {
      headers: { apikey: secret, Authorization: auth },
    });
    if (!user.ok) {
      return reply({ error: "login" }, user.status >= 500 ? 503 : 401);
    }
    const player = await user.json();
    if (player.is_anonymous || !player.email_confirmed_at || !player.id) {
      return reply({ error: "verify_email" }, 403);
    }
    const access = await rpc("shelf_access", {}, auth.slice(7));
    if (access !== "free") return reply({ available: false, access });
    const price = await stripe.prices.retrieve(priceId);
    if (
      !price.active || !price.livemode || price.currency !== "usd" ||
      price.type !== "one_time" ||
      !price.unit_amount || price.metadata.shelf_product !== "cosmetics_v1"
    ) return reply({ available: false });
    if (route === "quote") {
      return reply({
        available: true,
        cents: price.unit_amount,
        price: price.id,
      });
    }
    const consent = await req.json();
    if (consent.price !== price.id || consent.cents !== price.unit_amount) {
      return reply({ error: "price_changed" }, 409);
    }
    const { order, session, expires } = await rpc("shelf_checkout", {
      p_player: player.id,
      p_price: price.id,
      p_cents: price.unit_amount,
    });
    // The identifier and all parameters must stay identical across retries.
    const suffix = order.replaceAll("-", "").slice(0, 8).replace(
      /[0-9]/g,
      (n: string) => String.fromCharCode(103 + Number(n)),
    );
    const checkout = session
      ? await stripe.checkout.sessions.retrieve(session)
      : await stripe.checkout.sessions.create({
        integration_identifier: "shelflife_" + suffix,
        mode: "payment",
        line_items: [{ price: price.id, quantity: 1 }],
        client_reference_id: order,
        expires_at: expires,
        metadata: { product: "shelf_cosmetics_v1", price: price.id },
        adaptive_pricing: { enabled: false },
        success_url: origin + "/?store=return",
        cancel_url: origin + "/?store=cancel",
      }, { idempotencyKey: "shelflife-" + order });
    if (
      checkout.status !== "open" || !checkout.url ||
      checkout.amount_subtotal !== price.unit_amount
    ) return reply({ error: "check_access" }, 409);
    const bound = await rpc("shelf_receipt", {
      p_order: order,
      p_session: checkout.id,
      p_price: price.id,
      p_cents: price.unit_amount,
      p_payment: null,
      p_status: "open",
    });
    return bound
      ? reply({ url: checkout.url })
      : reply({ error: "account_changed" }, 409);
  } catch {
    return reply({ error: "store_unavailable" }, 503);
  }
}
