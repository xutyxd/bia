import { ValidateQuery } from '../../../crosscutting/common/middlewares';

import { expandQuery } from '../schemas';

export class ExpandValidateQuery extends ValidateQuery {
    constructor() {
        super(expandQuery);
    }
}
