import { ValidateQuery } from '../../../crosscutting/common/middlewares';

import { revokeQuery } from '../schemas';

export class SubjectRevokeConsentsValidateQuery extends ValidateQuery {
    constructor() {
        super(revokeQuery);
    }
}
