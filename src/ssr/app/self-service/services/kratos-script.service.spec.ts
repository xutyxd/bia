import { DOCUMENT } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { getFlowNode } from '@mocks/flow.mock';

import { KratosScriptService } from './kratos-script.service';

describe('KratosScriptService', () => {
    let service: KratosScriptService;
    let document: Document;
    const window = globalThis as unknown as Record<string, unknown>;

    const script = getFlowNode({
        type: 'script',
        group: 'webauthn',
        src: 'http://kratos/.well-known/ory/webauthn.js',
        id: 'webauthn_script',
        integrity: 'sha512-abc',
        crossorigin: 'anonymous',
        referrerpolicy: 'no-referrer',
        nonce: 'nonce',
    });

    /** jsdom does not load scripts: the test says when one loaded or failed */
    const loaded = (event: 'load' | 'error') => {
        const element = document.head.querySelector<HTMLScriptElement>('script[src*=webauthn]');
        element?.dispatchEvent(new Event(event));
        element?.[event === 'load' ? 'onload' : 'onerror']?.(new Event(event));
    };

    beforeEach(() => {
        service = TestBed.inject(KratosScriptService);
        document = TestBed.inject(DOCUMENT);
        document.head.querySelectorAll('script').forEach((element) => element.remove());
    });

    afterEach(() => {
        delete window['oryPasskeyLoginAutocompleteInit'];
        delete window['oryPasskeyLogin'];
    });

    it('should load each script once, with its attributes, and then run the load triggers', async () => {
        const init = vi.fn();
        window['oryPasskeyLoginAutocompleteInit'] = init;
        const trigger = getFlowNode({ name: 'passkey_login', onloadTrigger: 'oryPasskeyLoginAutocompleteInit' });

        const loading = service.load([script, script, trigger]);
        loaded('load');
        await loading;

        const elements = document.head.querySelectorAll<HTMLScriptElement>('script');
        expect(elements).toHaveLength(1);
        expect(elements[0].id).toBe('webauthn_script');
        expect(elements[0].integrity).toBe('sha512-abc');
        expect(elements[0].crossOrigin).toBe('anonymous');
        expect(elements[0].referrerPolicy).toBe('no-referrer');
        expect(init).toHaveBeenCalledOnce();
    });

    it('should try again a script that failed', async () => {
        const loading = service.load([script]);
        loaded('error');
        await loading;

        void service.load([script]);

        expect(document.head.querySelectorAll('script')).toHaveLength(2);
    });

    it('should run the functions of the script only when they are there', () => {
        const login = vi.fn();
        window['oryPasskeyLogin'] = login;

        service.run('oryPasskeyLogin');
        service.run('oryWebAuthnLogin');

        expect(login).toHaveBeenCalledOnce();
    });
});
