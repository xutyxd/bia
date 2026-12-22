import { getHydraError, TRUSTED_ISSUER_ID } from '@mocks/hydra.mock';
import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';
import { getTrustedJwtIssuerService } from '@mocks/trusted-jwt-issuer-service.mock';

import { ITrustedJwtIssuerController } from '../interfaces';

import { TrustedJwtIssuersController } from './trusted-jwt-issuers.controller';

describe('TrustedJwtIssuersController', () => {
    const trustedJwtIssuerService = getTrustedJwtIssuerService();
    const trustedJwtIssuerController = {} as ITrustedJwtIssuerController;
    const controller = new TrustedJwtIssuersController(
        trustedJwtIssuerService,
        trustedJwtIssuerController,
        getOryErrorService(),
    );

    describe('TrustedJwtIssuersController instance', () => {
        it('should nest the controller of one issuer', () => {
            expect(controller.subControllers).toStrictEqual([trustedJwtIssuerController]);
        });
    });

    describe('TrustedJwtIssuersController list', () => {
        it('should answer 500 when Hydra is down', async () => {
            const response = getResponse();
            trustedJwtIssuerService.list.mockRejectedValue(new Error('Hydra is down'));

            await controller.list(getRequest(), response);

            expect(response.status).toHaveBeenCalledWith(500);
        });

        it('should answer a page', async () => {
            const response = getResponse();
            const page = { data: [], nextPageToken: 'next' };
            trustedJwtIssuerService.list.mockResolvedValue(page);

            await controller.list(getRequest({ query: { issuer: 'https://issuer.example.com' } }), response);

            expect(trustedJwtIssuerService.list).toHaveBeenCalledWith({ issuer: 'https://issuer.example.com' });
            expect(response.status).toHaveBeenCalledWith(200);
            expect(response.send).toHaveBeenCalledWith(page);
        });
    });

    describe('TrustedJwtIssuersController create', () => {
        it('should answer 400 when Hydra rejects the key', async () => {
            const response = getResponse();
            trustedJwtIssuerService.create.mockRejectedValue(getHydraError(400));

            await controller.create(getRequest(), response);

            expect(response.status).toHaveBeenCalledWith(400);
        });

        it('should answer 409 when it is already trusted', async () => {
            const response = getResponse();
            trustedJwtIssuerService.create.mockRejectedValue(getHydraError(409));

            await controller.create(getRequest(), response);

            expect(response.status).toHaveBeenCalledWith(409);
        });

        it('should answer the trusted issuer', async () => {
            const response = getResponse();
            const body = { issuer: 'https://issuer.example.com' };
            trustedJwtIssuerService.create.mockResolvedValue({ id: TRUSTED_ISSUER_ID });

            await controller.create(getRequest({ body }), response);

            expect(trustedJwtIssuerService.create).toHaveBeenCalledWith(body);
            expect(response.status).toHaveBeenCalledWith(201);
            expect(response.send).toHaveBeenCalledWith({ id: TRUSTED_ISSUER_ID });
        });
    });
});
