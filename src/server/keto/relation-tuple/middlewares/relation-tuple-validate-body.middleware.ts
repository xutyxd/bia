import { ValidateBody } from '../../../crosscutting/common/middlewares';

import { tuple } from '../schemas';

export class RelationTupleValidateBody extends ValidateBody {
    constructor() {
        super(tuple);
    }
}
