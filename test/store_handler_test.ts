// No network permission. Exercise Stripe's signature checks and client with synthetic responses.
import assert from "node:assert/strict";
import Stripe from "npm:stripe@23.4.0";

Deno.test("browser checkout, authentication and signed receipts", () =>
  check(false));
Deno.test("isolated sandbox checkout and test receipts", () => check(true));

async function check(sandbox: boolean) {
  const site = sandbox
    ? "http://localhost:4175"
    : "https://shelflife-game.netlify.app";
  const oldSite = "https://shelflife-game.vercel.app";
  const signing = "whsec_" + crypto.randomUUID();
  const price = {
    id: "price_fixture",
    currency: "usd",
    livemode: !sandbox,
    type: "one_time",
    active: true,
    unit_amount: 499,
    metadata: { shelf_product: "cosmetics_v1" },
  };
  const founder = {
    ...price,
    id: "price_founder",
    unit_amount: 999,
    metadata: { shelf_product: "founder_v1" },
  };
  const upgrade = {
    ...price,
    id: "price_upgrade",
    unit_amount: 500,
    metadata: { shelf_product: "upgrade_v1" },
  };
  const order = crypto.randomUUID();
  const session = {
    id: sandbox ? "cs_test_fixture" : "cs_live_fixture",
    client_reference_id: order,
    mode: "payment",
    livemode: !sandbox,
    metadata: { product: "shelf_cosmetics_v1", price: price.id },
    currency: "usd",
    amount_subtotal: 499,
    amount_total: 499,
    url: "https://checkout.stripe.com/example",
    success_url: "",
    cancel_url: "",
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
      SUPABASE_URL: sandbox
        ? "https://abcdefghijklmnopqrst.supabase.co"
        : "https://wsddmmsddghqxymwsgwt.supabase.co",
      SHELF_STORE_SANDBOX: String(sandbox),
      SUPABASE_SERVICE_ROLE_KEY: "fixture",
      SHELF_STRIPE_KEY: (sandbox ? "rk_test_" : "rk_live_") +
        crypto.randomUUID(),
      SHELF_STRIPE_WEBHOOK: signing,
      SHELF_STRIPE_PRICE: price.id,
      SHELF_STRIPE_FOUNDER_PRICE: founder.id,
      SHELF_STRIPE_UPGRADE_PRICE: upgrade.id,
    })
  ) Deno.env.set(k, v);
  let access = "tester", created = 0, bound = false, pending = false;
  let selection = price;
  let recordReceipt = true;
  const receipts: string[] = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const req = new Request(input, init);
    const path = new URL(req.url).pathname;
    switch (path) {
      case "/auth/v1/user":
        return Response.json(player);
      case "/rest/v1/rpc/shelf_store_state":
        assert.equal((await req.json()).p_player, player.id);
        return Response.json({
          access,
          processing: pending,
          eligible: pending
            ? []
            : access === "free"
            ? ["style", "founder"]
            : access === "paid"
            ? ["upgrade"]
            : [],
        });
      case "/rest/v1/rpc/shelf_start_order": {
        const args = await req.json();
        assert.equal(args.p_player, player.id);
        if (!bound) {
          const selected = [price, founder, upgrade].find((p) =>
            p.id === args.p_price
          );
          assert.ok(selected);
          selection = selected;
        }
        return Response.json({
          order,
          price: selection.id,
          cents: selection.unit_amount,
          sku: selection === price
            ? "style"
            : selection === founder
            ? "founder"
            : "upgrade",
          session: bound ? session.id : null,
          expires: Math.floor(Date.now() / 1000) + 3600,
        });
      }
      case "/rest/v1/rpc/shelf_receipt": {
        const args = await req.json();
        assert.equal(args.p_order, order);
        assert.equal(args.p_session, session.id);
        assert.equal(args.p_cents, selection.unit_amount);
        assert.equal(args.p_price, selection.id);
        bound = args.p_status === "open";
        receipts.push(args.p_status);
        return Response.json(recordReceipt);
      }
      case "/v1/prices/" + founder.id:
        return Response.json(founder);
      case "/v1/prices/" + upgrade.id:
        return Response.json(upgrade);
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
        assert.equal(
          req.headers.get("idempotency-key"),
          "shelflife-" + order,
        );
        const body = new URLSearchParams(await req.text());
        assert.equal(body.get("line_items[0][price]"), selection.id);
        assert.equal(body.get("metadata[price]"), selection.id);
        assert.equal(
          body.get("metadata[product]"),
          "shelf_" + selection.metadata.shelf_product,
        );
        assert.equal(body.get("cancel_url"), site + "/?store=cancel");
        assert.equal(body.get("success_url"), site + "/?store=return");
        Object.assign(session, {
          success_url: body.get("success_url"),
          cancel_url: body.get("cancel_url"),
          status: "open",
          payment_status: "unpaid",
          metadata: {
            price: selection.id,
            product: "shelf_" + selection.metadata.shelf_product,
          },
          amount_total: selection.unit_amount,
          amount_subtotal: selection.unit_amount,
          line_items: {
            has_more: false,
            data: [{ quantity: 1, price: selection }],
          },
        });
        created++;
        return Response.json(session);
      case "/v1/checkout/sessions/" + session.id + "/expire":
        assert.equal(session.status, "open");
        session.status = "expired";
        return Response.json(session);
      case "/v1/checkout/sessions/" + session.id:
        return Response.json(session);
      default:
        throw Error(path);
    }
  };
  try {
    const { store } = sandbox
      ? await import("../supabase/functions/shelf-store/handler.ts?sandbox")
      : await import("../supabase/functions/shelf-store/handler.ts");
    const post = (
      route: string,
      body = "",
      signature = "",
      origin = site,
    ) =>
      store(
        new Request(
          "https://db.invalid/functions/v1/shelf-store/" + route,
          {
            method: "POST",
            body,
            headers: {
              origin,
              authorization: "Bearer fixture",
              "stripe-signature": signature,
            },
          },
        ),
      );
    assert.equal((await post("quote")).status, 403);
    player.is_anonymous = false;
    assert.deepEqual(await (await post("quote")).json(), {
      available: false,
      access: "tester",
    });
    access = "free";
    const response = await post("quote");
    assert.equal(response.headers.get("access-control-allow-origin"), site);
    const quote = await response.json();
    const styles = { sku: "style", cents: 499, price: price.id };
    const edition = { sku: "founder", cents: 999, price: founder.id };
    const difference = { sku: "upgrade", cents: 500, price: upgrade.id };
    assert.deepEqual(quote, {
      available: true,
      cents: 499,
      price: price.id,
      offers: [styles, edition],
    });
    for (
      const from of [
        oldSite,
        site + ".invalid",
        "null",
        "",
        sandbox
          ? "https://shelflife-game.netlify.app"
          : "http://localhost:4175",
      ]
    ) {
      assert.equal((await post("quote", "", "", from)).status, 403);
      const checkout = await post(
        "checkout",
        JSON.stringify(styles),
        "",
        from,
      );
      assert.equal(checkout.status, 403);
      assert.equal(
        checkout.headers.get("access-control-allow-origin"),
        site,
      );
    }
    const orderOffer = async (o: unknown) =>
      await post("checkout", JSON.stringify(o));
    assert.equal((await orderOffer(difference)).status, 409);
    assert.equal(
      (await orderOffer({ ...edition, sku: "style" })).status,
      409,
    );
    founder.active = false;
    assert.equal((await orderOffer(edition)).status, 409);
    founder.active = true;
    founder.metadata.shelf_product = "cosmetics_v1";
    assert.equal((await orderOffer(edition)).status, 409);
    founder.metadata.shelf_product = "founder_v1";
    founder.unit_amount = 990;
    assert.equal(
      (await orderOffer({ ...edition, cents: 990 })).status,
      409,
    );
    founder.unit_amount = 999;
    assert.equal((await post("checkout", "{")).status, 409);
    assert.equal(
      (await post("checkout", JSON.stringify({ ...quote, cents: 1 })))
        .status,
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
    const notify = async (type: string, live = true, expected = 200) => {
      const payload = JSON.stringify({
        type,
        livemode: sandbox ? !live : live,
        data: {
          object: {
            id: session.id,
            payment_intent: session.payment_intent,
          },
        },
      });
      const sig = await stripe.webhooks.generateTestHeaderStringAsync({
        payload,
        secret: signing,
        cryptoProvider: Stripe.createSubtleCryptoProvider(),
      });
      assert.equal((await post("webhook", payload, sig)).status, expected);
    };
    session.status = "complete";
    assert.equal((await orderOffer(edition)).status, 409);
    assert.equal(created, 1);
    await notify("checkout.session.completed", false);
    assert.deepEqual(receipts, ["open"]);
    await notify("checkout.session.completed");
    session.payment_status = "paid";
    await notify("checkout.session.async_payment_succeeded");
    recordReceipt = false;
    await notify("checkout.session.completed", true, 503);
    recordReceipt = true;
    await notify("charge.refunded");
    await notify("charge.dispute.created");
    assert.deepEqual(receipts, [
      "open",
      "processing",
      "paid",
      "paid",
      "revoked",
      "revoked",
    ]);
    access = "paid";
    assert.deepEqual((await (await post("quote")).json()).offers, [
      difference,
    ]);
    assert.equal((await orderOffer(edition)).status, 409);
    assert.equal((await orderOffer(styles)).status, 409);
    pending = true;
    assert.deepEqual(await (await post("quote")).json(), {
      available: false,
      processing: true,
      access: "paid",
    });
    assert.equal((await orderOffer(difference)).status, 409);
    pending = false;
    assert.equal((await orderOffer(difference)).status, 200);
    assert.equal((await orderOffer(difference)).status, 200);
    assert.equal(
      created,
      2,
      "bound order retries must reuse Stripe session",
    );
    session.status = "complete";
    session.payment_status = "paid";
    session.line_items.data[0].quantity = 2;
    await notify("checkout.session.completed", true, 503);
    session.line_items.data[0].quantity = 1;
    await notify("checkout.session.completed");
    assert.equal(receipts.at(-1), "paid");
    access = "founder";
    assert.equal((await orderOffer(difference)).status, 409);
    assert.equal((await orderOffer(edition)).status, 409);
    assert.equal((await orderOffer(styles)).status, 409);
    await notify("charge.refunded");
    assert.equal(receipts.at(-1), "revoked");

    access = "free";
    assert.equal((await orderOffer(styles)).status, 200);
    assert.equal((await orderOffer(edition)).status, 200);
    assert.deepEqual(
      receipts.slice(-3),
      ["open", "failed", "open"],
      "switches must expire the cancelled checkout first",
    );
    assert.equal(session.amount_subtotal, 999);
    session.success_url = oldSite + "/?store=return";
    assert.equal((await orderOffer(edition)).status, 200);
    assert.deepEqual(
      receipts.slice(-3),
      ["open", "failed", "open"],
      "a retry must retire a checkout that would return to the old site",
    );
    assert.equal(session.success_url, site + "/?store=return");
    session.status = "complete";
    session.payment_status = "paid";
    await notify("checkout.session.completed");
    assert.equal(receipts.at(-1), "paid");
    founder.active = false;
    await notify("charge.dispute.created");
    assert.equal(
      receipts.at(-1),
      "revoked",
      "retired price refunds still processed",
    );
  } finally {
    globalThis.fetch = original;
  }
}
