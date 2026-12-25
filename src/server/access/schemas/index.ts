import identitiesQuery from './access-identities-query.schema.json';
import levels from './access-levels.schema.json';
import profileParams from './access-profile-params.schema.json';

const update = {
    type: 'object',
    properties: {
        levels,
        profiles: { type: 'array', maxItems: 100, uniqueItems: true, items: profileParams.properties.profile },
    },
    minProperties: 1,
    additionalProperties: false,
};

const profileSave = {
    type: 'object',
    properties: { levels },
    required: ['levels'],
    additionalProperties: false,
};

export { identitiesQuery, profileParams, profileSave, update };
