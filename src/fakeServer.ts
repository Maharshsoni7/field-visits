import { getNetworkStateAsync } from 'expo-network';

import type { Visit } from './visits';

// Stands in for a real API. It lives in memory, so it forgets everything when the app restarts.
// Like a real request, sending fails when the phone has no internet.
const received = new Map<string, Visit>();

/** Saving by id means sending the same visit twice does not create a duplicate. */
export async function sendVisit(visit: Visit): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 600));
  const { isInternetReachable } = await getNetworkStateAsync();
  if (!isInternetReachable) throw new Error('No internet');
  received.set(visit.id, visit);
}

export function receivedVisits(): Visit[] {
  return [...received.values()];
}
