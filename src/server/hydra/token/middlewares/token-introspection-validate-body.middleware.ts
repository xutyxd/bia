import { ValidateBody } from '../../../crosscutting/common/middlewares';

import { introspection } from '../schemas';

export class TokenIntrospectionValidateBody extends ValidateBody {
    constructor() {
        super(introspection);
    }
}
