import { Component, input } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { S84Badge } from '@xutyxd/shell-84/badge';
import { S84Button } from '@xutyxd/shell-84/button';
import { S84Icon } from '@xutyxd/shell-84/icon';
import { S84_TOOLBAR } from '@xutyxd/shell-84/toolbar';

import { LanguageSwitch } from '../language-switch/language-switch';
import { ThemeToggle } from '../theme-toggle/theme-toggle';

/** Top bar of every screen: brand, silkscreen code of the area, its links, language, scheme and sign out */
@Component({
    selector: 'app-header',
    imports: [...S84_TOOLBAR, LanguageSwitch, S84Badge, S84Button, S84Icon, ThemeToggle, TranslocoPipe],
    templateUrl: './app-header.html',
    styleUrl: './app-header.scss',
})
export class AppHeader {
    /** Silkscreen code of the area (`SYS.04 // CONSOLE`) */
    public readonly system = input.required<string>();
    /** Who is logged in */
    public readonly name = input<string | null>();
    /** Screens with a session can sign out */
    public readonly signOut = input(true);
    public readonly maxWidth = input('1040px');
}
