import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { of } from 'rxjs';

import { S84Dialog } from '@xutyxd/shell-84/dialog';

import { IdentityPage } from '@package';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getIdentity } from '@mocks/identity.mock';

import { IdentityList } from './identity-list';

describe('IdentityList', () => {
    let fixture: ComponentFixture<IdentityList>;
    let element: HTMLElement;
    let authApi: ReturnType<typeof getAuthApi>;

    const render = async (page: IdentityPage = { data: [getIdentity()] }) => {
        authApi.admin.kratos.identities.list.mockResolvedValue(page);
        fixture = TestBed.createComponent(IdentityList);
        element = fixture.nativeElement;
        await fixture.whenStable();
    };

    beforeEach(() => {
        authApi = getAuthApi();
        TestBed.configureTestingModule({ providers: provideAppTesting(authApi) });
    });

    describe('IdentityList instance', () => {
        it('should offer to retry when it fails', async () => {
            authApi.admin.kratos.identities.list.mockRejectedValueOnce(new Error('Any'));

            await render();

            expect(element.querySelector('[role=alert]')?.textContent).toContain('No se han podido cargar los datos.');
        });

        it('should say when there is nothing', async () => {
            await render({ data: [] });

            expect(element.querySelector('table')).toBeNull();
            expect(element.textContent).toContain('No hay identidades');
        });

        it('should show the identities', async () => {
            const inactive = getIdentity({
                id: 'other',
                state: 'inactive',
                traits: { username: 'bea' },
                addresses: [],
            });

            await render({ data: [getIdentity(), inactive] });

            const rows = [...element.querySelectorAll('tbody tr')].map((row) => row.textContent);
            expect(rows[0]).toContain('ada@example.com');
            expect(rows[0]).toContain('Activa');
            expect(rows[0]).toContain('Verificado');
            expect(rows[1]).toContain('bea');
            expect(rows[1]).toContain('Inactiva');
        });
    });

    describe('IdentityList search', () => {
        it('should search from the first page', async () => {
            await render({ data: [getIdentity()], nextPageToken: '2' });
            element.querySelector<HTMLButtonElement>('app-pager button:last-child')?.click();
            await fixture.whenStable();
            expect(authApi.admin.kratos.identities.list).toHaveBeenLastCalledWith({
                search: undefined,
                pageToken: '2',
            });

            const input = element.querySelector<HTMLInputElement>('app-search-field input')!;
            input.value = ' ada ';
            input.dispatchEvent(new Event('input'));

            await vi.waitFor(() =>
                expect(authApi.admin.kratos.identities.list).toHaveBeenLastCalledWith({
                    search: 'ada',
                    pageToken: undefined,
                }),
            );
        });
    });

    describe('IdentityList create', () => {
        it('should open the new identity', async () => {
            vi.spyOn(TestBed.inject(S84Dialog), 'open').mockReturnValue({ closed: of(getIdentity()) } as never);
            const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
            await render({ data: [] });

            element.querySelector<HTMLButtonElement>('header button')?.click();

            expect(navigate).toHaveBeenCalledWith(['/admin/kratos/identities', 'identity-id']);
        });
    });
});
