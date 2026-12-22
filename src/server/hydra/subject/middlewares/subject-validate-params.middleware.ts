import { ValidateParams } from '../../../crosscutting/common/middlewares';

import { params } from '../schemas';

export class SubjectValidateParams extends ValidateParams {
    constructor() {
        super(params);
    }
}
