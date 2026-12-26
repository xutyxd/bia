import { Injectable, signal } from '@angular/core';

import { LlColor } from '@litline/design/core';

/** Form of Kratos that is open, to say which one it is and how long it lasts */
export interface IGateFlow {
    id: string;
    issuedAt?: string;
    expiresAt?: string;
}

/**
 * What the screens without a session tell to the panel of the logo, which is outside of them:
 * the state, if something is being sent, and the time that is left.
 */
@Injectable({ providedIn: 'root' })
export class GateService {
    /** Color of the light of the logo. Without it, the one of Bia */
    public readonly tone = signal<LlColor | null>(null);
    /** The answer said something is wrong: the light warns once and goes back */
    public readonly warned = signal(false);
    /** The form has been sent and the browser waits for the answer */
    public readonly busy = signal(false);
    public readonly flow = signal<IGateFlow | undefined>(undefined);
    /** Grows with every key pressed. Only that: what is written never leaves its field */
    public readonly beats = signal(0);

    public beat() {
        this.beats.update((beats) => beats + 1);
    }
}
