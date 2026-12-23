import { Permission } from '../../../package';

import { IHTTPMiddleware } from '../../crosscutting/http-server/interfaces';

export interface IValidatePermission {
    /** Middleware that requires the permission or, without it, being an administrator */
    for: (permission?: Permission) => IHTTPMiddleware;
}
