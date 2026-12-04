import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-load1',
  imports: [CommonModule],
  templateUrl: './load1.html',
  styleUrl: './load1.scss'
})
export class Load1Component {
  leakArray: string[][] = [];

  fillArray() {
    const largeData = new Array(1000000).fill('Имитация утечки памяти');
    this.leakArray.push(largeData);
  }
}
