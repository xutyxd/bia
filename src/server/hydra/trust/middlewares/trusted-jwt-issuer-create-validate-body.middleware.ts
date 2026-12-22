import { ValidateBody } from '../../../crosscutting/common/middlewares';

import { create } from '../schemas';

export class TrustedJwtIssuerCreateValidateBody extends ValidateBody {
    constructor() {
        super(create);
    }
}
