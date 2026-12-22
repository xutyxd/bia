import { ValidateParams } from '../../../crosscutting/common/middlewares';

import { params } from '../schemas';

export class FlowValidateParams extends ValidateParams {
    constructor() {
        super(params);
    }
}
