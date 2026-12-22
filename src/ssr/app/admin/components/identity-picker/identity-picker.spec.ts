import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Identity } from '@package';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getIdentity } from '@mocks/identity.mock';

import { IdentityPicker } from './identity-picker';

describe('IdentityPicker', () => {
    let fixture: ComponentFixture<IdentityPicker>;
    let element: HTMLElement;
    let authApi: ReturnType<typeof getAuthApi>;

    const search = async (text: string) => {
        const input = element.querySelector<HTMLInputElement>('app-search-field input')!;
        input.value = text;
        input.dispatchEvent(new Event('input'));
        await vi.waitFor(() => expect(authApi.admin.kratos.identities.list).toHaveBeenCalled());
        await fixture.whenStable();
    };

    beforeEach(async () => {
        authApi = getAuthApi();
        TestBed.configureTestingModule({ providers: provideAppTesting(authApi) });
        fixture = TestBed.createComponent(IdentityPicker);
        element = fixture.nativeElement;
        await fixture.whenStable();
    });

    describe('IdentityPicker instance', () => {
        it('should not search until something is written', () => {
            expect(authApi.admin.kratos.identities.list).not.toHaveBeenCalled();
            expect(element.querySelector('ul')).toBeNull();
            expect(element.querySelector('p')).toBeNull();
        });
    });

    describe('IdentityPicker search', () => {
        it('should say when it fails', async () => {
            authApi.admin.kratos.identities.list.mockRejectedValue(new Error('Any'));

            await search('ada');

            expect(element.querySelector('[role=alert]')?.textContent).toBe('No se han podido cargar los datos.');
        });

        it('should say when nobody matches', async () => {
            authApi.admin.kratos.identities.list.mockResolvedValue({ data: [] });

            await search('nobody');

            expect(element.textContent).toContain('Ninguna identidad coincide con la búsqueda.');
        });

        it('should find the identities and give the one picked', async () => {
            const picked: Identity[] = [];
            fixture.componentInstance.picked.subscribe((identity) => picked.push(identity));
            authApi.admin.kratos.identities.list.mockResolvedValue({ data: [getIdentity()] });

            await search(' ada ');
            element.querySelector<HTMLButtonElement>('li button')?.click();

            expect(authApi.admin.kratos.identities.list).toHaveBeenCalledWith({ search: 'ada' });
            expect(element.querySelector('li')?.textContent).toContain('ada@example.com');
            expect(picked).toStrictEqual([getIdentity()]);
        });
    });
});
