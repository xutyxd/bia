import { Permission } from '../../../package';

import { IHTTPMiddleware } from '../../crosscutting/http-server/interfaces';

export interface IValidatePermission {
    /** Middleware that requires the permission (any of them, if several) or, without it, being an administrator */
    for: (permission?: Permission | Permission[]) => IHTTPMiddleware;
}
