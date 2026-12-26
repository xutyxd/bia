import { Component, input } from '@angular/core';

import { TranslocoPipe } from '@jsverse/transloco';

import { LlIconButton } from '@litline/design/button';
import { LlIcon } from '@litline/design/icon';
import { LL_TOOLBAR } from '@litline/design/toolbar';
import { LlTooltip } from '@litline/design/tooltip';

import { LanguageSwitch } from '../language-switch/language-switch';
import { LivingLogo } from '../living-logo/living-logo';
import { ThemeToggle } from '../theme-toggle/theme-toggle';

/** Top bar of the screens with a session: brand, its links, who is logged in, language, scheme and sign out */
@Component({
    selector: 'app-header',
    imports: [...LL_TOOLBAR, LanguageSwitch, LivingLogo, LlIcon, LlIconButton, LlTooltip, ThemeToggle, TranslocoPipe],
    templateUrl: './app-header.html',
    styleUrl: './app-header.scss',
})
export class AppHeader {
    /** Who is logged in */
    public readonly name = input<string | null>();
    /** Screens with a session can sign out */
    public readonly signOut = input(true);
    public readonly maxWidth = input('1080px');
}
