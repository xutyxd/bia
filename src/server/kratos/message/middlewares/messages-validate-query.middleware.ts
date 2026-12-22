import { ValidateQuery } from '../../../crosscutting/common/middlewares';

import { query } from '../schemas';

export class MessagesValidateQuery extends ValidateQuery {
    constructor() {
        super(query);
    }
}
