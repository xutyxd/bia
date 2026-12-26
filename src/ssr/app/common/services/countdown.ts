import { afterNextRender, computed, DestroyRef, inject, Signal, signal } from '@angular/core';

/** The time, moving every second in the browser (the server renders it once). Call it in an injection context */
export function clock(): Signal<number> {
    const now = signal(Date.now());
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
        const timer = setInterval(() => now.set(Date.now()), 1000);
        destroyRef.onDestroy(() => clearInterval(timer));
    });

    return now.asReadonly();
}

/** Time left until a date as `mm:ss` */
export function countdown(until: () => string | undefined, now = clock()): Signal<string | undefined> {
    return computed(() => {
        const date = until();

        if (!date) {
            return undefined;
        }

        const seconds = Math.max(0, Math.floor((new Date(date).getTime() - now()) / 1000));
        const minutes = Math.floor(seconds / 60);

        return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
    });
}

/** Part of the time between two dates that is left, from 1 to 0 */
export function timeLeft(
    from: () => string | undefined,
    until: () => string | undefined,
    now = clock(),
): Signal<number | undefined> {
    return computed(() => {
        const start = Date.parse(from() ?? '');
        const end = Date.parse(until() ?? '');

        return end > start ? Math.min(1, Math.max(0, (end - now()) / (end - start))) : undefined;
    });
}
