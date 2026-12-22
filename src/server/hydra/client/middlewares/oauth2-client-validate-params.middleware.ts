import { ValidateParams } from '../../../crosscutting/common/middlewares';

import { params } from '../schemas';

export class OAuth2ClientValidateParams extends ValidateParams {
    constructor() {
        super(params);
    }
}
