import { Access } from '@package';

import { IAccessPerson } from '../interfaces/access-person.interface';

import { highestLevel } from './highest-level.function';

/** The accesses the other way around: not who has each area, but what each person has */
export function toPeople({ areas, profiles }: Pick<Access, 'areas' | 'profiles'>): IAccessPerson[] {
    const people = new Map<string, IAccessPerson>();
    const find = (identity: IAccessPerson['identity']) => {
        const person = people.get(identity.id) ?? { identity, levels: {}, profiles: [] };
        people.set(identity.id, person);

        return person;
    };

    for (const { area, grants } of areas) {
        for (const { level, holder } of grants) {
            if (holder.identity) {
                const { levels } = find(holder.identity);
                Object.assign(levels, { [area]: highestLevel([levels[area], level]) });
            }
        }
    }

    for (const { name, members } of profiles) {
        members.forEach(({ identity }) => identity && find(identity).profiles.push(name));
    }

    const nameOf = ({ identity: { id, name } }: IAccessPerson) => name ?? id;

    return [...people.values()].sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
}
