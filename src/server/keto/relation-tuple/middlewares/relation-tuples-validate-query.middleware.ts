import { ValidateQuery } from '../../../crosscutting/common/middlewares';

import { query } from '../schemas';

export class RelationTuplesValidateQuery extends ValidateQuery {
    constructor() {
        super(query);
    }
}
