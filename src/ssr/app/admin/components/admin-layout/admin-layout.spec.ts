import { TestBed } from '@angular/core/testing';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getMe } from '@mocks/identity.mock';
import { getMeService } from '@mocks/me-service.mock';
import { textOf } from '@mocks/text.mock';

import { MeService } from '../../services/me.service';

import { AdminLayout } from './admin-layout';

describe('AdminLayout', () => {
    describe('AdminLayout instance', () => {
        it('should show who is logged in and the menu', async () => {
            TestBed.configureTestingModule({
                providers: provideAppTesting(),
            });

            const fixture = TestBed.createComponent(AdminLayout);
            await fixture.whenStable();

            const element = fixture.nativeElement as HTMLElement;
            expect(element.querySelector('.app-header__name')?.textContent).toBe('ada@example.com');
            expect([...element.querySelectorAll('.admin__menu a')].map((link) => textOf(link))).toStrictEqual([
                'Identidades',
                'Sesiones',
                'Mensajes',
                'Clientes',
                'Consentimientos',
                'Claves de firma',
                'Emisores de confianza',
                'Tokens',
                'Grafo',
                'Tuplas',
                'Comprobar permiso',
                'Árbol de permisos',
                'Namespaces',
                'Accesos',
            ]);
            expect(
                [...element.querySelectorAll('[s84Subheader]')].map((group) => group.textContent.trim()),
            ).toStrictEqual(['K // Usuarios', 'H // OAuth2', 'P // Permisos', 'B // Bia']);
        });

        it('should only show the screens the user can see', async () => {
            const meService = getMeService(getMe({ permissions: ['sessions:view', 'keys:view'] }));
            TestBed.configureTestingModule({
                providers: [...provideAppTesting(), { provide: MeService, useValue: meService }],
            });

            const fixture = TestBed.createComponent(AdminLayout);
            await fixture.whenStable();

            const element = fixture.nativeElement as HTMLElement;
            expect([...element.querySelectorAll('.admin__menu a')].map((link) => textOf(link))).toStrictEqual([
                'Sesiones',
                'Claves de firma',
            ]);
            expect(element.querySelectorAll('[s84Subheader]')).toHaveLength(2);
        });
    });
});
