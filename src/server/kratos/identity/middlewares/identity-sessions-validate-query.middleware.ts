import { ValidateQuery } from '../../../crosscutting/common/middlewares';

import { sessionsQuery } from '../schemas';

export class IdentitySessionsValidateQuery extends ValidateQuery {
    constructor() {
        super(sessionsQuery);
    }
}
