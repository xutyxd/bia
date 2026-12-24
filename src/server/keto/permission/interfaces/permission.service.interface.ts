import {
    ExpandTree,
    PermissionCheck,
    PermissionCheckBatch,
    PermissionCheckBatchResult,
    PermissionCheckResult,
} from '../../../../package';

import { IExpandRequest } from './expand-request.interface';

export interface IPermissionService {
    check: (check: PermissionCheck) => Promise<PermissionCheckResult>;
    /** One answer per check, in the same order */
    checkBatch: (checks: PermissionCheckBatch) => Promise<PermissionCheckBatchResult>;
    expand: (request: IExpandRequest) => Promise<ExpandTree>;
}
