type Listener = (facilityId: string) => void;

const listeners = new Set<Listener>();

export function subscribeFacilityUpdates(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function emitFacilityUpdate(facilityId: string) {
  listeners.forEach((l) => l(facilityId));
}
