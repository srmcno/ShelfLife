// No network permission. Exercise Stripe's signature checks and client with synthetic responses.
import assert from "node:assert/strict";
import Stripe from "npm:stripe@23.4.0";

Deno.test("browser checkout, authentication and signed receipts", async () => {
  const signing = "whsec_" + crypto.randomUUID();
  const price = {
    id: "price_fixture",
    currency: "usd",
    livemode: true,
    type: "one_time",
    active: true,
    unit_amount: 499,
    metadata: { shelf_product: "cosmetics_v1" },
  };
  const order = crypto.randomUUID();
  const session = {
    id: "cs_live_fixture",
    client_reference_id: order,
    mode: "payment",
    livemode: true,
    metadata: { product: "shelf_cosmetics_v1", price: price.id },
    currency: "usd",
    amount_subtotal: 499,
    amount_total: 499,
    url: "https://checkout.stripe.com/example",
    status: "open",
    payment_intent: "pi_fixture",
    payment_status: "unpaid",
    line_items: { has_more: false, data: [{ quantity: 1, price }] },
  };
  const player = {
    id: crypto.randomUUID(),
    email_confirmed_at: new Date().toISOString(),
    is_anonymous: true,
  };
  for (
    const [k, v] of Object.entries({
      SUPABASE_URL: "https://db.invalid",
      SUPABASE_SERVICE_ROLE_KEY: "fixture",
      SHELF_STRIPE_KEY: "rk_live_" + crypto.randomUUID(),
      SHELF_STRIPE_WEBHOOK: signing,
      SHELF_STRIPE_PRICE: price.id,
    })
  ) Deno.env.set(k, v);
  let access = "tester", created = 0;
  const receipts: string[] = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const req = new Request(input, init);
    const path = new URL(req.url).pathname;
    switch (path) {
      case "/auth/v1/user":
        return Response.json(player);
      case "/rest/v1/rpc/shelf_access":
        return Response.json(access);
      case "/rest/v1/rpc/shelf_checkout":
        return Response.json({
          order,
          session: null,
          expires: Math.floor(Date.now() / 1000) + 3600,
        });
      case "/rest/v1/rpc/shelf_receipt": {
        const args = await req.json();
        assert.equal(args.p_order, order);
        assert.equal(args.p_session, session.id);
        receipts.push(args.p_status);
        return Response.json(true);
      }
      case "/v1/prices/" + price.id:
        return Response.json(price);
      case "/v1/checkout/sessions":
        if (req.method === "GET") {
          assert.equal(
            new URL(req.url).searchParams.get("payment_intent"),
            session.payment_intent,
          );
          return Response.json({ data: [session] });
        }
        assert.equal(req.headers.get("idempotency-key"), "shelflife-" + order);
        assert.equal(
          new URLSearchParams(await req.text()).get("line_items[0][price]"),
          price.id,
        );
        created++;
        return Response.json(session);
      case "/v1/checkout/sessions/" + session.id:
        return Response.json(session);
      default:
        throw Error(path);
    }
  };
  try {
    const { store } = await import(
      "../supabase/functions/shelf-store/handler.ts"
    );
    const post = (route: string, body = "", signature = "") =>
      store(
        new Request("https://db.invalid/functions/v1/shelf-store/" + route, {
          method: "POST",
          body,
          headers: {
            origin: "https://shelflife-game.vercel.app",
            authorization: "Bearer fixture",
            "stripe-signature": signature,
          },
        }),
      );
    assert.equal((await post("quote")).status, 403);
    player.is_anonymous = false;
    assert.deepEqual(await (await post("quote")).json(), {
      available: false,
      access: "tester",
    });
    access = "free";
    const quote = await (await post("quote")).json();
    assert.deepEqual(quote, { available: true, cents: 499, price: price.id });
    assert.equal(
      (await post("checkout", JSON.stringify({ ...quote, cents: 1 }))).status,
      409,
    );
    assert.equal(created, 0);
    assert.deepEqual(
      await (await post("checkout", JSON.stringify(quote))).json(),
      { url: session.url },
    );
    assert.equal(created, 1);
    assert.equal((await post("webhook", "{}", "bad")).status, 400);
    const stripe = new Stripe("fixture");
    const notify = async (type: string, live = true) => {
      const payload = JSON.stringify({
        type,
        livemode: live,
        data: {
          object: { id: session.id, payment_intent: session.payment_intent },
        },
      });
      const sig = await stripe.webhooks.generateTestHeaderStringAsync({
        payload,
        secret: signing,
        cryptoProvider: Stripe.createSubtleCryptoProvider(),
      });
      assert.equal((await post("webhook", payload, sig)).status, 200);
    };
    session.status = "complete";
    await notify("checkout.session.completed", false);
    assert.deepEqual(receipts, ["open"]);
    await notify("checkout.session.completed");
    session.payment_status = "paid";
    await notify("checkout.session.async_payment_succeeded");
    await notify("charge.refunded");
    await notify("charge.dispute.created");
    assert.deepEqual(receipts, [
      "open",
      "processing",
      "paid",
      "revoked",
      "revoked",
    ]);
  } finally {
    globalThis.fetch = original;
  }
});
