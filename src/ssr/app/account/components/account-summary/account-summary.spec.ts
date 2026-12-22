import { TestBed } from '@angular/core/testing';

import { Me, MeSessions } from '@package';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getMe, getSession } from '@mocks/identity.mock';

import { AccountSummary } from './account-summary';

describe('AccountSummary', () => {
    const render = async (me: Me, sessions: MeSessions | null) => {
        TestBed.configureTestingModule({ providers: provideAppTesting() });
        const fixture = TestBed.createComponent(AccountSummary);
        fixture.componentRef.setInput('me', me);
        fixture.componentRef.setInput('sessions', sessions);
        await fixture.whenStable();

        return fixture.nativeElement as HTMLElement;
    };
    const values = (element: HTMLElement) =>
        [...element.querySelectorAll('.account-summary__item')].map((item) =>
            [...item.children]
                .slice(1)
                .map((child) => [...child.childNodes].map((node) => node.textContent?.trim()).filter(Boolean).join(' '))
                .join(' '),
        );

    describe('AccountSummary instance', () => {
        it('should only show what is known', async () => {
            const element = await render(getMe({ addresses: [] }), null);

            expect(values(element)).toStrictEqual([]);
        });

        it('should ask to verify the address that is not', async () => {
            const addresses = [
                { value: 'ada@example.com', via: 'email', verified: true },
                { value: 'new@example.com', via: 'email', verified: false },
            ];

            const element = await render(getMe({ addresses }), null);

            expect(values(element)[0]).toBe('Sin verificar new@example.com Verificar ahora');
            expect(element.querySelector('a')?.getAttribute('href')).toBe('/verification');
        });

        it('should show the state of the account', async () => {
            const sessions = { current: getSession(), others: [getSession(), getSession()] };

            const element = await render(getMe(), sessions);

            expect(values(element)[0]).toBe('Verificado ada@example.com');
            expect(values(element)[1]).toMatch(/^2026-01-01 \d\d:00$/);
            expect(values(element)[2]).toBe('2026-01-01');
            expect(element.querySelector('a')).toBeNull();
        });
    });
});
