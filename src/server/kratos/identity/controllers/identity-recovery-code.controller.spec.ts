import { getIdentityService } from '@mocks/identity-service.mock';
import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getOryError } from '@mocks/ory.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { IdentityRecoveryCodeController } from './identity-recovery-code.controller';

describe('IdentityRecoveryCodeController', () => {
    const identityService = getIdentityService();
    const controller = new IdentityRecoveryCodeController(identityService, getOryErrorService());
    const request = getRequest({ params: { identityId: 'user' } });

    describe('IdentityRecoveryCodeController create', () => {
        it('should answer 404 when the identity does not exist', async () => {
            const response = getResponse();
            identityService.recoveryCode.mockRejectedValue(getOryError(404));

            await controller.create(request, response);

            expect(response.status).toHaveBeenCalledWith(404);
        });

        it('should answer the code', async () => {
            const response = getResponse();
            const recoveryCode = { code: '123456', link: 'http://localhost' };
            identityService.recoveryCode.mockResolvedValue(recoveryCode);

            await controller.create(request, response);

            expect(identityService.recoveryCode).toHaveBeenCalledWith('user');
            expect(response.status).toHaveBeenCalledWith(201);
            expect(response.send).toHaveBeenCalledWith(recoveryCode);
        });
    });
});
