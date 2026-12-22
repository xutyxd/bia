import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getIdentity } from '@mocks/identity.mock';

import { IdentityRef } from './identity-ref';

const ADA = '097034f5-fcda-4a80-8b9d-d4d303f56c9f';

describe('IdentityRef', () => {
    let fixture: ComponentFixture<IdentityRef>;
    let element: HTMLElement;
    let authApi: ReturnType<typeof getAuthApi>;

    const render = async (id: string) => {
        fixture = TestBed.createComponent(IdentityRef);
        fixture.componentRef.setInput('id', id);
        element = fixture.nativeElement;
        await fixture.whenStable();
    };

    beforeEach(() => {
        authApi = getAuthApi();
        TestBed.configureTestingModule({ providers: provideAppTesting(authApi) });
    });

    describe('IdentityRef instance', () => {
        it('should show as it is what is not an identity', async () => {
            await render('Group:devs');

            expect(element.querySelector('a')).toBeNull();
            expect(element.querySelector('span')?.textContent).toBe('Group:devs');
            expect(element.querySelector('.identity-ref--loading')).toBeNull();
        });

        it('should show the id while it is resolved', async () => {
            authApi.admin.kratos.identities.list.mockReturnValue(new Promise(() => undefined));
            fixture = TestBed.createComponent(IdentityRef);
            fixture.componentRef.setInput('id', ADA);
            element = fixture.nativeElement;

            // Never stable: the identity is still being resolved
            fixture.detectChanges();

            expect(element.querySelector('.identity-ref--loading')?.textContent).toBe(ADA);
        });

        it('should show the identity with a link to it', async () => {
            authApi.admin.kratos.identities.list.mockResolvedValue({ data: [getIdentity({ id: ADA })] });

            await render(ADA);
            await vi.waitFor(() => expect(element.querySelector('a')).not.toBeNull());

            const link = element.querySelector('a');
            expect(link?.textContent).toBe('ada@example.com');
            expect(link?.getAttribute('href')).toBe(`/admin/kratos/identities/${ADA}`);
            expect(link?.title).toBe(ADA);
        });
    });
});
