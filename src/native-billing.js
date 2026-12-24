// Zero-dependency bridge for optional native Play Billing / RevenueCat plugins.
// Inert in browsers and in builds without a billing plugin installed.

function billingPlugin() {
  if (typeof window === 'undefined') return null;
  const plugins = window.Capacitor?.Plugins;
  return plugins?.PlayBilling || plugins?.Purchases || null;
}

export function hasNativeBilling() {
  return typeof window !== 'undefined' && Boolean(window.Capacitor?.Plugins?.PlayBilling || window.Capacitor?.Plugins?.Purchases);
}

export async function queryNativeOffers() {
  const plugin = billingPlugin();
  if (!plugin) return null;
  try {
    if (typeof plugin.getOfferings === 'function') {
      const result = await plugin.getOfferings();
      return result ?? null;
    }
    if (typeof plugin.getProducts === 'function') {
      const result = await plugin.getProducts();
      return result ?? null;
    }
  } catch {
    return null;
  }
  return null;
}

export async function purchaseNativeSku(sku) {
  const plugin = billingPlugin();
  if (!plugin || typeof sku !== 'string' || !sku) {
    return { ok: false, receipt: null, error: 'Native billing is unavailable.' };
  }
  try {
    if (typeof plugin.purchase === 'function') {
      const receipt = await plugin.purchase({ sku });
      return { ok: true, receipt: receipt ?? null, error: null };
    }
    if (typeof plugin.purchaseProduct === 'function') {
      const receipt = await plugin.purchaseProduct({ productIdentifier: sku });
      return { ok: true, receipt: receipt ?? null, error: null };
    }
    return { ok: false, receipt: null, error: 'Native purchase method is unavailable.' };
  } catch (err) {
    return { ok: false, receipt: null, error: String(err?.message || err || 'Purchase could not be completed.') };
  }
}

export async function restoreNativePurchases() {
  const plugin = billingPlugin();
  if (!plugin || typeof plugin.restorePurchases !== 'function') {
    return { ok: false, receipts: null, error: 'Native purchase restore is unavailable.' };
  }
  try {
    const receipts = await plugin.restorePurchases();
    return { ok: true, receipts: receipts ?? null, error: null };
  } catch (err) {
    return { ok: false, receipts: null, error: String(err?.message || err || 'Purchases could not be restored.') };
  }
}
