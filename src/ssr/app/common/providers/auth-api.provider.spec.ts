import { TestBed } from '@angular/core/testing';

import { CommonTokens } from '../common.tokens';
import { NavigationService } from '../services/navigation.service';

import { provideAuthApi } from './auth-api.provider';

describe('provideAuthApi', () => {
    const navigationService = { toLogin: vi.fn() };
    const fetchMock = vi.fn();
    const getClient = () => {
        TestBed.configureTestingModule({
            providers: [provideAuthApi(), { provide: NavigationService, useValue: navigationService }],
        });

        return TestBed.inject(CommonTokens.AUTH_API);
    };
    const answer = (status: number) => fetchMock.mockResolvedValue(new Response('{}', { status }));

    beforeEach(() => {
        navigationService.toLogin.mockReset();
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('should leave to each screen what to do with other errors', async () => {
        answer(403);

        await expect(getClient().admin.kratos.sessions.list()).rejects.toThrow();

        expect(navigationService.toLogin).not.toHaveBeenCalled();
    });

    it('should not send to the login when the app only asks who the user is', async () => {
        answer(401);

        await expect(getClient().me.get()).rejects.toThrow();

        expect(navigationService.toLogin).not.toHaveBeenCalled();
    });

    it('should go to the login when the session is not valid anymore', async () => {
        answer(401);
        const client = getClient();

        await expect(client.admin.kratos.sessions.list()).rejects.toThrow();
        await expect(client.me.revokeOtherSessions()).rejects.toThrow();

        expect(navigationService.toLogin).toHaveBeenCalledTimes(2);
    });

    it('should call the server of the page', async () => {
        answer(200);

        await getClient().me.get();

        expect((fetchMock.mock.lastCall?.[0] as Request).url).toBe(`${location.origin}/api/me`);
    });
});
