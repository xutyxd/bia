import { IOAuth2ClientsController } from '../client';
import { IJsonWebKeysController } from '../key';
import { ISubjectController } from '../subject';
import { ITokensController } from '../token';
import { ITrustedJwtIssuersController } from '../trust';

import { HydraController } from './hydra.controller';

describe('HydraController', () => {
    describe('HydraController instance', () => {
        it('should hang from /hydra without routes of its own', () => {
            const controller = new HydraController(
                {} as IOAuth2ClientsController,
                {} as ISubjectController,
                {} as IJsonWebKeysController,
                {} as ITrustedJwtIssuersController,
                {} as ITokensController,
            );

            expect(controller.path).toBe('/hydra');
            expect(controller.routes).toStrictEqual([]);
        });

        it('should nest clients, subjects, keys, trusted issuers and tokens', () => {
            const clients = { path: '/clients' } as IOAuth2ClientsController;
            const subject = { path: '/subjects/:subject' } as ISubjectController;
            const keys = { path: '/keys' } as IJsonWebKeysController;
            const issuers = { path: '/trusted-issuers' } as ITrustedJwtIssuersController;
            const tokens = { path: '/tokens' } as ITokensController;

            const controller = new HydraController(clients, subject, keys, issuers, tokens);

            expect(controller.subControllers).toStrictEqual([clients, subject, keys, issuers, tokens]);
        });
    });
});
