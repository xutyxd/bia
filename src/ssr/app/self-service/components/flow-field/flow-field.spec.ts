import { TestBed } from '@angular/core/testing';

import { FlowNode } from '@package';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getFlowNode } from '@mocks/flow.mock';
import { textOf } from '@mocks/text.mock';

import { FlowField } from './flow-field';

describe('FlowField', () => {
    const render = async (node: FlowNode) => {
        TestBed.configureTestingModule({ providers: provideAppTesting() });
        const fixture = TestBed.createComponent(FlowField);
        fixture.componentRef.setInput('node', node);
        await fixture.whenStable();

        return fixture.nativeElement as HTMLElement;
    };

    describe('FlowField instance', () => {
        it('should show one-time codes as a monospaced input', async () => {
            const element = await render(getFlowNode({ group: 'totp', name: 'totp_code', required: true }));

            const input = element.querySelector('input');
            expect(input?.classList).toContain('flow-field__code');
            expect(input?.getAttribute('autocomplete')).toBe('one-time-code');
            expect(input?.getAttribute('inputmode')).toBe('numeric');
            expect(input?.required).toBe(true);
        });

        it('should hide the secret of the authenticator app, ready to copy', async () => {
            const element = await render(
                getFlowNode({
                    type: 'text',
                    group: 'totp',
                    id: 'totp_secret_key',
                    text: { id: 1050006, type: 'info', text: 'ABCD', context: { secret: 'ABCD' } },
                    label: { id: 1050017, type: 'info', text: 'This is your authenticator app secret.' },
                }),
            );

            expect(element.querySelector('s84-label')?.textContent).toBe(
                'Clave secreta, por si no puedes escanear el código QR.',
            );

            const input = element.querySelector('input');
            expect(input?.type).toBe('password');
            expect(input?.value).toBe('ABCD');
            expect(element.querySelector('.s84-copy-button')).not.toBeNull();
        });

        it('should list the backup codes, the used ones struck through', async () => {
            const secrets = [
                { id: 1050009, type: 'info', text: 'aaaa-bbbb' },
                { id: 1050014, type: 'info', text: 'cccc-dddd', context: { used_at: '2026-01-01' } },
            ];

            const element = await render(
                getFlowNode({
                    type: 'text',
                    group: 'lookup_secret',
                    id: 'lookup_secret_codes',
                    text: { id: 1050015, type: 'info', text: 'aaaa-bbbb, cccc-dddd', context: { secrets } },
                    label: { id: 1050010, type: 'info', text: 'These are your back up recovery codes.' },
                }),
            );

            expect(element.querySelector('p')?.textContent).toBe(
                'Estos son tus códigos de respaldo. Guárdalos en un lugar seguro.',
            );

            const codes = [...element.querySelectorAll('.bia-codes li')].map((code) => textOf(code));
            expect(codes).toStrictEqual(['aaaa-bbbb', 'cccc-dddd']);
            expect(element.querySelector('del')?.getAttribute('title')).toBe('Usado el 2026-01-01');
        });

        it('should show the QR code of the authenticator app', async () => {
            const element = await render(
                getFlowNode({
                    type: 'img',
                    group: 'totp',
                    id: 'totp_qr',
                    src: 'data:image/png;base64,AAAA',
                    width: 256,
                    height: 256,
                    label: { id: 1050005, type: 'info', text: 'QR' },
                }),
            );

            const image = element.querySelector('img');
            expect(image?.getAttribute('src')).toBe('data:image/png;base64,AAAA');
            expect(image?.getAttribute('alt')).toBe('Código QR de la aplicación de autenticación');
        });

        it('should send checkboxes as a native field', async () => {
            const element = await render(
                getFlowNode({ name: 'traits.newsletter', inputType: 'checkbox', value: true }),
            );

            const input = element.querySelector<HTMLInputElement>('input[type=checkbox]');
            expect(input?.name).toBe('traits.newsletter');
            expect(input?.checked).toBe(true);
        });

        it('should render nothing for scripts, which the form loads', async () => {
            const element = await render(getFlowNode({ type: 'script', src: 'http://kratos/webauthn.js' }));

            expect(element.classList).toContain('hidden');
            expect(element.children).toHaveLength(0);
        });
    });
});
