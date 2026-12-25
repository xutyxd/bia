import { Component, input, model } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84ButtonToggle, S84ButtonToggleGroup } from '@xutyxd/shell-84/button-toggle';

import { AccessArea, AccessAreaName, AccessLevel, AccessLevels as Levels } from '@package';

/** What a profile already gives in an area */
export interface IProfileLevel {
    profile: string;
    level: AccessLevel;
}

/** A level for each area, saying in words what it lets do */
@Component({
    selector: 'app-access-levels',
    imports: [S84ButtonToggle, S84ButtonToggleGroup, TranslocoPipe],
    templateUrl: './access-levels.html',
    styleUrl: './access-levels.scss',
})
export class AccessLevels {
    public readonly areas = input.required<Pick<AccessArea, 'area' | 'levels'>[]>();
    public readonly levels = model.required<Levels>();
    /** Only administrators choose who can give access to an area, and who stops being able to */
    public readonly admin = input(false);
    public readonly profileLevels = input<Partial<Record<AccessAreaName, IProfileLevel>>>({});

    protected options({ levels }: Pick<AccessArea, 'levels'>, current: AccessLevel | 'none') {
        return ['none' as const, ...levels.filter((level) => this.admin() || level !== 'grant' || level === current)];
    }

    protected choose(area: AccessAreaName, level: unknown) {
        this.levels.update((levels) => ({ ...levels, [area]: level as AccessLevel | 'none' }));
    }
}
