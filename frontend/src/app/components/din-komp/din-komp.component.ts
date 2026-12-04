import { Component, ViewChild, ViewContainerRef, ComponentRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DynamicComponent } from '../dynamic-component/dynamic-component';

@Component({
  selector: 'app-din-komp',
  imports: [CommonModule],
  templateUrl: './din-komp.html',
  styleUrl: './din-komp.scss'
})
export class DinKompComponent {

    @ViewChild('dinamic', { read: ViewContainerRef })
    private viewRef: ViewContainerRef | undefined;

  private components: { ref: ComponentRef<DynamicComponent>; index: number }[] = [];

  create() {
    if (!this.viewRef) return;
    const ref = this.viewRef.createComponent(DynamicComponent);
    this.components.push({ ref, index: this.viewRef.length - 1 });
  }

  delete() {
    if (this.components.length > 0 && this.viewRef) {
      const { ref, index } = this.components.pop()!;
      this.viewRef.remove(index);
      ref.destroy();
    }
  }

  deleteAll() {
    this.components = [];
    this.viewRef?.clear();
  }
}
