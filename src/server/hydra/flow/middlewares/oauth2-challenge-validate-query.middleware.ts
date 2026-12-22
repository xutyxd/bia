import { ValidateQuery } from '../../../crosscutting/common/middlewares';

import { challenge } from '../schemas';

export class OAuth2ChallengeValidateQuery extends ValidateQuery {
    constructor() {
        super(challenge);
    }
}
