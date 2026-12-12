import type { CinemaTrailerScene } from '../data/campusExecutiveData';
import type { AppLanguage, TrailerAspect } from '../types/campus';
import { campusAudio } from './campusAudio';
import { drawQrCodeOnCanvas } from '../utils/miniQr';

export interface TrailerRecordResult {
  url: string;
  ext: 'mp4' | 'webm';
  mimeType: string;
}

const PORTAL_QR_URL = 'https://hasangroup.github.io/e-Campus-TSULBP';

function pickSupportedMimeType(): { mimeType: string; ext: 'mp4' | 'webm' } {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: '', ext: 'webm' };
  }
  const candidates: Array<{ mimeType: string; ext: 'mp4' | 'webm' }> = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  for (const cand of candidates) {
    if (MediaRecorder.isTypeSupported(cand.mimeType)) {
      return cand;
    }
  }
  return { mimeType: '', ext: 'webm' };
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width <= maxWidth) {
      line = test;
    } else {
      if (line) lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Browser-side zero-backend composited trailer exporter (3D WebGL + GTA overlays + Web Audio beat)
 * using Canvas captureStream(30) + MediaRecorder, supporting 9:16 Stories/Reels & 16:9 YouTube.
 */
export class TrailerVideoRecorder {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private active = false;
  private aspect: TrailerAspect = '9:16';
  private ext: 'mp4' | 'webm' = 'webm';
  private mimeType = 'video/webm';
  private activeStream: MediaStream | null = null;
  private lastUrl: string | null = null;
  private onFinishedCb: ((res: TrailerRecordResult) => void) | null = null;
  private onErrorCb: ((msg: string) => void) | null = null;

  public isRecording(): boolean {
    return this.active;
  }

  public getAspect(): TrailerAspect {
    return this.aspect;
  }

  public startRecording(opts: {
    aspect: TrailerAspect;
    onFinished: (res: TrailerRecordResult) => void;
    onError: (msg: string) => void;
  }): boolean {
    this.stopRecording(false);
    if (typeof MediaRecorder === 'undefined') {
      opts.onError('MediaRecorder not supported in this browser');
      return false;
    }

    this.aspect = opts.aspect;
    this.onFinishedCb = opts.onFinished;
    this.onErrorCb = opts.onError;
    this.chunks = [];

    const isVertical = opts.aspect === '9:16';
    const w = isVertical ? 720 : 1280;
    const h = isVertical ? 1280 : 720;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      opts.onError('2D canvas initialization failed');
      return false;
    }
    ctx.fillStyle = '#030712';
    ctx.fillRect(0, 0, w, h);

    this.canvas = canvas;
    this.ctx = ctx;

    const videoStream = canvas.captureStream(30);
    const audioStream = campusAudio.getRecordStream();
    const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];
    if (audioStream) {
      for (const aTrack of audioStream.getAudioTracks()) {
        tracks.push(aTrack);
      }
    }
    const combined = new MediaStream(tracks);
    this.activeStream = combined;

    const chosen = pickSupportedMimeType();
    this.ext = chosen.ext;
    this.mimeType = chosen.mimeType || 'video/webm';

    try {
      const rec = chosen.mimeType
        ? new MediaRecorder(combined, {
            mimeType: chosen.mimeType,
            videoBitsPerSecond: 4_500_000,
          })
        : new MediaRecorder(combined);

      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          this.chunks.push(ev.data);
        }
      };

      rec.onerror = () => {
        this.active = false;
        this.onErrorCb?.('MediaRecorder encoding failed');
      };

      rec.onstop = () => {
        const wasCancelled = !this.activeStream;
        const mime = this.mimeType;
        const ext = this.ext;
        const chunksCopy = this.chunks.slice();
        this.cleanupStreams();
        if (wasCancelled || chunksCopy.length === 0) return;

        const blob = new Blob(chunksCopy, { type: mime });
        if (this.lastUrl) {
          URL.revokeObjectURL(this.lastUrl);
        }
        const url = URL.createObjectURL(blob);
        this.lastUrl = url;

        // Auto-download ready file for Stories/Reels or YouTube/Telegram
        const a = document.createElement('a');
        a.href = url;
        a.download = `tsulbp-campus-trailer-${
          this.aspect === '9:16' ? 'stories-9x16' : '16x9'
        }.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        this.onFinishedCb?.({ url, ext, mimeType: mime });
      };

      this.recorder = rec;
      this.active = true;
      rec.start(250);
      return true;
    } catch {
      this.cleanupStreams();
      opts.onError('Failed to start browser video recording');
      return false;
    }
  }

  public stopRecording(emitFile = true): void {
    if (!this.active && !this.recorder) return;
    this.active = false;
    if (!emitFile) {
      this.cleanupStreams();
    }
    try {
      if (this.recorder && this.recorder.state !== 'inactive') {
        this.recorder.stop();
      }
    } catch {
      this.cleanupStreams();
    }
    this.recorder = null;
  }

  public drawFrame(
    webglCanvas: HTMLCanvasElement,
    scene: CinemaTrailerScene,
    localU: number,
    sceneIdx: number,
    lang: AppLanguage,
    totalProgress: number
  ): void {
    if (!this.active || !this.ctx || !this.canvas) return;
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const srcW = webglCanvas.width;
    const srcH = webglCanvas.height;
    if (srcW === 0 || srcH === 0) return;

    const barH = Math.round(h * (this.aspect === '9:16' ? 0.11 : 0.1));
    const viewH = h - barH * 2;

    // 1. Draw WebGL scene center-cropped (object-cover) inside active frame band
    const srcAspect = srcW / srcH;
    const dstAspect = w / viewH;
    let sx = 0;
    let sy = 0;
    let sw = srcW;
    let sh = srcH;
    if (srcAspect > dstAspect) {
      sw = Math.round(srcH * dstAspect);
      sx = Math.round((srcW - sw) * 0.5);
    } else {
      sh = Math.round(srcW / dstAspect);
      sy = Math.round((srcH - sh) * 0.5);
    }

    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(webglCanvas, sx, sy, sw, sh, 0, barH, w, viewH);

    // Subtle bottom cinema vignette for crisp headline contrast
    const grad = ctx.createLinearGradient(0, h - barH - 220, 0, h - barH);
    grad.addColorStop(0, 'rgba(2, 6, 23, 0)');
    grad.addColorStop(1, 'rgba(2, 6, 23, 0.88)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, h - barH - 220, w, 220);

    // 2. Rockstar / GTA transition flash & blackout curtain
    if (localU < 0.08) {
      const alpha = 1 - localU / 0.08;
      ctx.fillStyle = `rgba(2, 6, 23, ${alpha.toFixed(3)})`;
      ctx.fillRect(0, barH, w, viewH);
    } else if (sceneIdx < 3 && localU > 0.92) {
      const alpha = (localU - 0.92) / 0.08;
      ctx.fillStyle = `rgba(2, 6, 23, ${alpha.toFixed(3)})`;
      ctx.fillRect(0, barH, w, viewH);
    }

    // 3. Cinema Letterbox Bars
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, barH);
    ctx.fillRect(0, h - barH, w, barH);

    // 4. Top Cinema Branding Pill inside Letterbox
    ctx.fillStyle = '#f59e0b';
    ctx.font = `700 ${this.aspect === '9:16' ? 20 : 18}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('TSULBP • ДДҲБСТ', 32, Math.round(barH * 0.5));

    ctx.fillStyle = '#94a3b8';
    ctx.font = `600 ${this.aspect === '9:16' ? 17 : 15}px ui-monospace, monospace`;
    ctx.textAlign = 'right';
    ctx.fillText('CAM #0' + (sceneIdx + 1) + ' • 3D DIGITAL TWIN', w - 32, Math.round(barH * 0.5));

    // 5. Frame 4 Finale Scannable QR Card
    if (scene.showQrFinale && localU > 0.14) {
      const cardOpacity = Math.min(1, (localU - 0.14) / 0.25);
      ctx.save();
      ctx.globalAlpha = cardOpacity;
      const qrSize = this.aspect === '9:16' ? 210 : 165;
      const pad = 20;
      const cardW = qrSize + pad * 2;
      const cardH = qrSize + pad * 2 + 52;
      const cardX = Math.round((w - cardW) * 0.5);
      const cardY = this.aspect === '9:16' ? barH + 56 : barH + 34;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.97)';
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, 18);
      ctx.fill();

      drawQrCodeOnCanvas(ctx, PORTAL_QR_URL, cardX + pad, cardY + pad, qrSize);

      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.font = `800 ${this.aspect === '9:16' ? 16 : 14}px Inter, system-ui, sans-serif`;
      ctx.fillText(
        lang === 'ru'
          ? 'ОТКРОЙ КАМПУС В СМАРТФОНЕ'
          : lang === 'en'
            ? 'OPEN IN YOUR PHONE'
            : 'КАМПУСРО ДАР ТЕЛЕФОН КУШОЕД',
        w * 0.5,
        cardY + pad + qrSize + 8
      );
      ctx.fillStyle = '#0369a1';
      ctx.font = `600 12px ui-monospace, monospace`;
      ctx.fillText('hasangroup.github.io/e-Campus-TSULBP', w * 0.5, cardY + pad + qrSize + 30);
      ctx.restore();
    }

    // 6. Bold Rockstar / GTA Uppercase Headline + Subline
    const headline =
      lang === 'ru'
        ? scene.headlineRu
        : lang === 'en'
          ? scene.headlineEn
          : scene.headlineTj;
    const subline =
      lang === 'ru'
        ? scene.sublineRu
        : lang === 'en'
          ? scene.sublineEn
          : scene.sublineTj;

    const headFontPx = this.aspect === '9:16' ? 40 : 44;
    const subFontPx = this.aspect === '9:16' ? 22 : 21;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';

    ctx.font = `800 ${headFontPx}px Inter, system-ui, sans-serif`;
    const hLines = wrapLines(ctx, headline.toUpperCase(), w - 80);
    ctx.font = `500 ${subFontPx}px Inter, system-ui, sans-serif`;
    const sLines = wrapLines(ctx, subline, w - 96);

    const subBlockH = sLines.length * (subFontPx + 6);
    const headBaseY = h - barH - 28 - subBlockH;

    ctx.font = `800 ${headFontPx}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.92)';
    ctx.shadowBlur = 12;
    hLines.forEach((ln, i) => {
      const yPos = headBaseY - (hLines.length - 1 - i) * (headFontPx + 6);
      ctx.fillText(ln, w * 0.5, yPos);
    });

    ctx.font = `500 ${subFontPx}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = '#fde68a';
    sLines.forEach((ln, i) => {
      const yPos = h - barH - 22 - (sLines.length - 1 - i) * (subFontPx + 6);
      ctx.fillText(ln, w * 0.5, yPos);
    });
    ctx.shadowBlur = 0;

    // 7. Sleek Bottom Amber Progress Track
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(0, h - 5, w, 5);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, h - 5, Math.round(w * Math.max(0, Math.min(1, totalProgress))), 5);
  }

  private cleanupStreams(): void {
    if (this.activeStream) {
      for (const tr of this.activeStream.getVideoTracks()) {
        tr.stop();
      }
      this.activeStream = null;
    }
    this.canvas = null;
    this.ctx = null;
  }

  public dispose(): void {
    this.stopRecording(false);
    if (this.lastUrl) {
      URL.revokeObjectURL(this.lastUrl);
      this.lastUrl = null;
    }
  }
}
