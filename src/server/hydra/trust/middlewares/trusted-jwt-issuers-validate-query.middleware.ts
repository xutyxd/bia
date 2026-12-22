import { ValidateQuery } from '../../../crosscutting/common/middlewares';

import { query } from '../schemas';

export class TrustedJwtIssuersValidateQuery extends ValidateQuery {
    constructor() {
        super(query);
    }
}
