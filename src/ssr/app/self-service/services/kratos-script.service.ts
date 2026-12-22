import { DOCUMENT, inject, Injectable } from '@angular/core';

import { FlowNode } from '@package';

type Trigger = () => unknown;

/**
 * Script of Kratos for passkeys and security keys (`webauthn.js`). Its buttons call a function it puts in `window`
 * (`onclickTrigger`), and some inputs ask to call one once it is loaded (`onloadTrigger`). Only in the browser.
 */
@Injectable({ providedIn: 'root' })
export class KratosScriptService {
    private readonly document = inject(DOCUMENT);
    private readonly loading = new Map<string, Promise<void>>();

    /** Loads the script nodes (once per address) and then runs the load triggers of the form */
    public async load(nodes: FlowNode[]) {
        const scripts = nodes.filter(({ type, src }) => type === 'script' && src);
        await Promise.all(scripts.map((node) => this.loadScript(node)));

        for (const { onloadTrigger } of nodes) {
            if (onloadTrigger) {
                this.run(onloadTrigger);
            }
        }
    }

    /** Calls a function of the script, if it is there */
    public run(name: string) {
        const trigger = (this.document.defaultView as unknown as Record<string, Trigger | undefined> | null)?.[name];

        if (typeof trigger === 'function') {
            trigger();
        }
    }

    private loadScript({ src, integrity, crossorigin, referrerpolicy, nonce, id }: FlowNode) {
        const url = src as string;
        const loading =
            this.loading.get(url) ??
            new Promise<void>((resolve, reject) => {
                const script = this.document.createElement('script');
                script.src = url;
                script.async = true;
                script.onload = () => resolve();
                script.onerror = () => reject(new Error(`Script of Kratos not loaded: ${url}`));

                if (id) script.id = id;
                if (integrity) script.integrity = integrity;
                if (crossorigin) script.crossOrigin = crossorigin;
                if (referrerpolicy) script.referrerPolicy = referrerpolicy;
                if (nonce) script.nonce = nonce;

                this.document.head.appendChild(script);
            });

        this.loading.set(url, loading);

        return loading.catch(() => this.loading.delete(url));
    }
}
