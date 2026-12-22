import { ValidateQuery } from '../../../crosscutting/common/middlewares';

import { query } from '../schemas';

export class SessionsValidateQuery extends ValidateQuery {
    constructor() {
        super(query);
    }
}
