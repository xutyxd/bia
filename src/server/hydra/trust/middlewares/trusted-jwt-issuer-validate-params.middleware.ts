import { ValidateParams } from '../../../crosscutting/common/middlewares';

import { params } from '../schemas';

export class TrustedJwtIssuerValidateParams extends ValidateParams {
    constructor() {
        super(params);
    }
}
