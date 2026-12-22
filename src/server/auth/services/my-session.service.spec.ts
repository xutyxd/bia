import { getKratosSession, SESSION_ID } from '@mocks/ory.mock';

import { MySessionService } from './my-session.service';

describe('MySessionService', () => {
    const frontendApi = { listMySessions: vi.fn(), disableMyOtherSessions: vi.fn(), disableMySession: vi.fn() };
    const service = new MySessionService(frontendApi);

    describe('MySessionService listOthers', () => {
        it('should return the sessions of the cookie', async () => {
            frontendApi.listMySessions.mockResolvedValue([getKratosSession()]);

            const sessions = await service.listOthers('cookie');

            expect(sessions.map(({ id }) => id)).toStrictEqual([SESSION_ID]);
            expect(frontendApi.listMySessions).toHaveBeenCalledWith({ cookie: 'cookie', perPage: 250 });
        });
    });

    describe('MySessionService revokeOthers', () => {
        it('should act with the cookie of the user', async () => {
            await service.revokeOthers('cookie');

            expect(frontendApi.disableMyOtherSessions).toHaveBeenCalledWith({ cookie: 'cookie' });
        });
    });

    describe('MySessionService revoke', () => {
        it('should act with the cookie of the user, so it can not revoke sessions of others', async () => {
            await service.revoke(SESSION_ID, 'cookie');

            expect(frontendApi.disableMySession).toHaveBeenCalledWith({ id: SESSION_ID, cookie: 'cookie' });
        });
    });
});
