import { ValidateParams } from '../../../crosscutting/common/middlewares';

import { params } from '../schemas';

export class IdentityValidateParams extends ValidateParams {
    constructor() {
        super(params);
    }
}
