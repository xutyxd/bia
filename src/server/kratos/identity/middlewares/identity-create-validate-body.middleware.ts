import { ValidateBody } from '../../../crosscutting/common/middlewares';

import { create } from '../schemas';

export class IdentityCreateValidateBody extends ValidateBody {
    constructor() {
        super(create);
    }
}
