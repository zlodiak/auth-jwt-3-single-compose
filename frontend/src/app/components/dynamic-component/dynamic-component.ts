import { Component, OnDestroy } from '@angular/core';
import { interval, of } from 'rxjs';

@Component({
  selector: 'app-dynamic-component',
  imports: [],
  templateUrl: './dynamic-component.html',
  styleUrl: './dynamic-component.scss',
})
export class DynamicComponent implements OnDestroy {

  private largeBuffer: Uint8Array;
  millionElements: any[] | undefined;

  constructor() {
    this.largeBuffer = new Uint8Array(10 * 1024 * 1024);
    for (let i = 0; i < this.largeBuffer.length; i++) {
      this.largeBuffer[i] = Math.random() * 256;
    }
    this.millionElements?.concat(new Array(1000000000).fill(0));

    const obs = interval(1000);
    obs.subscribe((value)=>{
      console.warn(value);
    });

  }

  ngOnDestroy() {
    this.largeBuffer = new Uint8Array(0);
  }
}
