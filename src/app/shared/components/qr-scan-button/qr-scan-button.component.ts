import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  output,
  signal,
  viewChild,
} from '@angular/core';

@Component({
  selector: 'app-qr-scan-button',
  standalone: true,
  template: `
    <button
      type="button"
      class="qr-scan-trigger"
      (click)="startScanner(); $event.stopPropagation()"
      title="Scan QR code using camera"
      aria-label="Scan QR code"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round" d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 8h3v3H8zM14 8h2v2h-2zM8 14h2v2H8zM13 13h3v3h-3z" />
      </svg>
    </button>

    @if (scannerOpen() || scanError()) {
      <div class="qr-scan-backdrop" role="dialog" aria-modal="true" aria-label="QR Code Scanner" (click)="stopScanner()">
        <section class="qr-scan-modal" (click)="$event.stopPropagation()">
          <header class="qr-scan-modal-head">
            <div>
              <h2>Scan Item QR Code</h2>
              <p>Align the QR code label within the camera frame</p>
            </div>
            <button type="button" class="qr-scan-close" (click)="stopScanner()" aria-label="Close QR scanner">×</button>
          </header>

          @if (scanError()) {
            <div class="qr-scan-error" role="alert">
              <strong>Camera scanning unavailable</strong>
              <p>{{ scanError() }}</p>
            </div>
          } @else {
            <div class="qr-scan-video-wrap">
              <video #scannerVideo playsinline muted></video>
              <div class="qr-scan-reticle" aria-hidden="true"></div>
            </div>
            <p class="qr-scan-hint">Also works with USB/handheld QR scanners — just focus the search box and scan.</p>
          }
        </section>
      </div>
    }
  `,
  styles: [`
    :host {
      display: inline-flex;
      align-items: center;
      flex: 0 0 auto;
    }
    .qr-scan-trigger {
      display: inline-grid;
      place-items: center;
      width: 2.15rem;
      height: 2.15rem;
      border: 1px solid var(--border);
      border-radius: 0.5rem;
      background: var(--background);
      color: var(--muted-foreground);
      cursor: pointer;
      transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease;
    }
    .qr-scan-trigger:hover {
      background: color-mix(in oklab, var(--primary) 10%, var(--card));
      border-color: color-mix(in oklab, var(--primary) 40%, var(--border));
      color: var(--primary);
    }
    .qr-scan-trigger svg {
      width: 1rem;
      height: 1rem;
    }
    .qr-scan-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1100;
      display: grid;
      place-items: center;
      padding: 1rem;
      background: rgb(15 23 42 / 72%);
      backdrop-filter: blur(4px);
    }
    .qr-scan-modal {
      width: min(30rem, 96vw);
      border: 1px solid var(--border);
      border-radius: 1rem;
      background: var(--card);
      color: var(--foreground);
      padding: 1.15rem 1.25rem;
      box-shadow: 0 24px 60px rgb(0 0 0 / 35%);
    }
    .qr-scan-modal-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 0.75rem;
      margin-bottom: 0.85rem;
    }
    .qr-scan-modal-head h2 {
      margin: 0;
      font-size: 1rem;
      font-weight: 800;
    }
    .qr-scan-modal-head p {
      margin: 0.15rem 0 0;
      font-size: 0.75rem;
      color: var(--muted-foreground);
    }
    .qr-scan-close {
      display: grid;
      place-items: center;
      width: 1.85rem;
      height: 1.85rem;
      border: 1px solid var(--border);
      border-radius: 999px;
      background: var(--muted);
      color: var(--foreground);
      font-size: 1.15rem;
      line-height: 1;
      cursor: pointer;
    }
    .qr-scan-video-wrap {
      position: relative;
      overflow: hidden;
      border-radius: 0.75rem;
      background: #000;
    }
    .qr-scan-video-wrap video {
      display: block;
      width: 100%;
      max-height: 55vh;
      object-fit: cover;
    }
    .qr-scan-reticle {
      position: absolute;
      inset: 50% auto auto 50%;
      width: 11rem;
      height: 11rem;
      transform: translate(-50%, -50%);
      border: 2px solid color-mix(in oklab, var(--primary) 85%, #fff);
      border-radius: 0.85rem;
      box-shadow: 0 0 0 9999px rgb(0 0 0 / 32%);
      pointer-events: none;
    }
    .qr-scan-hint {
      margin: 0.75rem 0 0;
      text-align: center;
      font-size: 0.74rem;
      color: var(--muted-foreground);
    }
    .qr-scan-error {
      border: 1px solid color-mix(in oklab, var(--destructive) 35%, var(--border));
      border-radius: 0.75rem;
      background: color-mix(in oklab, var(--destructive) 8%, var(--card));
      padding: 0.9rem 1rem;
      color: var(--destructive);
      font-size: 0.8rem;
    }
    .qr-scan-error p {
      margin: 0.35rem 0 0;
      color: var(--foreground);
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QrScanButtonComponent implements OnDestroy {
  readonly scanned = output<string>();
  private readonly scannerVideo = viewChild<ElementRef<HTMLVideoElement>>('scannerVideo');
  private scannerStream: MediaStream | null = null;
  private scannerTimer: ReturnType<typeof setInterval> | null = null;

  protected readonly scannerOpen = signal(false);
  protected readonly scanError = signal('');

  ngOnDestroy(): void {
    this.stopScanner();
  }

  protected async startScanner(): Promise<void> {
    this.scanError.set('');
    if (!('BarcodeDetector' in window)) {
      this.scanError.set('Live camera QR detection is not supported in this browser. Type or scan directly into the search box using a QR/barcode reader.');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      this.scanError.set('Camera access requires HTTPS or localhost. You can type or scan directly into the search box.');
      return;
    }
    try {
      this.scannerStream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' } },
      });
      this.scannerOpen.set(true);
      setTimeout(() => {
        const video = this.scannerVideo()?.nativeElement;
        if (!video || !this.scannerStream) return;
        video.srcObject = this.scannerStream;
        void video.play();
        const Detector = (
          window as unknown as {
            BarcodeDetector: new (options: { formats: string[] }) => {
              detect(source: HTMLVideoElement): Promise<Array<{ rawValue: string }>>;
            };
          }
        ).BarcodeDetector;
        const detector = new Detector({ formats: ['qr_code', 'code_128', 'ean_13'] });
        this.scannerTimer = setInterval(() => {
          if (!video.videoWidth) return;
          void detector
            .detect(video)
            .then((codes) => {
              const value = codes[0]?.rawValue?.trim();
              if (!value) return;
              this.scanned.emit(value);
              this.stopScanner();
            })
            .catch(() => undefined);
        }, 400);
      });
    } catch {
      this.scanError.set('Unable to open the camera. Please check camera permission or type the QR code into the search field.');
      this.scannerOpen.set(false);
      this.scannerStream?.getTracks().forEach((track) => track.stop());
      this.scannerStream = null;
    }
  }

  protected stopScanner(): void {
    if (this.scannerTimer) clearInterval(this.scannerTimer);
    this.scannerTimer = null;
    this.scannerStream?.getTracks().forEach((track) => track.stop());
    this.scannerStream = null;
    this.scannerOpen.set(false);
    this.scanError.set('');
  }
}
