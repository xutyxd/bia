import { ValidateBody } from '../../../crosscutting/common/middlewares';

import { consentAccept } from '../schemas';

export class OAuth2ConsentAcceptValidateBody extends ValidateBody {
    constructor() {
        super(consentAccept);
    }
}
