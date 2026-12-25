// The app's one cloud client, one sync engine and the social layer (friends,
// summonses, leaderboards) on the same session. Unconfigured, all three exist
// but stay inert: no storage reads, no requests.
import { state } from '../state.js';
import { cloudConfig, cloudConfigured } from './config.js';
import { createCloud, CloudError, CLOUD_KEY } from './client.js';
import { createSync, shelfSummary, deviceKind, SAFETY_KEY } from './sync.js';
import { createSocial } from './social.js';
import { createPostbox } from './postbox.js';
import { createRealtime } from './realtime.js';
import { createSharedLive } from './shared-shelf.js';

export { CloudError, CLOUD_KEY, SAFETY_KEY, cloudConfigured, shelfSummary, deviceKind };

const hooks = { applyRemote: () => false, canApply: () => true };
export const cloud = createCloud({ config: cloudConfig() });
export const sync = createSync({
  cloud,
  getState: () => state,
  applyRemote: (next, detail) => hooks.applyRemote(next, detail),
  canApply: () => hooks.canApply()
});
export const social = createSocial({ cloud, getState: () => state });
// Visits, treats, guestbooks and waves (src/cloud/postbox.js). Inert until Friends is opened.
export const postbox = createPostbox({ cloud, social });
// Zero-dependency Phoenix WebSocket client for live presence & broadcast.
export const realtime = createRealtime({
  cloud,
  getConfig: () => cloudConfig(),
  getDnd: () => !!postbox?.state?.().dnd,
  isHidden: () => typeof document !== 'undefined' && (document.hidden || document.body?.classList?.contains('app-hidden'))
});
// Shared Parlour shelves, presence windows, doorbells & live playroom lobbies.
export const sharedLive = createSharedLive({ cloud, social });
// Friends see the shelf as it was last pushed. Inert until the player opts in.
sync.subscribe(info => social.syncStatus(info));

// main.js hands over the restore path once the page is built; sync starts then.
export function connectCloud({ applyRemote, canApply } = {}) {
  if (applyRemote) hooks.applyRemote = applyRemote;
  if (canApply) hooks.canApply = canApply;
  if (cloud.configured) sync.start();
  return { cloud, sync };
}
