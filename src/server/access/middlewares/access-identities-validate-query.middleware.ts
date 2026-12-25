import { ValidateQuery } from '../../crosscutting/common/middlewares';

import { identitiesQuery } from '../schemas';

export class AccessIdentitiesValidateQuery extends ValidateQuery {
    constructor() {
        super(identitiesQuery);
    }
}
