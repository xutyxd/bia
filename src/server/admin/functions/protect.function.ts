import { IValidatePermission } from '../../auth';
import { IHTTPController } from '../../crosscutting/http-server/interfaces';

/**
 * The same controller, and the ones below it, checking the permission of each route before anything else of the route.
 * A route that does not say its permission is only for administrators: forgetting it never opens anything
 */
export function protect(controller: IHTTPController, validatePermission: IValidatePermission): IHTTPController {
    const { path, middlewares, routes, subControllers } = controller;

    return {
        path,
        middlewares,
        routes: routes.map((route) => ({
            ...route,
            middlewares: {
                ...route.middlewares,
                before: [validatePermission.for(route.permission), ...(route.middlewares?.before ?? [])],
            },
        })),
        subControllers: subControllers?.map((child) => protect(child, validatePermission)),
    };
}
