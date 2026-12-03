import { ChangeDetectionStrategy, Component, effect, input, signal } from '@angular/core';
import QRCode from 'qrcode';

@Component({
  selector: 'app-qr-code',
  standalone: true,
  template: `<img [src]="dataUrl()" [alt]="'QR code ' + value()" [style.width.px]="size()" [style.height.px]="size()" />`,
  styles: [`:host{display:inline-grid;place-items:center}img{display:block;max-width:100%;image-rendering:auto}`],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QrCodeComponent {
  readonly value = input.required<string>();
  readonly size = input(72);
  protected readonly dataUrl = signal('');

  constructor() {
    effect(() => {
      const value = this.value().trim();
      const width = this.size();
      if (!value) { this.dataUrl.set(''); return; }
      void QRCode.toDataURL(value, { width, margin: 1, errorCorrectionLevel: 'M' })
        .then((url) => this.dataUrl.set(url));
    });
  }
}
