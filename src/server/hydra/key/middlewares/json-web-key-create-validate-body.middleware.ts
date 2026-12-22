import { ValidateBody } from '../../../crosscutting/common/middlewares';

import { create } from '../schemas';

export class JsonWebKeyCreateValidateBody extends ValidateBody {
    constructor() {
        super(create);
    }
}
