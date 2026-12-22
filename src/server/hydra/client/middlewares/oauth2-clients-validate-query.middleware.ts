import { ValidateQuery } from '../../../crosscutting/common/middlewares';

import { query } from '../schemas';

export class OAuth2ClientsValidateQuery extends ValidateQuery {
    constructor() {
        super(query);
    }
}
