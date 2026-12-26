import { TestBed } from '@angular/core/testing';

import { Me, MeSessions } from '@package';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getFlow, getFlowNode } from '@mocks/flow.mock';
import { getMe, getSession } from '@mocks/identity.mock';
import { textOf } from '@mocks/text.mock';

import { settingsCards } from '../../functions/settings-cards.function';

import { AccountSummary } from './account-summary';

describe('AccountSummary', () => {
    const totp = getFlowNode({ group: 'totp', name: 'totp_code' });
    const totpArmed = getFlowNode({ group: 'totp', name: 'totp_unlink', inputType: 'submit', value: 'true' });

    const render = async (me: Me | null, sessions: MeSessions | null, nodes = [totp]) => {
        TestBed.configureTestingModule({ providers: provideAppTesting() });
        const fixture = TestBed.createComponent(AccountSummary);
        fixture.componentRef.setInput('me', me);
        fixture.componentRef.setInput('sessions', sessions);
        fixture.componentRef.setInput('cards', settingsCards(getFlow({ nodes })));
        await fixture.whenStable();

        return fixture.nativeElement as HTMLElement;
    };
    const rows = (element: HTMLElement) => [...element.querySelectorAll('ll-viewer-row')].map((row) => textOf(row));

    describe('AccountSummary instance', () => {
        it('should only show what is known', async () => {
            const element = await render(null, null, []);

            expect(rows(element)).toStrictEqual([]);
        });

        it('should ask to verify the address that is not', async () => {
            const addresses = [
                { value: 'ada@example.com', via: 'email', verified: true },
                { value: 'new@example.com', via: 'email', verified: false },
            ];

            const element = await render(getMe({ addresses }), null);

            expect(rows(element)[0]).toMatch(/Sin verificar$/);
            expect(textOf(element.querySelector('.account-summary__note'))).toBe('new@example.comVerificar ahora');
            expect(element.querySelector('a')?.getAttribute('href')).toBe('/verification');
        });

        it('should show the state of the account', async () => {
            const sessions = { current: getSession({ aal: 'aal2' }), others: [getSession()] };

            const element = await render(getMe(), sessions, [totpArmed]);

            expect(textOf(element.querySelector('ll-meter'))).toContain('2 de 2');
            expect(rows(element)[0]).toMatch(/Verificado$/);
            expect(rows(element)[1]).toMatch(/^Segundo factor/);
            expect(rows(element)[2]).toContain('Dos factores');
            expect(rows(element)[3]).toMatch(/1 ene, \d\d:00$/);
            expect(rows(element)[4]).toMatch(/1 ene 2026$/);
            expect(element.querySelector('.account-summary__note')).toBeNull();
        });

        it('should suggest a second factor when only the password protects the account', async () => {
            const element = await render(getMe(), null);

            expect(textOf(element.querySelector('ll-meter'))).toContain('1 de 2');
            expect(element.querySelector('.account-summary__note')).not.toBeNull();
        });
    });
});
