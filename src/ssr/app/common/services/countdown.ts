import { afterNextRender, computed, DestroyRef, inject, Signal, signal } from '@angular/core';

/**
 * Time left until a date as `mm:ss`, ticking every second in the browser (the server renders it once).
 * Call it in an injection context.
 */
export function countdown(until: () => string | undefined): Signal<string | undefined> {
    const now = signal(Date.now());
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
        const timer = setInterval(() => now.set(Date.now()), 1000);
        destroyRef.onDestroy(() => clearInterval(timer));
    });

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
