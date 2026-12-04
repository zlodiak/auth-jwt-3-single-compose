import { Component } from '@angular/core';

@Component({
  selector: 'app-time-button',
  standalone: true,
  imports: [],
  templateUrl: './time-button.component.html',
  styleUrls: ['./time-button.component.scss']
})
export class TimeButtonComponent {
  showCurrentTime(): void {
    const now = new Date();
    const formatted = now.toLocaleString('ru-RU', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    alert(formatted);
  }
}
