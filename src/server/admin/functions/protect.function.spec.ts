import { Permission } from '../../../package';

import { EHTTPMethod } from '../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPController, IHTTPMiddleware } from '../../crosscutting/http-server/interfaces';

import { protect } from './protect.function';

describe('protect', () => {
    const own: IHTTPMiddleware = { handle: vi.fn() };
    const guards = new Map<Permission | Permission[] | undefined, IHTTPMiddleware>();
    const validatePermission = {
        for: (permission?: Permission | Permission[]) => {
            const guard = { handle: vi.fn() };
            guards.set(permission, guard);

            return guard;
        },
    };
    const controller: IHTTPController = {
        path: '/clients',
        middlewares: { before: [own] },
        routes: [
            { method: EHTTPMethod.GET, action: vi.fn(), permission: 'clients:view', middlewares: { before: [own] } },
        ],
        subControllers: [{ path: '/:id', routes: [{ method: EHTTPMethod.DELETE, action: vi.fn() }] }],
    };

    it('should check the permission before the rest of the route, also below', () => {
        const { path, middlewares, routes, subControllers } = protect(controller, validatePermission);

        expect({ path, middlewares }).toStrictEqual({ path: '/clients', middlewares: { before: [own] } });
        expect(routes[0].middlewares?.before).toStrictEqual([guards.get('clients:view'), own]);
        // Without permission: only administrators
        expect(subControllers?.[0].routes[0].middlewares?.before).toStrictEqual([guards.get(undefined)]);
    });
});
