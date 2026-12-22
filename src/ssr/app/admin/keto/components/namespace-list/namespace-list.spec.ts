import { ComponentFixture, TestBed } from '@angular/core/testing';

import { KetoNamespace } from '@package';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getKetoNamespaces } from '@mocks/keto-app.mock';

import { NamespaceList } from './namespace-list';

describe('NamespaceList', () => {
    let fixture: ComponentFixture<NamespaceList>;
    let element: HTMLElement;
    let authApi: ReturnType<typeof getAuthApi>;

    const render = async (namespaces: KetoNamespace[] = getKetoNamespaces()) => {
        authApi.admin.keto.namespaces.mockResolvedValue(namespaces);
        fixture = TestBed.createComponent(NamespaceList);
        element = fixture.nativeElement;
        await fixture.whenStable();
    };

    beforeEach(() => {
        authApi = getAuthApi();
        TestBed.configureTestingModule({ providers: provideAppTesting(authApi) });
    });

    describe('NamespaceList instance', () => {
        it('should say it is loading', () => {
            authApi.admin.keto.namespaces.mockReturnValue(new Promise(() => undefined));
            fixture = TestBed.createComponent(NamespaceList);
            element = fixture.nativeElement;

            // Never stable: the model is still being loaded
            fixture.detectChanges();

            expect(element.textContent).toContain('Cargando…');
        });

        it('should offer to retry when it fails', async () => {
            authApi.admin.keto.namespaces.mockRejectedValueOnce(new Error('Any'));
            await render();
            expect(element.querySelector('[role=alert]')?.textContent).toContain('No se han podido cargar los datos.');

            element.querySelector<HTMLButtonElement>('[role=alert] button')?.click();
            await fixture.whenStable();

            expect(element.querySelectorAll('s84-card')).toHaveLength(3);
        });

        it('should say when the model is not known', async () => {
            await render([]);

            expect(element.textContent).toContain('KETO_NAMESPACES_FILE');
        });

        it('should show the model of permissions', async () => {
            await render();

            const cards = [...element.querySelectorAll('s84-card')];
            const badges = (card: Element) =>
                [...card.querySelectorAll('s84-badge')].map((badge) => badge.textContent.trim());
            expect(cards.map((card) => card.querySelector('h2')?.textContent)).toStrictEqual(['User', 'Group', 'Role']);
            expect(cards[0].textContent).toContain('Sin relaciones: solo se usa como sujeto.');
            expect([...cards[1].querySelectorAll('dt')].map((term) => term.textContent)).toStrictEqual([
                'members',
                'owners',
            ]);
            expect(badges(cards[1])).toStrictEqual(['User', 'Group#members', 'manage']);
            expect(cards[1].textContent).toContain('Permisos');
            expect(cards[2].textContent).not.toContain('Permisos');
        });
    });
});
