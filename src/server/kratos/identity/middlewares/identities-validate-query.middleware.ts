import { ValidateQuery } from '../../../crosscutting/common/middlewares';

import { query } from '../schemas';

export class IdentitiesValidateQuery extends ValidateQuery {
    constructor() {
        super(query);
    }
}
