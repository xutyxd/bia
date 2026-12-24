import { ValidateQuery } from '../../../crosscutting/common/middlewares';

import { graphQuery } from '../schemas';

export class GraphValidateQuery extends ValidateQuery {
    constructor() {
        super(graphQuery);
    }
}
