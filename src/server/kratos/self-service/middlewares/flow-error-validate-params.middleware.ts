import { ValidateParams } from '../../../crosscutting/common/middlewares';

import { errorParams } from '../schemas';

export class FlowErrorValidateParams extends ValidateParams {
    constructor() {
        super(errorParams);
    }
}
