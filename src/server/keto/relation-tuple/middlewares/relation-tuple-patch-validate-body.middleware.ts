import { ValidateBody } from '../../../crosscutting/common/middlewares';

import { patch } from '../schemas';

export class RelationTuplePatchValidateBody extends ValidateBody {
    constructor() {
        super(patch);
    }
}
