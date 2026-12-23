// Stripe-hosted one-time licenses. The API verifies Auth tokens and Stripe
// signatures separately. Deploy this function with --no-verify-jwt.
import Stripe from "npm:stripe@23.4.0";

// Sandbox orders belong in a separate Supabase project. No request parameter
// can select the mode or the destination for purchase or cancellation.
const base = Deno.env.get("SUPABASE_URL")!.replace(/\/+$/, "");
const production = base === "https://wsddmmsddghqxymwsgwt.supabase.co";
const sandbox = Deno.env.get("SHELF_STORE_SANDBOX") === "true";
const validMode = production ? !sandbox : sandbox &&
  /^https:\/\/(?!wsddmmsddghqxymwsgwt\.)[a-z0-9]{20}\.supabase\.co$/.test(
    base,
  );
const origin = sandbox
  ? "http://localhost:4175"
  : "https://shelflife-game.netlify.app";
const successUrl = origin + "/?store=return";
const cancelUrl = origin + "/?store=cancel";
const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const restricted = Deno.env.get("SHELF_STRIPE_KEY") || "";
const signing = Deno.env.get("SHELF_STRIPE_WEBHOOK") || "";
const catalog = [
  {
    sku: "style",
    tag: "cosmetics_v1",
    cents: 499,
    price: Deno.env.get("SHELF_STRIPE_PRICE"),
  },
  {
    sku: "founder",
    tag: "founder_v1",
    cents: 999,
    price: Deno.env.get("SHELF_STRIPE_FOUNDER_PRICE"),
  },
  {
    sku: "upgrade",
    tag: "upgrade_v1",
    cents: 500,
    price: Deno.env.get("SHELF_STRIPE_UPGRADE_PRICE"),
  },
] as const;
type Item = typeof catalog[number];
type Reservation = {
  order: string;
  session: string | null;
  expires: number;
  sku: string;
  price: string;
  cents: number;
};
type State = { access: string; eligible: string[]; processing: boolean };
const cors = {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};
const reply = (body: object, status = 200) =>
  Response.json(body, { status, headers: cors });
// Keep validating paid receipts and refunds even while prices are paused.
const stripe =
  validMode && restricted.startsWith(sandbox ? "rk_test_" : "rk_live_") &&
    signing.startsWith("whsec_")
    ? new Stripe(restricted, {
      httpClient: Stripe.createFetchHttpClient(),
      maxNetworkRetries: 1,
    })
    : null;

class AccountChanged extends Error {}
async function rpc(name: string, args: object) {
  const result = await fetch(base + "/rest/v1/rpc/" + name, {
    method: "POST",
    headers: {
      apikey: secret,
      Authorization: "Bearer " + secret,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
  });
  if (!result.ok) {
    if (name === "shelf_start_order" && result.status === 400) {
      throw new AccountChanged();
    }
    throw new Error("Could not confirm order");
  }
  return result.json();
}

async function liveOffer(api: Stripe, item: Item) {
  if (!item.price || !/^price_[A-Za-z0-9]+$/.test(item.price)) return null;
  const price = await api.prices.retrieve(item.price);
  if (
    !price.active || price.id !== item.price || price.livemode !== !sandbox ||
    price.currency !== "usd" ||
    price.type !== "one_time" || price.unit_amount !== item.cents ||
    price.metadata.shelf_product !== item.tag
  ) return null;
  return { sku: item.sku, cents: item.cents, price: price.id };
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
  if (event.livemode !== !sandbox) return reply({ ignored: true });
  let sessionId: string;
  let reversedPayment: string | undefined;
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
      reversedPayment = pi;
      break;
    }
    default:
      return reply({ ignored: true });
  }
  const s = await api.checkout.sessions.retrieve(sessionId, {
    expand: ["line_items"],
  });
  // A retired Price can still receive a refund. Match immutable order data,
  // not today's active Price ID or mutable metadata on the Price.
  const item = catalog.find((i) => s.metadata?.product === "shelf_" + i.tag);
  if (!item) return reply({ ignored: true });
  const lines = s.line_items, line = lines?.data[0], price = line?.price;
  if (
    s.livemode !== !sandbox || s.id !== sessionId || s.mode !== "payment" ||
    !s.client_reference_id ||
    s.currency !== "usd" ||
    (reversedPayment && s.payment_intent !== reversedPayment) ||
    !price || price.livemode !== !sandbox || line.quantity !== 1 ||
    lines?.has_more ||
    lines?.data.length !== 1 || price.currency !== "usd" ||
    price.type !== "one_time" ||
    s.amount_subtotal !== item.cents || price.unit_amount !== item.cents ||
    price.id !== s.metadata?.price ||
    !s.amount_total || s.amount_total < item.cents
  ) throw new Error("Invalid receipt");
  const paid = s.status === "complete" && s.payment_status === "paid";
  const status = reversedPayment
    ? "revoked"
    : paid
    ? "paid"
    : s.status === "expired" ||
        event.type === "checkout.session.async_payment_failed"
    ? "failed"
    : "processing";
  const recorded = await rpc("shelf_receipt", {
    p_order: s.client_reference_id,
    p_session: s.id,
    p_price: price.id,
    p_cents: s.amount_subtotal,
    p_payment: s.payment_intent,
    p_status: status,
  });
  // A missing purchase must surface in Stripe's delivery history for retry
  // and investigation. A post-deletion expiry or refund needs no new grant.
  if (recorded !== true && (status === "paid" || status === "processing")) {
    return reply({ error: "purchase_not_recorded" }, 503);
  }
  return reply({ received: true });
}

