import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';

import { Flow } from '@package';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getFlow, getFlowNode } from '@mocks/flow.mock';
import { textOf } from '@mocks/text.mock';

import { FlowPage } from './flow-page';

describe('FlowPage', () => {
    const render = async (type: string, flow: Flow | null) => {
        TestBed.configureTestingModule({
            providers: [
                ...provideAppTesting(),
                { provide: ActivatedRoute, useValue: { snapshot: { data: { type, flow } } } },
            ],
        });
        const fixture = TestBed.createComponent(FlowPage);
        await fixture.whenStable();

        return fixture.nativeElement as HTMLElement;
    };

    const submit = (group: string, name = 'method', value = group) =>
        getFlowNode({ group, name, inputType: 'submit', value });

    describe('FlowPage instance', () => {
        it('should offer to start again when the flow expired', async () => {
            const element = await render('recovery', null);

            expect(element.querySelector('form')).toBeNull();
            expect(element.querySelector('h1')?.textContent).toBe('Este formulario ya no es válido');
            expect(element.querySelector('a')?.getAttribute('href')).toBe('/recovery');
        });

        it('should send the form straight to Kratos', async () => {
            const nodes = [
                getFlowNode({ name: 'csrf_token', inputType: 'hidden', value: 'token' }),
                getFlowNode({ group: 'password', name: 'password', inputType: 'password', required: true }),
                submit('password'),
            ];

            const element = await render('login', getFlow({ nodes }));

            const form = element.querySelector('form');
            const button = element.querySelector<HTMLButtonElement>('button[type=submit]');
            expect(form?.getAttribute('action')).toBe('http://kratos/self-service/login?flow=flow-id');
            expect(form?.method).toBe('post');
            expect(form?.querySelector<HTMLInputElement>('[name=csrf_token]')?.value).toBe('token');
            expect(form?.querySelector<HTMLInputElement>('[name=password]')?.type).toBe('password');
            expect(button?.name).toBe('method');
            expect(button?.value).toBe('password');
        });

        it('should show the deck of the flow with its id', async () => {
            const element = await render('login', getFlow({ id: '8f2a0000-0000' }));

            expect(textOf(element.querySelector('s84-card-header'))).toContain('AUTH-DECK // FLOW 8F2A');
            expect(element.querySelector('h1')?.textContent).toBe('Iniciar sesión');
        });

        it('should ask for the second factor', async () => {
            const element = await render('login', getFlow({ requestedAal: 'aal2' }));

            expect(element.querySelector('h1')?.textContent).toBe('Segundo factor');
            expect(element.querySelector('s84-card-actions a')?.getAttribute('href')).toBe('/logout');
        });

        it('should show the step of a registration in two steps', async () => {
            const element = await render('registration', getFlow({ nodes: [submit('profile')] }));

            expect(textOf(element.querySelector('s84-meter'))).toContain('PASO 1 DE 2');
        });

        it('should show the steps of the flows that send a code, and not of the login', async () => {
            const recovery = await render('recovery', getFlow({ state: 'sent_email' }));
            expect(textOf(recovery.querySelector('s84-meter'))).toContain('PASO 2 DE 2');
            TestBed.resetTestingModule();

            const login = await render('login', getFlow({ state: 'choose_method' }));
            expect(login.querySelector('s84-meter')).toBeNull();
        });

        it('should offer the other methods apart from the main one', async () => {
            const nodes = [
                getFlowNode({ group: 'password', name: 'password', inputType: 'password' }),
                submit('password'),
                submit('code'),
                getFlowNode({
                    group: 'passkey',
                    name: 'passkey_login_trigger',
                    inputType: 'button',
                    onclickTrigger: 'oryPasskeyLogin',
                    label: { id: 1010021, type: 'info', text: 'Sign in with passkey' },
                }),
            ];

            const element = await render('login', getFlow({ nodes }));

            const buttons = [...element.querySelectorAll('form button[s84-button]')];
            expect(buttons.map((button) => button.getAttribute('s84-button'))).toStrictEqual([
                'filled',
                'tonal',
                'tonal',
            ]);
            expect(buttons[2].getAttribute('type')).toBe('button');
            expect(textOf(buttons[2])).toBe('Iniciar sesión con passkey');
            expect(element.querySelector('.bia-divider')?.textContent).toBe('o');
        });

        it('should show messages in spanish with their code', async () => {
            const messages: Flow['messages'] = [{ id: 4000006, type: 'error', text: 'The credentials are invalid' }];

            const element = await render('login', getFlow({ messages }));

            const alert = element.querySelector('s84-alert');
            expect(textOf(alert)).toContain('ERR-4000006');
            expect(textOf(alert)).toContain('Los datos de acceso no son correctos.');
        });

        it('should keep where to return in the links to other flows', async () => {
            const nodes = [getFlowNode({ group: 'password', name: 'password', inputType: 'password' })];

            const element = await render('login', getFlow({ nodes, returnTo: 'http://localhost/admin' }));

            const links = [...element.querySelectorAll('s84-card-actions a')].map((link) => link.getAttribute('href'));
            expect(links).toStrictEqual(['/registration?return_to=http%3A%2F%2Flocalhost%2Fadmin']);
            expect(element.querySelector('[s84LabelAside]')?.getAttribute('href')).toBe('/recovery');
        });
    });
});
