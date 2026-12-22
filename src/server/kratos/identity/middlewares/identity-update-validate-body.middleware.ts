import { ValidateBody } from '../../../crosscutting/common/middlewares';

import { update } from '../schemas';

export class IdentityUpdateValidateBody extends ValidateBody {
    constructor() {
        super(update);
    }
}
