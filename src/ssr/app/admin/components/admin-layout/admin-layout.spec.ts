import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getMe } from '@mocks/identity.mock';
import { textOf } from '@mocks/text.mock';

import { MeService } from '../../services/me.service';

import { AdminLayout } from './admin-layout';

describe('AdminLayout', () => {
    describe('AdminLayout instance', () => {
        it('should show who is logged in and the menu', async () => {
            const me = signal(getMe({ admin: true }));
            TestBed.configureTestingModule({
                providers: [...provideAppTesting(), { provide: MeService, useValue: { me } }],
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
                'Tuplas',
                'Comprobar permiso',
                'Árbol de permisos',
                'Namespaces',
                'Guías de uso',
            ]);
            expect(
                [...element.querySelectorAll('[s84Subheader]')].map((group) => group.textContent.trim()),
            ).toStrictEqual(['K // Usuarios', 'H // OAuth2', 'P // Permisos', 'D // Ayuda']);
            expect(element.querySelector('.admin__menu a[href="/guides/index.html"]')).not.toBeNull();
        });
    });
});
