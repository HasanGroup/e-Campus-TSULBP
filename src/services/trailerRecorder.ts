import type { TrailerAspect } from '../types/campus';
import { campusAudio } from './campusAudio';

export interface TrailerRecordResult {
  url: string;
  ext: 'mp4' | 'webm';
  mimeType: string;
}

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

/**
 * Browser-side clean full-bleed 3D trailer exporter (3D WebGL + Web Audio soundtrack)
 * using Canvas captureStream + MediaRecorder, supporting 9:16 Reels/Stories & 16:9 widescreen
 * with zero overlaid text, letterbox bars, or watermarks in the recorded frame.
 */
export class TrailerVideoRecorder {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private active = false;
  private aspect: TrailerAspect = '9:16';
  private withSubtitles = true;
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
    withSubtitles: boolean;
    onFinished: (res: TrailerRecordResult) => void;
    onError: (msg: string) => void;
  }): boolean {
    this.stopRecording(false);
    if (typeof MediaRecorder === 'undefined') {
      opts.onError('MediaRecorder not supported in this browser');
      return false;
    }

    this.aspect = opts.aspect;
    this.withSubtitles = opts.withSubtitles;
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
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, w, h);

    this.canvas = canvas;
    this.ctx = ctx;

    const videoStream = canvas.captureStream(60);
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
            videoBitsPerSecond: 6_500_000,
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

        const a = document.createElement('a');
        a.href = url;
        const modeTag = this.withSubtitles ? 'reels' : 'clean';
        a.download = `tsulbp-detective-reels-${modeTag}-${
          this.aspect === '9:16' ? '9x16' : '16x9'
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

  /**
   * Copies center-cropped WebGL canvas frame edge-to-edge.
   * Draws Reels cinema subtitles ONLY when `withSubtitles` was chosen; otherwise 100% clean 3D frame.
   */
  public drawFrame(webglCanvas: HTMLCanvasElement, subtitleText?: string): void {
    if (!this.active || !this.ctx || !this.canvas) return;
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const srcW = webglCanvas.width;
    const srcH = webglCanvas.height;
    if (srcW === 0 || srcH === 0) return;

    const srcAspect = srcW / srcH;
    const dstAspect = w / h;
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

    ctx.drawImage(webglCanvas, sx, sy, sw, sh, 0, 0, w, h);

    if (this.withSubtitles && subtitleText) {
      this.drawReelsSubtitleCard(ctx, w, h, subtitleText);
    }
  }

  private drawReelsSubtitleCard(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    text: string
  ): void {
    const isVertical = h > w;
    const isLong = text.length > 95;
    const fontSize = isLong ? (isVertical ? 23 : 24) : isVertical ? 28 : 30;
    const lineHeight = Math.round(fontSize * 1.32);
    const maxTextWidth = Math.round(w * (isVertical ? 0.84 : 0.76));

    ctx.save();
    ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Word-wrap cleanly for 9:16 & 16:9 margins
    const words = text.split(' ');
    const lines: string[] = [];
    let cur = '';
    for (const word of words) {
      const test = cur ? `${cur} ${word}` : word;
      if (ctx.measureText(test).width > maxTextWidth && cur) {
        lines.push(cur);
        cur = word;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);

    let maxMeasured = 0;
    for (const ln of lines) {
      const m = ctx.measureText(ln).width;
      if (m > maxMeasured) maxMeasured = m;
    }

    const padX = 28;
    const padY = 18;
    const boxW = Math.min(w - 40, maxMeasured + padX * 2);
    const boxH = lines.length * lineHeight + padY * 2;
    const bottomSafe = isVertical ? Math.round(h * 0.14) : Math.round(h * 0.08);
    const bx = Math.round((w - boxW) * 0.5);
    const by = h - bottomSafe - boxH;
    const rad = 18;

    // Rounded dark cinema backing + warm amber border
    ctx.fillStyle = 'rgba(8, 13, 26, 0.84)';
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, rad);
    ctx.fill();

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    const startY = by + padY + lineHeight * 0.5;
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], w * 0.5, startY + i * lineHeight);
    }
    ctx.restore();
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
