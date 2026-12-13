/**
 * The Book of Memories profile id is the digital seat.
 * On Vercel that profile lives in process memory, so the next instance
 * would mint a new id and the adventure would look missing.
 * The device token is the secret. This map remembers which profile it opened.
 */

interface DeviceLink {
  profileIds: string[];
  activeProfileId: string;
}

const bag = globalThis as unknown as { __wtffDeviceLinks?: Map<string, DeviceLink> };

function links(): Map<string, DeviceLink> {
  if (!bag.__wtffDeviceLinks) bag.__wtffDeviceLinks = new Map();
  return bag.__wtffDeviceLinks;
}

export function resetDeviceLinks(): void {
  links().clear();
}

async function remote() {
  if (process.env.VERCEL !== "1") return null;
  try {
    const { getCache } = await import("@vercel/functions");
    return getCache({ namespace: "wtff-device" });
  } catch {
    return null;
  }
}

export async function rememberDeviceLink(hash: string, profileId: string): Promise<void> {
  const current = links().get(hash) ?? { profileIds: [], activeProfileId: profileId };
  if (!current.profileIds.includes(profileId)) current.profileIds.push(profileId);
  current.activeProfileId = profileId;
  links().set(hash, current);
  try {
    const store = await remote();
    if (store) await store.set(`link:${hash}`, current, { ttl: 60 * 60 * 12, name: "device-link" });
  } catch {
    // This process still has the link. Another instance uses it when the cache write lands.
  }
}

export async function recallDeviceLink(hash: string): Promise<DeviceLink | null> {
  const live = links().get(hash);
  if (live) return live;
  try {
    const store = await remote();
    const found = store ? ((await store.get(`link:${hash}`)) as DeviceLink | null) : null;
    if (!found?.profileIds?.length || !found.activeProfileId) return null;
    links().set(hash, found);
    return found;
  } catch {
    return null;
  }
}

export async function forgetDeviceLink(hash: string): Promise<void> {
  links().delete(hash);
  try {
    const store = await remote();
    if (store) await store.delete(`link:${hash}`);
  } catch {
    // The local link is already gone.
  }
}
