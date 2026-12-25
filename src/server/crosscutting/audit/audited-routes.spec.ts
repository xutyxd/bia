import { Container } from 'inversify';

import { accessModule } from '../../access';
import { AdminTokens, adminModule } from '../../admin';
import { AuthTokens, authModule } from '../../auth';
import { FlowTokens, hydraModules } from '../../hydra';
import { ketoModules } from '../../keto';
import { kratosModules } from '../../kratos';

import { commonModule } from '../common';
import { EHTTPMethod } from '../http-server/enums/http-method.enum';
import { IHTTPController, IHTTPRoute } from '../http-server/interfaces';
import { oryModule } from '../ory';

/** Every route with its whole path */
function routesOf({ path, routes, subControllers = [] }: IHTTPController): IHTTPRoute[] {
    return [...routes, ...subControllers.flatMap(routesOf)].map((route) => ({
        ...route,
        path: `${path}${route.path ?? ''}`,
    }));
}

describe('Audited routes', () => {
    const container = new Container();
    container.load(
        commonModule,
        oryModule,
        authModule,
        ...kratosModules,
        ...hydraModules,
        ...ketoModules,
        accessModule,
        adminModule,
    );

    const routes = [AdminTokens.IAdminController, AuthTokens.IMeController, FlowTokens.IOAuth2FlowController]
        .flatMap((token) => routesOf(container.get<IHTTPController>(token)))
        .map((route) => ({ ...route, name: `${route.method} ${route.path}` }));

    it('should have everything that changes something', () => {
        const forgotten = routes.filter(({ method, audit }) => method !== EHTTPMethod.GET && !audit);

        // Only ask Keto: they are a POST because of their body
        expect(forgotten.map(({ name }) => name)).toStrictEqual([
            'post /api/admin/keto/check',
            'post /api/admin/keto/check/batch',
        ]);
    });

    it('should have the reads of sensitive data', () => {
        const reads = routes.filter(({ method, audit }) => method === EHTTPMethod.GET && audit);

        expect(reads.map(({ name }) => name).sort()).toStrictEqual([
            'get /api/admin/kratos/identities/:identityId',
            'get /api/admin/kratos/identities/:identityId/sessions',
            'get /api/admin/kratos/messages',
            'get /api/admin/kratos/sessions',
        ]);
    });
});
