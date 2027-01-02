/** A change Supabase refused for good. PowerSync drops it and the phone's copy reverts. */
export type RejectedUpload = {
  table: string;
  op: 'PUT' | 'PATCH' | 'DELETE';
  code: string;
  message: string;
};

type Listener = (rejection: RejectedUpload) => void;
const listeners = new Set<Listener>();

/** Calls `listener` for every rejected change. Returns a function that stops listening. */
export function onUploadRejected(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function reportRejectedUpload(rejection: RejectedUpload) {
  console.warn('PowerSync upload rejected', rejection);
  listeners.forEach((listener) => listener(rejection));
}

/** What to tell the person about a rejected change. */
export function describeRejection({ table, op, code }: RejectedUpload): string {
  if (table === 'categories' && code === '23505') {
    return 'You already have a category with this name, so a category change made on this phone was undone.';
  }
  if (table === 'categories' && op === 'DELETE' && code === '23503') {
    return 'A category could not be deleted because it has expenses saved from another device.';
  }
  if (table === 'expenses' && code === '23503') {
    return 'An expense could not be saved because its category was deleted on another device.';
  }
  if (table === 'planned_payments' && code === '23503') {
    return 'An upcoming payment could not be saved because its category or group was deleted on another device.';
  }
  return 'A change made on this phone could not be saved to your account and was undone.';
}
