// One run at a time, for keeping the phone's reminders in step with your state (src/notify.ts).

export interface Serial {
  run(): Promise<void>;
  halt<T>(f: () => Promise<T>): Promise<T>;
}
/** A job that never runs twice at once. Asking while it runs queues one more run, however often you ask. */
export function serial(job: () => Promise<void>): Serial {
  let cur: Promise<void> | null = null, again = false, held = 0;
  const loop = async () => {
    do {
      again = false;
      try { await job(); } catch { /* the next run tries again */ }
    } while (again && !held);
    cur = null;
  };
  const start = () => (cur = loop());
  return {
    /** Run now, or once more after the run that is going. Resolves when the runs are done. */
    run(): Promise<void> {
      if (cur || held) { again = true; return cur ?? Promise.resolve(); }
      return start();
    },
    /**
     * Wait for the run that is going, drop the run queued after it, then do `f` with no run going.
     * A run asked for while `f` works starts after it, once the caller has carried on, so it sees what the caller changed next.
     */
    async halt<T>(f: () => Promise<T>): Promise<T> {
      held++;
      try {
        while (cur) await cur;
        again = false;
        return await f();
      } finally {
        held--;
        setTimeout(() => { if (again && !held && !cur) start(); }, 0);
      }
    },
  };
}
