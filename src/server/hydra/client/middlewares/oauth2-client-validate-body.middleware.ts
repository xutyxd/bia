import { ValidateBody } from '../../../crosscutting/common/middlewares';

import { body } from '../schemas';

export class OAuth2ClientValidateBody extends ValidateBody {
    constructor() {
        super(body);
    }
}
