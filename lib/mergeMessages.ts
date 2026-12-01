/**
 * Merge a freshly fetched latest-page message list into existing chat state
 * while preserving paginated older history, optimistic/failed items, and any
 * messages received in real time while the fetch was in flight.
 */
export function mergeLatestMessages<T extends { id: number | string }>(
  prev: T[],
  latest: T[],
): T[] {
  if (prev.length === 0) {
    return latest;
  }

  const latestById = new Map<number, T>();
  let minLatestId = Infinity;
  let maxLatestId = 0;

  for (const item of latest) {
    const id = Number(item.id);
    if (!Number.isFinite(id) || id <= 0) continue;
    latestById.set(id, item);
    if (id < minLatestId) minLatestId = id;
    if (id > maxLatestId) maxLatestId = id;
  }

  const seenIds = new Set<number>();
  const persisted: T[] = [];
  const pending: T[] = [];

  for (const item of prev) {
    const id = Number(item.id);
    if (!Number.isFinite(id) || id < 0) {
      pending.push(item);
      continue;
    }

    const updated = latestById.get(id);
    if (updated) {
      seenIds.add(id);
      persisted.push({ ...item, ...updated });
      continue;
    }

    // Keep older paginated messages below the latest page and mid-flight
    // real-time arrivals above it; drop items missing within [min, max]
    // or when the latest page is empty on the server.
    if (latest.length > 0 && (id < minLatestId || id > maxLatestId)) {
      seenIds.add(id);
      persisted.push(item);
    }
  }

  for (const item of latest) {
    const id = Number(item.id);
    if (!Number.isFinite(id) || id <= 0 || seenIds.has(id)) continue;
    seenIds.add(id);
    persisted.push(item);
  }

  persisted.sort((a, b) => Number(a.id) - Number(b.id));

  return pending.length > 0 ? [...persisted, ...pending] : persisted;
}
