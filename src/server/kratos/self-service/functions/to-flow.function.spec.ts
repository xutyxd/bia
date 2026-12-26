import { UiNode } from '@ory/kratos-client-fetch';

import { getKratosFlow } from '@mocks/ory.mock';

import { toFlow } from './to-flow.function';

const TEXT = { id: 1070002, type: 'info', text: 'Email' } as const;
const base = { group: 'default', messages: [], meta: { label: TEXT } };
const node = (attributes: Record<string, unknown>) => ({ ...base, attributes }) as unknown as UiNode;

describe('toFlow', () => {
    it('should map a flow without messages', () => {
        const flow = toFlow(getKratosFlow());

        expect(flow).toMatchObject({ action: 'http://kratos/self-service/login', method: 'POST', messages: [] });
    });

    it('should map messages and where to return', () => {
        const flow = toFlow({ ...getKratosFlow({ messages: [TEXT] }), return_to: 'http://localhost:4200/admin' });

        expect(flow.messages).toStrictEqual([{ ...TEXT, context: undefined }]);
        expect(flow.returnTo).toBe('http://localhost:4200/admin');
    });

    it('should map the step, the assurance level and how long it lasts', () => {
        const flow = toFlow({
            ...getKratosFlow(),
            issued_at: new Date('2026-12-21T10:00:00Z'),
            expires_at: new Date('2026-12-21T10:15:00Z'),
            state: 'sent_email',
            requested_aal: 'aal2',
            refresh: true,
        });

        expect(flow).toMatchObject({
            issuedAt: '2026-12-21T10:00:00.000Z',
            expiresAt: '2026-12-21T10:15:00.000Z',
            state: 'sent_email',
            requestedAal: 'aal2',
            refresh: true,
        });
    });

    it('should leave out a state that is not a text', () => {
        expect(toFlow({ ...getKratosFlow(), state: { step: 1 } }).state).toBeUndefined();
    });

    it('should keep the triggers of the script of Kratos', () => {
        const attributes = {
            node_type: 'input',
            name: 'passkey_login_trigger',
            type: 'button',
            onclickTrigger: 'oryPasskeyLogin',
            onloadTrigger: 'oryPasskeyLoginAutocompleteInit',
            pattern: '[0-9]+',
        };

        const { nodes } = toFlow(getKratosFlow({ nodes: [node(attributes)] }));

        expect(nodes[0]).toMatchObject({
            onclickTrigger: 'oryPasskeyLogin',
            onloadTrigger: 'oryPasskeyLoginAutocompleteInit',
            pattern: '[0-9]+',
        });
    });

    it('should map an input', () => {
        const attributes = {
            node_type: 'input',
            name: 'traits.email',
            type: 'email',
            value: null,
            required: true,
            disabled: false,
            autocomplete: 'email',
            maxlength: 100,
        };

        const { nodes } = toFlow(getKratosFlow({ nodes: [node(attributes)] }));

        expect(nodes[0]).toMatchObject({
            type: 'input',
            group: 'default',
            name: 'traits.email',
            inputType: 'email',
            value: undefined,
            required: true,
            maxLength: 100,
            label: { id: 1070002 },
        });
    });

    it.each([
        [
            { node_type: 'text', text: TEXT },
            { type: 'text', text: { text: 'Email' } },
        ],
        [
            { node_type: 'img', src: 'data:image/png' },
            { type: 'img', src: 'data:image/png' },
        ],
        [
            { node_type: 'a', href: 'http://localhost', title: TEXT },
            { type: 'a', href: 'http://localhost' },
        ],
        [
            { node_type: 'img', id: 'totp_qr', src: 'data:image/png', width: 256, height: 256 },
            { type: 'img', id: 'totp_qr', width: 256, height: 256 },
        ],
        [
            { node_type: 'script', src: 'webauthn.js' },
            { type: 'script', src: 'webauthn.js', integrity: undefined, nonce: undefined },
        ],
        [
            {
                node_type: 'script',
                id: 'webauthn_script',
                src: 'webauthn.js',
                integrity: 'sha512-x',
                crossorigin: 'anonymous',
                referrerpolicy: 'no-referrer',
                nonce: 'n',
            },
            {
                type: 'script',
                id: 'webauthn_script',
                integrity: 'sha512-x',
                crossorigin: 'anonymous',
                referrerpolicy: 'no-referrer',
                nonce: 'n',
            },
        ],
        [{ node_type: 'div', id: 'captcha' }, { type: 'div', id: 'captcha' }],
    ])('should map %j', (attributes, expected) => {
        const { nodes } = toFlow(getKratosFlow({ nodes: [node(attributes)] }));

        expect(nodes[0]).toMatchObject(expected);
    });
});
