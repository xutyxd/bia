import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';

import { Flow } from '@package';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getFlow, getFlowNode } from '@mocks/flow.mock';
import { getAdmin, getMe, getSession } from '@mocks/identity.mock';
import { textOf } from '@mocks/text.mock';

import { IAccount } from '../../interfaces/account.interface';

import { AccountPage } from './account-page';

describe('AccountPage', () => {
    const nodes = [
        getFlowNode({ name: 'csrf_token', inputType: 'hidden', value: 'token' }),
        getFlowNode({ group: 'profile', name: 'traits.email' }),
        getFlowNode({ group: 'password', name: 'password', inputType: 'password' }),
        getFlowNode({ group: 'totp', name: 'totp_code' }),
    ];
    const sessions = { current: getSession(), others: [getSession({ id: 'other' })] };

    const render = async (account: IAccount, flow: Flow | null = getFlow({ nodes })) => {
        TestBed.configureTestingModule({
            providers: [
                ...provideAppTesting(),
                { provide: ActivatedRoute, useValue: { snapshot: { data: { account, flow } } } },
            ],
        });
        fixture = TestBed.createComponent(AccountPage);
        await fixture.whenStable();

        return fixture.nativeElement as HTMLElement;
    };

    let fixture: ComponentFixture<AccountPage>;

    const openTab = async (element: HTMLElement, index: number) => {
        element.querySelectorAll<HTMLElement>('[role=tab]')[index].click();
        await fixture.whenStable();
    };

    const cardTitles = (element: HTMLElement) =>
        [...element.querySelectorAll('.bia-grid s84-card-header')].map((header) => textOf(header.querySelector('span')));

    describe('AccountPage instance', () => {
        it('should offer to start again when the flow expired', async () => {
            const element = await render({ me: null, sessions: null }, null);

            expect(element.querySelector('h1')?.textContent).toBe('Este formulario ya no es válido');
            expect(element.querySelector('app-flow-expired a')?.getAttribute('href')).toBe('/settings');
        });

        it('should keep the forms when the account can not be read', async () => {
            const element = await render({ me: null, sessions: null });

            expect(element.querySelector('h1')?.textContent.trim()).toBe('Mi cuenta');
            expect(element.querySelectorAll('form')).toHaveLength(2);
            await openTab(element, 1);
            expect(element.querySelector('app-account-summary')).toBeNull();
            expect(element.querySelectorAll('form')).toHaveLength(1);
        });

        it('should greet the user', async () => {
            const traits = { email: 'ada@example.com', name: { first: 'Ada', last: 'Lovelace' } };

            const element = await render({ me: getMe({ traits }), sessions });

            expect(element.querySelector('h1')?.textContent.trim()).toBe('Hola, Ada Lovelace');
            expect(element.querySelector('app-header')?.textContent).toContain('ada@example.com');
            expect(element.querySelector('app-header')?.textContent).toContain('SYS.04 // CONSOLE');
        });

        it('should split the settings in forms, all of them with the csrf token', async () => {
            const element = await render({ me: getMe(), sessions });

            const tabs = [...element.querySelectorAll('[role=tab]')].map((tab) => textOf(tab));
            expect(tabs).toStrictEqual(['1 // Seguridad y sesiones', '2 // Datos de perfil']);
            expect(cardTitles(element)).toStrictEqual(['KEY-02 // Contraseña', 'MFA-01 // Aplicación de autenticación']);
            expect(element.querySelectorAll('[name=csrf_token]')).toHaveLength(2);

            await openTab(element, 1);

            expect(cardTitles(element)).toStrictEqual(['ID-01 // Datos personales']);
            expect(element.querySelectorAll('[name=csrf_token]')).toHaveLength(1);
        });
    });

    describe('AccountPage tabs', () => {
        it('should open the tab of the form that was just sent', async () => {
            const touched = [
                ...nodes.slice(0, 1),
                getFlowNode({
                    group: 'profile',
                    name: 'traits.email',
                    messages: [{ id: 4000002, type: 'error', text: 'Required' }],
                }),
            ];

            const element = await render({ me: getMe(), sessions }, getFlow({ nodes: touched }));

            expect(element.querySelector('[role=tab][aria-selected=true]')?.textContent).toContain('Datos de perfil');
        });

        it('should show the assurance level of the session', async () => {
            const element = await render({ me: getMe(), sessions: { ...sessions, current: getSession({ aal: 'aal2' }) } });

            expect(element.querySelector('[s84TabGroupAside]')?.textContent).toBe('AAL2 VERIFICADO');
        });
    });

    describe('AccountPage administration', () => {
        it('should not be offered to other users', async () => {
            const element = await render({ me: getMe(), sessions });

            expect(element.querySelector('a[href="/admin"]')).toBeNull();
            expect(element.textContent).not.toContain('Administrador');
        });

        it('should be offered to who can use some screen, without being administrator', async () => {
            const element = await render({ me: getMe({ permissions: ['clients:view'] }), sessions });

            expect(element.querySelector('a[href="/admin"]')).not.toBeNull();
            expect(element.textContent).not.toContain('Administrador');
        });

        it('should be offered to administrators', async () => {
            const element = await render({ me: getAdmin(), sessions });

            expect(element.querySelector('a[href="/admin"]')).not.toBeNull();
            expect(element.querySelector('.account__hero s84-badge')?.textContent).toBe('Administrador');
        });
    });
});
