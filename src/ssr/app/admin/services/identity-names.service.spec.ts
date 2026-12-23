import { TestBed } from '@angular/core/testing';

import { provideAppTesting } from '@mocks/app-testing.mock';
import { getAuthApi } from '@mocks/auth-api.mock';
import { getIdentity, getMe } from '@mocks/identity.mock';
import { getMeService } from '@mocks/me-service.mock';

import { IdentityNamesService } from './identity-names.service';
import { MeService } from './me.service';

const ADA = '097034f5-fcda-4a80-8b9d-d4d303f56c9f';
const BEA = '806c83ab-6d1d-4390-bbc0-fa91cdd1db5a';

describe('IdentityNamesService', () => {
    let authApi: ReturnType<typeof getAuthApi>;
    let service: IdentityNamesService;

    beforeEach(() => {
        authApi = getAuthApi();
        TestBed.configureTestingModule({ providers: provideAppTesting(authApi) });
        service = TestBed.inject(IdentityNamesService);
    });

    describe('IdentityNamesService get', () => {
        it('should not ask for what is not an id of an identity', async () => {
            const name = service.get('Group:devs');

            await Promise.resolve();

            expect(name()).toBeNull();
            expect(authApi.admin.kratos.identities.list).not.toHaveBeenCalled();
        });

        it('should not ask without permission to see identities', async () => {
            const { me } = TestBed.inject(MeService) as unknown as ReturnType<typeof getMeService>;
            me.set(getMe({ permissions: ['consents:view'] }));

            const name = service.get(ADA);
            await Promise.resolve();

            expect(name()).toBeNull();
            expect(authApi.admin.kratos.identities.list).not.toHaveBeenCalled();
        });

        it('should show the id again when the API fails, and ask again later', async () => {
            authApi.admin.kratos.identities.list.mockRejectedValueOnce(new Error('Any'));
            const name = service.get(ADA);

            await vi.waitFor(() => expect(name()).toBeNull());
            authApi.admin.kratos.identities.list.mockResolvedValue({ data: [getIdentity({ id: ADA })] });

            await vi.waitFor(() => expect(service.get(ADA)()).toStrictEqual(getIdentity({ id: ADA })));
            expect(authApi.admin.kratos.identities.list).toHaveBeenCalledTimes(2);
        });

        it('should resolve the ids asked together in one call, and remember them', async () => {
            authApi.admin.kratos.identities.list.mockResolvedValue({ data: [getIdentity({ id: ADA })] });

            const ada = service.get(ADA);
            const bea = service.get(BEA);
            expect(ada()).toBeUndefined();

            await vi.waitFor(() => expect(ada()).toStrictEqual(getIdentity({ id: ADA })));
            expect(bea()).toBeNull();
            expect(service.get(ADA)).toBe(service.get(ADA));
            expect(authApi.admin.kratos.identities.list).toHaveBeenCalledExactlyOnceWith({ ids: [ADA, BEA] });
        });
    });
});