async function checkout(
  api: Stripe,
  player: string,
  item: Item,
  price: string,
) {
  // No second purchase while another checkout is payable. A customer can
  // switch editions after Cancel only when Stripe confirms the old session
  // can no longer be paid. Merely returning to the game never cancels an order.
  for (let attempt = 0; attempt < 2; attempt++) {
    const o: Reservation = await rpc("shelf_start_order", {
      p_player: player,
      p_sku: item.sku,
      p_price: price,
      p_cents: item.cents,
    });
    const same = o.price === price && o.sku === item.sku &&
      o.cents === item.cents;
    let session: Stripe.Checkout.Session;
    if (o.session) {
      session = await api.checkout.sessions.retrieve(o.session);
      if (session.id !== o.session || session.client_reference_id !== o.order) {
        throw new Error("Session mismatch");
      }
      // Sessions created before a domain change would return to the old
      // account storage. Confirm expiry before issuing a replacement.
      if (
        session.status === "open" &&
        (!same || session.success_url !== successUrl ||
          session.cancel_url !== cancelUrl)
      ) {
        session = await api.checkout.sessions.expire(o.session);
      }
      if (session.status === "expired") {
        await rpc("shelf_receipt", {
          p_order: o.order,
          p_session: o.session,
          p_price: o.price,
          p_cents: o.cents,
          p_payment: null,
          p_status: "failed",
        });
        continue;
      }
    } else {
      if (!same) return reply({ error: "checkout_active" }, 409);
      // Use a stable suffix from the server-generated random order UUID.
      const suffix = o.order.replaceAll("-", "").slice(0, 8).replace(
        /[0-9]/g,
        (n: string) => String.fromCharCode(103 + Number(n)),
      );
      session = await api.checkout.sessions.create({
        integration_identifier: "shelflife_" + suffix,
        mode: "payment",
        line_items: [{ price, quantity: 1 }],
        client_reference_id: o.order,
        expires_at: o.expires,
        metadata: { product: "shelf_" + item.tag, price },
        adaptive_pricing: { enabled: false },
        success_url: successUrl,
        cancel_url: cancelUrl,
      }, { idempotencyKey: "shelflife-" + o.order });
    }
    if (
      !same || session.status !== "open" || !session.url ||
      session.success_url !== successUrl || session.cancel_url !== cancelUrl ||
      new URL(session.url).origin !== "https://checkout.stripe.com" ||
      session.livemode !== !sandbox ||
      session.client_reference_id !== o.order ||
      session.metadata?.price !== price ||
      session.metadata?.product !== "shelf_" + item.tag ||
      session.mode !== "payment" || session.currency !== "usd" ||
      session.amount_subtotal !== item.cents ||
      session.amount_total !== item.cents
    ) return reply({ error: "check_access" }, 409);
    const bound = await rpc("shelf_receipt", {
      p_order: o.order,
      p_session: session.id,
      p_price: price,
      p_cents: item.cents,
      p_payment: null,
      p_status: "open",
    });
    return bound
      ? reply({ url: session.url })
      : reply({ error: "account_changed" }, 409);
  }
  return reply({ error: "checkout_active" }, 409);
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
    const { access, eligible, processing }: State = await rpc(
      "shelf_store_state",
      { p_player: player.id },
    );
    const items = catalog.filter((i) => eligible.includes(i.sku));
    if (route === "quote") {
      if (!items.length) {
        return reply({
          available: false,
          access,
          ...(processing ? { processing: true } : {}),
        });
      }
      const results = await Promise.allSettled(
        items.map((item) => liveOffer(stripe, item)),
      );
      const offers = results.flatMap((r) =>
        r.status === "fulfilled" && r.value ? [r.value] : []
      );
      // Older clients understand only the Style Collection.
      const style = offers.find((o) => o.sku === "style");
      return reply({
        available: offers.length > 0,
        offers,
        ...(style ? { price: style.price, cents: style.cents } : {}),
      });
    }
    const consent = await req.json().catch(() => null);
    const item = items.find((i) => i.sku === (consent?.sku ?? "style"));
    if (
      !item || !item.price || consent?.price !== item.price ||
      consent?.cents !== item.cents ||
      !await liveOffer(stripe, item)
    ) return reply({ error: "offer_changed" }, 409);
    return await checkout(stripe, player.id, item, item.price);
  } catch (error) {
    if (error instanceof AccountChanged) {
      return reply({ error: "account_changed" }, 409);
    }
    return reply({ error: "store_unavailable" }, 503);
  }
}
