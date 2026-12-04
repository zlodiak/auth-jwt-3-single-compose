import { Component, inject, model, computed, afterNextRender, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { ThemesService } from '../../services/themes.service';
import { map, switchMap } from 'rxjs/operators';
import { MessagesService } from '../../services/messages.service';


@Component({
  selector: 'app-blog',
  imports: [ReactiveFormsModule, FormsModule, CommonModule],
  templateUrl: './blog.html',
  styleUrl: './blog.scss'
})
export class BlogComponent {
  private themeService = inject(ThemesService);
  private messagesService = inject(MessagesService);

  inputThemeControl = new FormControl('');
  inputMessageControl = new FormControl('');

  theme = toSignal(this.inputThemeControl.valueChanges, { initialValue: '' });
  message = toSignal(this.inputMessageControl.valueChanges, { initialValue: '' });

  selectedThemeId = model('');

  canCreateMessage = computed(() => {
    const message = this.message()?.trim();
    const themeId = this.selectedThemeId();
    return !!message && !!themeId;
  });

  themes = toSignal(this.themeService.getThemes(), { initialValue: [] });

  messagesByTheme = toSignal(
    this.themeService.getEnabledThemes().pipe(
      map((themes: any[]) => themes.filter((t: any) => t.enabled)),
      switchMap((themes: any[]) =>
        this.messagesService.getMessagesForAllThemes(themes.map((t: any) => t._id)).pipe(
          map((messagesByTheme: Record<string, any[]>) => {
            const enabledIds = new Set(themes.map((t: any) => t._id));
            return Object.fromEntries(
              Object.entries(messagesByTheme).filter(([id]) => enabledIds.has(id))
            );
          })
        )
      )
    ),
    { initialValue: {} as Record<string, any[]> }
  );

  constructor() {
    afterNextRender(() => {
      this.themeService.loadThemes();
    });
  }

  createMessage() {
    const message = this.message()?.trim();
    if (!message) return;

    this.messagesService.createMessage(this.selectedThemeId(), message).subscribe(() => {
      this.themeService.loadThemes();
      this.inputMessageControl.setValue('');
    });
  }

  createTheme() {
    const themeName = this.theme()?.trim();
    if (!themeName) return;
    this.themeService.setTheme(themeName).subscribe(() => {
      this.themeService.loadThemes();
      this.inputThemeControl.setValue('');
    });
  }

  getThemeMessages(themeId: string) {
    return this.messagesService.getMessagesOfTheme(themeId);
  }
}
