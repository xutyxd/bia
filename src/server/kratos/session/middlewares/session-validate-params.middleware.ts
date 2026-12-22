import { ValidateParams } from '../../../crosscutting/common/middlewares';

import { params } from '../schemas';

export class SessionValidateParams extends ValidateParams {
    constructor() {
        super(params);
    }
}
