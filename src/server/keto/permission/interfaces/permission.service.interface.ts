import { ExpandTree, PermissionCheck, PermissionCheckResult } from '../../../../package';

import { IExpandRequest } from './expand-request.interface';

export interface IPermissionService {
    check: (check: PermissionCheck) => Promise<PermissionCheckResult>;
    expand: (request: IExpandRequest) => Promise<ExpandTree>;
}
