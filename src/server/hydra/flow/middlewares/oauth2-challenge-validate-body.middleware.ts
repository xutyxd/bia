import { ValidateBody } from '../../../crosscutting/common/middlewares';

import { challenge } from '../schemas';

export class OAuth2ChallengeValidateBody extends ValidateBody {
    constructor() {
        super(challenge);
    }
}
