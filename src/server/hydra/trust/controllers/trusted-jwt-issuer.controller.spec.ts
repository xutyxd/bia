import { getHydraError, TRUSTED_ISSUER_ID } from '@mocks/hydra.mock';
import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';
import { getTrustedJwtIssuerService } from '@mocks/trusted-jwt-issuer-service.mock';

import { TrustedJwtIssuerController } from './trusted-jwt-issuer.controller';

describe('TrustedJwtIssuerController', () => {
    const trustedJwtIssuerService = getTrustedJwtIssuerService();
    const controller = new TrustedJwtIssuerController(trustedJwtIssuerService, getOryErrorService());
    const params = { issuerId: TRUSTED_ISSUER_ID };

    describe('TrustedJwtIssuerController get', () => {
        it('should answer 404 when it does not exist', async () => {
            const response = getResponse();
            trustedJwtIssuerService.get.mockRejectedValue(getHydraError(404));

            await controller.get(getRequest({ params }), response);

            expect(response.status).toHaveBeenCalledWith(404);
        });

        it('should answer the issuer', async () => {
            const response = getResponse();
            trustedJwtIssuerService.get.mockResolvedValue({ id: TRUSTED_ISSUER_ID });

            await controller.get(getRequest({ params }), response);

            expect(trustedJwtIssuerService.get).toHaveBeenCalledWith(TRUSTED_ISSUER_ID);
            expect(response.status).toHaveBeenCalledWith(200);
            expect(response.send).toHaveBeenCalledWith({ id: TRUSTED_ISSUER_ID });
        });
    });

    describe('TrustedJwtIssuerController delete', () => {
        it('should answer 404 when it does not exist', async () => {
            const response = getResponse();
            trustedJwtIssuerService.delete.mockRejectedValue(getHydraError(404));

            await controller.delete(getRequest({ params }), response);

            expect(response.status).toHaveBeenCalledWith(404);
        });

        it('should stop trusting the issuer', async () => {
            const response = getResponse();

            await controller.delete(getRequest({ params }), response);

            expect(trustedJwtIssuerService.delete).toHaveBeenCalledWith(TRUSTED_ISSUER_ID);
            expect(response.status).toHaveBeenCalledWith(204);
        });
    });
});
