import { CLIENT_ID, getHydraError, SUBJECT } from '@mocks/hydra.mock';
import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';
import { getSubjectService } from '@mocks/subject-service.mock';

import { SubjectController } from './subject.controller';

describe('SubjectController', () => {
    const subjectService = getSubjectService();
    const controller = new SubjectController(subjectService, getOryErrorService());
    const params = { subject: SUBJECT };

    describe('SubjectController listConsents', () => {
        it('should answer 500 when Hydra is down', async () => {
            const response = getResponse();
            subjectService.listConsents.mockRejectedValue(new Error('Hydra is down'));

            await controller.listConsents(getRequest({ params }), response);

            expect(response.status).toHaveBeenCalledWith(500);
        });

        it('should answer a page of consents', async () => {
            const response = getResponse();
            const page = { data: [], nextPageToken: 'next' };
            subjectService.listConsents.mockResolvedValue(page);

            await controller.listConsents(getRequest({ params, query: { pageToken: 'current' } }), response);

            expect(subjectService.listConsents).toHaveBeenCalledWith(SUBJECT, 'current');
            expect(response.status).toHaveBeenCalledWith(200);
            expect(response.send).toHaveBeenCalledWith(page);
        });
    });

    describe('SubjectController revokeConsents', () => {
        it('should answer 400 when Hydra rejects it', async () => {
            const response = getResponse();
            subjectService.revokeConsents.mockRejectedValue(getHydraError(400));

            await controller.revokeConsents(getRequest({ params }), response);

            expect(response.status).toHaveBeenCalledWith(400);
        });

        it('should revoke every consent without client', async () => {
            const response = getResponse();

            await controller.revokeConsents(getRequest({ params }), response);

            expect(subjectService.revokeConsents).toHaveBeenCalledWith(SUBJECT, undefined);
            expect(response.status).toHaveBeenCalledWith(204);
        });

        it('should revoke the consents of one client', async () => {
            const response = getResponse();

            await controller.revokeConsents(getRequest({ params, query: { clientId: CLIENT_ID } }), response);

            expect(subjectService.revokeConsents).toHaveBeenCalledWith(SUBJECT, CLIENT_ID);
            expect(response.status).toHaveBeenCalledWith(204);
        });
    });

    describe('SubjectController revokeLoginSessions', () => {
        it('should answer 500 when Hydra is down', async () => {
            const response = getResponse();
            subjectService.revokeLoginSessions.mockRejectedValue(new Error('Hydra is down'));

            await controller.revokeLoginSessions(getRequest({ params }), response);

            expect(response.status).toHaveBeenCalledWith(500);
        });

        it('should revoke the login sessions', async () => {
            const response = getResponse();

            await controller.revokeLoginSessions(getRequest({ params }), response);

            expect(subjectService.revokeLoginSessions).toHaveBeenCalledWith(SUBJECT);
            expect(response.status).toHaveBeenCalledWith(204);
        });
    });
});
