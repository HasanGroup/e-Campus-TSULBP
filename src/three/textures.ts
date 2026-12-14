import * as THREE from 'three';

export class TextureRegistry {
  private textures: THREE.Texture[] = [];

  track<T extends THREE.Texture>(tex: T): T {
    this.textures.push(tex);
    return tex;
  }

  disposeAll(): void {
    for (const tex of this.textures) {
      tex.dispose();
    }
    this.textures = [];
  }
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  registry: TextureRegistry,
  maxAnisotropy: number,
  options?: {
    isColor?: boolean;
    repeatX?: number;
    repeatY?: number;
  }
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace =
    options?.isColor === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  if (options?.repeatX || options?.repeatY) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(options.repeatX ?? 1, options.repeatY ?? 1);
  }
  tex.needsUpdate = true;
  return registry.track(tex);
}

export interface FacadeTexturePair {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  metalnessMap: THREE.CanvasTexture;
}

export interface PbrTextureTriple {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

export function createFacadeTextures(
  registry: TextureRegistry,
  maxAnisotropy: number,
  opts: {
    wallHex: string;
    corniceHex?: string;
    plinthHex?: string;
    windowHex?: string;
    stories: number;
    bays: number;
    pilasters?: boolean;
    seed?: number;
  }
): FacadeTexturePair {
  const width = 512;
  const height = 512;

  const albedo = document.createElement('canvas');
  albedo.width = width;
  albedo.height = height;
  const ctx = albedo.getContext('2d')!;

  const emissive = document.createElement('canvas');
  emissive.width = width;
  emissive.height = height;
  const eCtx = emissive.getContext('2d')!;

  const rough = document.createElement('canvas');
  rough.width = width;
  rough.height = height;
  const rCtx = rough.getContext('2d')!;

  const metal = document.createElement('canvas');
  metal.width = width;
  metal.height = height;
  const mCtx = metal.getContext('2d')!;

  // Base cream-beige travertine stucco wall with subtle ashlar stone courses
  ctx.fillStyle = opts.wallHex;
  ctx.fillRect(0, 0, width, height);

  // Plaster roughness (~0.84 matte) and non-metallic (~0.02)
  rCtx.fillStyle = 'rgb(214,214,214)';
  rCtx.fillRect(0, 0, width, height);
  mCtx.fillStyle = 'rgb(5,5,5)';
  mCtx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(110, 86, 48, 0.1)';
  ctx.lineWidth = 1;
  for (let y = 0; y < height; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Subtle architectural plaster & travertine mineral grain in albedo + roughness
  let s = opts.seed ?? 17;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < 2400; i++) {
    const gx = rand() * width;
    const gy = rand() * height;
    const bright = rand() > 0.5;
    ctx.fillStyle = bright ? 'rgba(255,252,244,0.055)' : 'rgba(72,52,28,0.048)';
    ctx.fillRect(gx, gy, 2, 2);
    rCtx.fillStyle = bright ? 'rgb(200,200,200)' : 'rgb(232,232,232)';
    rCtx.fillRect(gx, gy, 2, 2);
  }

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, width, height);

  const plinthH = opts.plinthHex ? height * 0.08 : 0;
  if (opts.plinthHex) {
    ctx.fillStyle = opts.plinthHex;
    ctx.fillRect(0, height - plinthH, width, plinthH);
    rCtx.fillStyle = 'rgb(225,225,225)';
    rCtx.fillRect(0, height - plinthH, width, plinthH);
  }

  const usableH = height - plinthH;
  const floorH = usableH / opts.stories;
  const bayW = width / opts.bays;
  const corniceColor = opts.corniceHex ?? '#f5f2eb';
  const windowColor = opts.windowHex ?? '#356691';

  for (let f = 0; f < opts.stories; f++) {
    const floorTop = f * floorH;

    // Inter-floor stone cornice band
    ctx.fillStyle = corniceColor;
    ctx.fillRect(0, floorTop, width, Math.max(4, floorH * 0.11));
    rCtx.fillStyle = 'rgb(185,185,185)';
    rCtx.fillRect(0, floorTop, width, Math.max(4, floorH * 0.11));

    for (let b = 0; b < opts.bays; b++) {
      const bx = b * bayW;

      // Optional vertical white pilaster between bays
      if (opts.pilasters && b > 0 && b % 2 === 0) {
        ctx.fillStyle = corniceColor;
        ctx.fillRect(bx - 3, 0, 6, usableH);
        rCtx.fillStyle = 'rgb(185,185,185)';
        rCtx.fillRect(bx - 3, 0, 6, usableH);
      }

      const wx = bx + bayW * 0.19;
      const wy = floorTop + floorH * 0.22;
      const ww = bayW * 0.62;
      const wh = floorH * 0.62;

      // Deep architectural recess shadow around window reveal
      ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
      ctx.fillRect(wx - 4, wy - 4, ww + 6, wh + 6);

      // Outer window frame & lower stone sill
      ctx.fillStyle = '#ece9e1';
      ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(wx - 4, wy + wh + 2, ww + 8, Math.max(3, floorH * 0.06));
      rCtx.fillStyle = 'rgb(165,165,165)';
      rCtx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);

      // Architectural tinted glazing with sky reflection gradient + glossy roughness/metalness
      const grad = ctx.createLinearGradient(wx, wy, wx + ww * 0.35, wy + wh);
      grad.addColorStop(0, windowColor);
      grad.addColorStop(0.55, '#1d3c63');
      grad.addColorStop(1, '#10243d');
      ctx.fillStyle = grad;
      ctx.fillRect(wx, wy, ww, wh);

      // Subtle interior depth curtain / blind bands
      ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.fillRect(wx + 2, wy + 2, ww - 4, wh * 0.26);

      // Diagonal sky reflection highlight
      ctx.fillStyle = 'rgba(204, 235, 255, 0.22)';
      ctx.beginPath();
      ctx.moveTo(wx + 2, wy + 2);
      ctx.lineTo(wx + ww * 0.56, wy + 2);
      ctx.lineTo(wx + ww * 0.22, wy + wh - 2);
      ctx.lineTo(wx + 2, wy + wh - 2);
      ctx.closePath();
      ctx.fill();

      // Glazing PBR response: low roughness (0.10 -> ~26) & subtle reflectivity metalness (0.20 -> ~51)
      rCtx.fillStyle = 'rgb(26,26,26)';
      rCtx.fillRect(wx + 1, wy + 1, ww - 2, wh - 2);
      mCtx.fillStyle = 'rgb(52,52,52)';
      mCtx.fillRect(wx + 1, wy + 1, ww - 2, wh - 2);

      // Mullion crossbars
      ctx.fillStyle = 'rgba(241, 245, 249, 0.86)';
      ctx.fillRect(wx + ww * 0.5 - 1, wy, 2, wh);
      ctx.fillRect(wx, wy + wh * 0.4, ww, 1.8);
      rCtx.fillStyle = 'rgb(140,140,140)';
      rCtx.fillRect(wx + ww * 0.5 - 1, wy, 2, wh);
      rCtx.fillRect(wx, wy + wh * 0.4, ww, 1.8);

      // Nighttime interior room illumination (~68% occupancy)
      const litRoll = rand();
      if (litRoll > 0.3) {
        const warmth =
          litRoll > 0.78
            ? '#ffe7a3'
            : litRoll > 0.52
              ? '#ffd27d'
              : '#9fd3ff';
        eCtx.fillStyle = warmth;
        eCtx.fillRect(wx + 1, wy + 1, ww - 2, wh - 2);
      }
    }
  }

  return {
    map: finalizeTexture(albedo, registry, maxAnisotropy, { isColor: true }),
    emissiveMap: finalizeTexture(emissive, registry, maxAnisotropy, {
      isColor: true,
    }),
    roughnessMap: finalizeTexture(rough, registry, maxAnisotropy, {
      isColor: false,
    }),
    metalnessMap: finalizeTexture(metal, registry, maxAnisotropy, {
      isColor: false,
    }),
  };
}

export function createRectorateSignTexture(
  registry: TextureRegistry,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f2756';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Gold architectural cornice trim lines
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, canvas.width, 11);
  ctx.fillRect(0, canvas.height - 11, canvas.width, 11);

  ctx.fillStyle = '#fef08a';
  ctx.font = '800 54px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    'ДДҲБСТ · ТГУПБП  |  ДОНИШГОҲИ ДАВЛАТИИ ҲУҚУҚ, БИЗНЕС ВА СИЁСАТИ ТОҶИКИСТОН',
    canvas.width / 2,
    canvas.height / 2 + 2
  );

  return finalizeTexture(canvas, registry, maxAnisotropy, { isColor: true });
}

export function createBlueBannerTexture(
  registry: TextureRegistry,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#1d4ed8');
  grad.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Gold border
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 14;
  ctx.strokeRect(16, 16, 480, 480);

  // Stylized emblem circle
  ctx.beginPath();
  ctx.arc(256, 178, 72, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#fde68a';
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 44px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ДДҲБСТ', 256, 192);

  ctx.font = '600 26px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillStyle = '#e0f2fe';
  ctx.fillText('ХУҶАНД · 1993', 256, 315);
  ctx.font = '500 22px "DM Sans", Arial, sans-serif';
  ctx.fillStyle = '#fde68a';
  ctx.fillText('ИЛМ · МАЪРИФАТ · ПЕШРАФТ', 256, 368);

  return finalizeTexture(canvas, registry, maxAnisotropy, { isColor: true });
}

export function createTajikistanFlagTexture(
  registry: TextureRegistry,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Red (2/7), White (3/7), Green (2/7)
  const redH = (2 / 7) * 256;
  const whiteH = (3 / 7) * 256;

  ctx.fillStyle = '#cc0000';
  ctx.fillRect(0, 0, 512, redH);

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, redH, 512, whiteH);

  ctx.fillStyle = '#006600';
  ctx.fillRect(0, redH + whiteH, 512, redH + 2);

  // Golden crown & 7 stars
  ctx.fillStyle = '#f8c300';
  ctx.beginPath();
  ctx.arc(256, 146, 20, Math.PI, 0, false);
  ctx.lineTo(276, 154);
  ctx.lineTo(236, 154);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 7; i++) {
    const angle = Math.PI + ((i + 0.5) / 7) * Math.PI;
    const sx = 256 + Math.cos(angle) * 34;
    const sy = 142 + Math.sin(angle) * 26;
    ctx.beginPath();
    ctx.arc(sx, sy, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(canvas, registry, maxAnisotropy, { isColor: true });
}

export function createUniversityFlagTexture(
  registry: TextureRegistry,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, '#0c2d6b');
  grad.addColorStop(0.55, '#17489e');
  grad.addColorStop(1, '#092150');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Gold horizontal ceremonial trim bands
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 512, 12);
  ctx.fillRect(0, 244, 512, 12);

  // Circular emblem ring
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(196, 128, 62, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(254, 240, 138, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(196, 128, 50, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#fef08a';
  ctx.font = '800 28px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ДДҲБСТ', 196, 136);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.font = '800 32px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('TSULBP', 284, 108);

  ctx.fillStyle = '#fde047';
  ctx.font = '700 20px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('ТГУПБП · 1993', 284, 142);

  ctx.fillStyle = '#bae6fd';
  ctx.font = '600 16px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('ХУҶАНД · ХУДЖАНД', 284, 174);

  return finalizeTexture(canvas, registry, maxAnisotropy, { isColor: true });
}

export function createGateOrnamentTexture(
  registry: TextureRegistry,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#d9822b';
  ctx.fillRect(0, 0, 1024, 256);

  // White Tajik geometric frieze pattern
  ctx.strokeStyle = 'rgba(255, 250, 240, 0.85)';
  ctx.lineWidth = 4;
  for (let x = 32; x < 1024; x += 64) {
    ctx.strokeRect(x - 18, 32, 36, 36);
    ctx.save();
    ctx.translate(x, 50);
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-14, -14, 28, 28);
    ctx.restore();
  }

  // Top & bottom trim bands
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(0, 0, 1024, 14);
  ctx.fillRect(0, 242, 1024, 14);

  // Central golden crest medallion
  ctx.beginPath();
  ctx.arc(512, 148, 42, 0, Math.PI * 2);
  ctx.fillStyle = '#f59e0b';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#fef3c7';
  ctx.stroke();

  ctx.fillStyle = '#7c2d12';
  ctx.font = '700 22px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ДДҲБСТ', 512, 149);

  return finalizeTexture(canvas, registry, maxAnisotropy, { isColor: true });
}

export function createStadiumPitchTexture(
  registry: TextureRegistry,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1536;
  const ctx = canvas.getContext('2d')!;

  // Mowed grass stripes
  const stripeCount = 14;
  const stripeH = canvas.height / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f7d44' : '#378c4e';
    ctx.fillRect(0, i * stripeH, canvas.width, stripeH + 1);
  }

  // Crisp white regulation pitch lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 10;

  const pad = 64;
  const pw = canvas.width - pad * 2;
  const ph = canvas.height - pad * 2;

  ctx.strokeRect(pad, pad, pw, ph);

  // Halfway line & center circle
  ctx.beginPath();
  ctx.moveTo(pad, canvas.height / 2);
  ctx.lineTo(canvas.width - pad, canvas.height / 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 130, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  // North & South penalty boxes
  const boxW = pw * 0.56;
  const boxH = 210;
  const goalBoxW = pw * 0.28;
  const goalBoxH = 85;

  ctx.strokeRect((canvas.width - boxW) / 2, pad, boxW, boxH);
  ctx.strokeRect((canvas.width - goalBoxW) / 2, pad, goalBoxW, goalBoxH);

  ctx.strokeRect((canvas.width - boxW) / 2, canvas.height - pad - boxH, boxW, boxH);
  ctx.strokeRect(
    (canvas.width - goalBoxW) / 2,
    canvas.height - pad - goalBoxH,
    goalBoxW,
    goalBoxH
  );

  // Penalty arcs & spots
  ctx.beginPath();
  ctx.arc(canvas.width / 2, pad + 150, 95, 0.22 * Math.PI, 0.78 * Math.PI);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(
    canvas.width / 2,
    canvas.height - pad - 150,
    95,
    1.22 * Math.PI,
    1.78 * Math.PI
  );
  ctx.stroke();

  for (const py of [pad + 142, canvas.height - pad - 142]) {
    ctx.beginPath();
    ctx.arc(canvas.width / 2, py, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Four regulation corner arcs
  const cornerR = 34;
  ctx.beginPath();
  ctx.arc(pad, pad, cornerR, 0, Math.PI * 0.5);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(canvas.width - pad, pad, cornerR, Math.PI * 0.5, Math.PI);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(canvas.width - pad, canvas.height - pad, cornerR, Math.PI, Math.PI * 1.5);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(pad, canvas.height - pad, cornerR, Math.PI * 1.5, Math.PI * 2);
  ctx.stroke();

  return finalizeTexture(canvas, registry, maxAnisotropy, { isColor: true });
}

export function createRunningTrackTexture(
  registry: TextureRegistry,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#b4533b';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle rubberized tartan texture
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(60,15,10,0.05)';
    ctx.fillRect((i * 73) % 512, (i * 137) % 512, 2, 2);
  }

  // Lane markings
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 3;
  for (let y = 64; y < 512; y += 85) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  return finalizeTexture(canvas, registry, maxAnisotropy, {
    isColor: true,
    repeatX: 4,
    repeatY: 4,
  });
}

export function createPoolMosaicTexture(
  registry: TextureRegistry,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(0, 0, 256, 256);

  const step = 16;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const shade = ((x * 7 + y * 13) % 5) * 8;
      ctx.fillStyle = `rgb(${14 + shade}, ${155 + shade}, ${225 + (shade % 20)})`;
      ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
    }
  }

  return finalizeTexture(canvas, registry, maxAnisotropy, {
    isColor: true,
    repeatX: 3,
    repeatY: 2,
  });
}

export function createCrosswalkTexture(
  registry: TextureRegistry,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 256, 128);

  ctx.fillStyle = '#f8fafc';
  for (let x = 14; x < 245; x += 36) {
    ctx.fillRect(x, 12, 18, 104);
  }

  return finalizeTexture(canvas, registry, maxAnisotropy, { isColor: true });
}

export function createArchitecturalBaseTexture(
  registry: TextureRegistry,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#d7d3c8';
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle architectural survey grid
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.14)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 1024; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 1024);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(1024, i);
    ctx.stroke();
  }

  // Subtle ground grain
  for (let i = 0; i < 4000; i++) {
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(51,65,85,0.04)';
    ctx.fillRect((i * 193) % 1024, (i * 311) % 1024, 2, 2);
  }

  return finalizeTexture(canvas, registry, maxAnisotropy, {
    isColor: true,
    repeatX: 6,
    repeatY: 6,
  });
}

export function createRoofTileTexture(
  registry: TextureRegistry,
  maxAnisotropy: number,
  baseHex = '#9e2a22'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Standing-seam metal / shingle courses
  const cols = 18;
  const rows = 16;
  const cw = 512 / cols;
  const rh = 512 / rows;

  for (let r = 0; r < rows; r++) {
    ctx.fillStyle = r % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(0, r * rh, 512, rh);
    ctx.fillStyle = 'rgba(20, 10, 8, 0.24)';
    ctx.fillRect(0, r * rh + rh - 2, 512, 2);
  }
  for (let c = 0; c < cols; c++) {
    ctx.fillStyle = 'rgba(255, 235, 225, 0.14)';
    ctx.fillRect(c * cw, 0, 2, 512);
    ctx.fillStyle = 'rgba(20, 8, 6, 0.28)';
    ctx.fillRect(c * cw + 2, 0, 2, 512);
  }

  return finalizeTexture(canvas, registry, maxAnisotropy, {
    isColor: true,
    repeatX: 3,
    repeatY: 3,
  });
}

export function createPavingTilePbrTextures(
  registry: TextureRegistry,
  maxAnisotropy: number,
  repeatX = 16,
  repeatY = 12
): PbrTextureTriple {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  // Interlocking stone paver mortar bed (брусчатка)
  ctx.fillStyle = '#8b857e';
  ctx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(245,245,245)';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(50,50,50)';
  bCtx.fillRect(0, 0, size, size);

  const rowH = 16;
  const colW = 32;
  for (let r = 0; r < size / rowH; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c < size / colW + 1; c++) {
      const hash = Math.abs(Math.sin(r * 19.3 + c * 47.7) * 10000);
      const tone = (Math.floor(hash) % 20) - 10;
      const baseR = 204 + tone;
      const baseG = 198 + tone;
      const baseB = 188 + tone;
      const px = c * colW + offset + 1.5;
      const py = r * rowH + 1.5;
      ctx.fillStyle = `rgb(${baseR}, ${baseG}, ${baseB})`;
      ctx.fillRect(px, py, colW - 3, rowH - 3);

      const rv = 196 + (tone % 12);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(px, py, colW - 3, rowH - 3);

      const bv = 192 + tone;
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(px, py, colW - 3, rowH - 3);
    }
  }

  for (let i = 0; i < 2400; i++) {
    const x = (i * 107) % size;
    const y = (i * 199) % size;
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(255,250,240,0.05)' : 'rgba(60,55,48,0.05)';
    ctx.fillRect(x, y, 2, 2);
    rCtx.fillStyle = i % 2 === 0 ? 'rgb(188,188,188)' : 'rgb(225,225,225)';
    rCtx.fillRect(x, y, 2, 2);
  }

  return {
    map: finalizeTexture(canvas, registry, maxAnisotropy, {
      isColor: true,
      repeatX,
      repeatY,
    }),
    roughnessMap: finalizeTexture(rCanvas, registry, maxAnisotropy, {
      isColor: false,
      repeatX,
      repeatY,
    }),
    bumpMap: finalizeTexture(bCanvas, registry, maxAnisotropy, {
      isColor: false,
      repeatX,
      repeatY,
    }),
  };
}

export function createPavingTileTexture(
  registry: TextureRegistry,
  maxAnisotropy: number,
  repeatX = 16,
  repeatY = 12
): THREE.CanvasTexture {
  return createPavingTilePbrTextures(registry, maxAnisotropy, repeatX, repeatY).map;
}

export function createTurfPbrTextures(
  registry: TextureRegistry,
  maxAnisotropy: number
): PbrTextureTriple {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  // Natural olive-park turf (muted realistic green, not neon plastic)
  ctx.fillStyle = '#47783e';
  ctx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(236,236,236)';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(115,115,115)';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 4600; i++) {
    const x = (i * 53) % size;
    const y = (i * 97) % size;
    const mode = i % 4;
    ctx.fillStyle =
      mode === 0
        ? 'rgba(118, 168, 92, 0.14)'
        : mode === 1
          ? 'rgba(28, 66, 32, 0.14)'
          : mode === 2
            ? 'rgba(95, 130, 58, 0.11)'
            : 'rgba(110, 92, 62, 0.06)';
    ctx.fillRect(x, y, 2, 3);
    rCtx.fillStyle = mode === 0 ? 'rgb(224,224,224)' : 'rgb(248,248,248)';
    rCtx.fillRect(x, y, 2, 3);
    bCtx.fillStyle = mode === 0 ? 'rgb(175,175,175)' : 'rgb(80,80,80)';
    bCtx.fillRect(x, y, 2, 3);
  }

  return {
    map: finalizeTexture(canvas, registry, maxAnisotropy, {
      isColor: true,
      repeatX: 6,
      repeatY: 6,
    }),
    roughnessMap: finalizeTexture(rCanvas, registry, maxAnisotropy, {
      isColor: false,
      repeatX: 6,
      repeatY: 6,
    }),
    bumpMap: finalizeTexture(bCanvas, registry, maxAnisotropy, {
      isColor: false,
      repeatX: 6,
      repeatY: 6,
    }),
  };
}

export function createTurfTexture(
  registry: TextureRegistry,
  maxAnisotropy: number
): THREE.CanvasTexture {
  return createTurfPbrTextures(registry, maxAnisotropy).map;
}

export function createNoticeboardTexture(
  registry: TextureRegistry,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(0, 0, 512, 46);

  ctx.fillStyle = '#fde68a';
  ctx.font = '700 22px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ДДҲБСТ · ХУҶАНД', 256, 24);

  // 3 poster display panels
  for (let i = 0; i < 3; i++) {
    const px = 28 + i * 160;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(px, 64, 136, 164);
    ctx.fillStyle = i === 1 ? '#dc2626' : '#0284c7';
    ctx.fillRect(px + 10, 76, 116, 24);
    ctx.fillStyle = '#64748b';
    for (let l = 0; l < 5; l++) {
      ctx.fillRect(px + 10, 114 + l * 18, 116 - (l % 2) * 24, 8);
    }
  }

  return finalizeTexture(canvas, registry, maxAnisotropy, { isColor: true });
}

export function createAsphaltPbrTextures(
  registry: TextureRegistry,
  maxAnisotropy: number
): PbrTextureTriple {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  ctx.fillStyle = '#2d3642';
  ctx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(228,228,228)';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(122,122,122)';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 3400; i++) {
    const x = (i * 89) % size;
    const y = (i * 149) % size;
    const light = i % 2 === 0;
    ctx.fillStyle = light ? 'rgba(205,215,228,0.06)' : 'rgba(12,18,28,0.11)';
    ctx.fillRect(x, y, 2, 2);
    rCtx.fillStyle = light ? 'rgb(206,206,206)' : 'rgb(242,242,242)';
    rCtx.fillRect(x, y, 2, 2);
    bCtx.fillStyle = light ? 'rgb(165,165,165)' : 'rgb(88,88,88)';
    bCtx.fillRect(x, y, 2, 2);
  }

  return {
    map: finalizeTexture(canvas, registry, maxAnisotropy, {
      isColor: true,
      repeatX: 4,
      repeatY: 4,
    }),
    roughnessMap: finalizeTexture(rCanvas, registry, maxAnisotropy, {
      isColor: false,
      repeatX: 4,
      repeatY: 4,
    }),
    bumpMap: finalizeTexture(bCanvas, registry, maxAnisotropy, {
      isColor: false,
      repeatX: 4,
      repeatY: 4,
    }),
  };
}

export function createAsphaltTexture(
  registry: TextureRegistry,
  maxAnisotropy: number
): THREE.CanvasTexture {
  return createAsphaltPbrTextures(registry, maxAnisotropy).map;
}

export function createStuccoWallPbrTextures(
  registry: TextureRegistry,
  maxAnisotropy: number,
  baseHex = '#e6cf98'
): PbrTextureTriple {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(212,212,212)';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, size, size);

  // Subtle horizontal travertine stone bands
  ctx.strokeStyle = 'rgba(115, 92, 54, 0.08)';
  ctx.lineWidth = 1;
  bCtx.strokeStyle = 'rgb(96,96,96)';
  bCtx.lineWidth = 1;
  for (let y = 0; y < size; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.lineTo(size, y);
    bCtx.stroke();
  }

  for (let i = 0; i < 2400; i++) {
    const x = (i * 71) % size;
    const y = (i * 113) % size;
    const light = i % 2 === 0;
    ctx.fillStyle = light ? 'rgba(255,250,238,0.055)' : 'rgba(42,32,18,0.045)';
    ctx.fillRect(x, y, 2, 2);
    rCtx.fillStyle = light ? 'rgb(198,198,198)' : 'rgb(228,228,228)';
    rCtx.fillRect(x, y, 2, 2);
    bCtx.fillStyle = light ? 'rgb(154,154,154)' : 'rgb(104,104,104)';
    bCtx.fillRect(x, y, 2, 2);
  }

  return {
    map: finalizeTexture(canvas, registry, maxAnisotropy, {
      isColor: true,
      repeatX: 2,
      repeatY: 2,
    }),
    roughnessMap: finalizeTexture(rCanvas, registry, maxAnisotropy, {
      isColor: false,
      repeatX: 2,
      repeatY: 2,
    }),
    bumpMap: finalizeTexture(bCanvas, registry, maxAnisotropy, {
      isColor: false,
      repeatX: 2,
      repeatY: 2,
    }),
  };
}

export function createStuccoWallTexture(
  registry: TextureRegistry,
  maxAnisotropy: number,
  baseHex = '#e6cf98'
): THREE.CanvasTexture {
  return createStuccoWallPbrTextures(registry, maxAnisotropy, baseHex).map;
}

export function createMarbleFloorPbrTextures(
  registry: TextureRegistry,
  maxAnisotropy: number,
  repeatX = 10,
  repeatY = 4
): PbrTextureTriple {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  // Grout lines
  ctx.fillStyle = '#c8c0b0';
  ctx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(175,175,175)';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(65,65,65)';
  bCtx.fillRect(0, 0, size, size);

  const tiles = 4;
  const sz = size / tiles;
  for (let r = 0; r < tiles; r++) {
    for (let c = 0; c < tiles; c++) {
      const shade = ((r * 3 + c * 5) % 4) * 4;
      ctx.fillStyle = `rgb(${242 - shade}, ${236 - shade}, ${225 - shade})`;
      ctx.fillRect(c * sz + 2, r * sz + 2, sz - 4, sz - 4);
      // Polished marble slab surface (roughness ~0.16..0.24)
      const rv = 42 + ((r + c) % 3) * 7;
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(c * sz + 2, r * sz + 2, sz - 4, sz - 4);
      bCtx.fillStyle = 'rgb(180,180,180)';
      bCtx.fillRect(c * sz + 2, r * sz + 2, sz - 4, sz - 4);
    }
  }

  // Subtle golden-grey marble mineral veins
  ctx.strokeStyle = 'rgba(175, 148, 108, 0.24)';
  ctx.lineWidth = 1.6;
  rCtx.strokeStyle = 'rgb(68,68,68)';
  rCtx.lineWidth = 1.6;
  for (let i = 0; i < 20; i++) {
    ctx.beginPath();
    rCtx.beginPath();
    const sx = (i * 97) % size;
    const sy = (i * 53) % size;
    ctx.moveTo(sx, sy);
    ctx.bezierCurveTo(sx + 35, sy + 20, sx + 70, sy - 15, sx + 115, sy + 28);
    ctx.stroke();
    rCtx.moveTo(sx, sy);
    rCtx.bezierCurveTo(sx + 35, sy + 20, sx + 70, sy - 15, sx + 115, sy + 28);
    rCtx.stroke();
  }

  return {
    map: finalizeTexture(canvas, registry, maxAnisotropy, {
      isColor: true,
      repeatX,
      repeatY,
    }),
    roughnessMap: finalizeTexture(rCanvas, registry, maxAnisotropy, {
      isColor: false,
      repeatX,
      repeatY,
    }),
    bumpMap: finalizeTexture(bCanvas, registry, maxAnisotropy, {
      isColor: false,
      repeatX,
      repeatY,
    }),
  };
}

export function createMarbleFloorTexture(
  registry: TextureRegistry,
  maxAnisotropy: number,
  repeatX = 10,
  repeatY = 4
): THREE.CanvasTexture {
  return createMarbleFloorPbrTextures(registry, maxAnisotropy, repeatX, repeatY).map;
}

export function createWoodFloorPbrTextures(
  registry: TextureRegistry,
  maxAnisotropy: number,
  baseHex = '#b57c47',
  repeatX = 6,
  repeatY = 6
): PbrTextureTriple {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(122,122,122)';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = 'rgb(155,155,155)';
  bCtx.fillRect(0, 0, size, size);

  const plankH = 32;
  const plankW = 128;
  for (let r = 0; r < size / plankH; r++) {
    const off = (r % 2) * (plankW * 0.5);
    for (let c = -1; c < size / plankW + 1; c++) {
      const shade = ((r * 7 + c * 11) % 5) * 4 - 8;
      ctx.fillStyle =
        shade >= 0
          ? `rgba(255,245,220,${shade / 200})`
          : `rgba(60,30,10,${-shade / 200})`;
      ctx.fillRect(c * plankW + off + 1, r * plankH + 1, plankW - 2, plankH - 2);

      // Subtle wood grain fibers along each plank
      ctx.fillStyle = 'rgba(72, 38, 14, 0.1)';
      for (let g = 0; g < 3; g++) {
        ctx.fillRect(c * plankW + off + 4, r * plankH + 6 + g * 8, plankW - 8, 1.2);
      }

      ctx.strokeStyle = 'rgba(55, 30, 12, 0.34)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(c * plankW + off, r * plankH, plankW, plankH);

      const rv = 108 + (Math.abs(shade) % 20);
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rCtx.fillRect(c * plankW + off + 1, r * plankH + 1, plankW - 2, plankH - 2);
      rCtx.strokeStyle = 'rgb(190,190,190)';
      rCtx.strokeRect(c * plankW + off, r * plankH, plankW, plankH);

      bCtx.strokeStyle = 'rgb(65,65,65)';
      bCtx.strokeRect(c * plankW + off, r * plankH, plankW, plankH);
    }
  }

  return {
    map: finalizeTexture(canvas, registry, maxAnisotropy, {
      isColor: true,
      repeatX,
      repeatY,
    }),
    roughnessMap: finalizeTexture(rCanvas, registry, maxAnisotropy, {
      isColor: false,
      repeatX,
      repeatY,
    }),
    bumpMap: finalizeTexture(bCanvas, registry, maxAnisotropy, {
      isColor: false,
      repeatX,
      repeatY,
    }),
  };
}

export function createWoodFloorTexture(
  registry: TextureRegistry,
  maxAnisotropy: number,
  baseHex = '#c88d55',
  repeatX = 6,
  repeatY = 6
): THREE.CanvasTexture {
  return createWoodFloorPbrTextures(registry, maxAnisotropy, baseHex, repeatX, repeatY).map;
}

export function createWhiteboardTexture(
  registry: TextureRegistry,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 248);

  // Header
  ctx.fillStyle = '#1e3a8a';
  ctx.font = '700 20px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('ДДҲБСТ · АЛГОРИТМҲО ВА МАТЕМАТИКА', 24, 42);

  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(24, 54);
  ctx.lineTo(486, 54);
  ctx.stroke();

  // Left side: Math formula + coordinate parabola sketch
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText('f(x) = Σ wᵢxᵢ + b', 28, 86);
  ctx.fillStyle = '#b91c1c';
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText('lim (n→∞) (1 + 1/n)ⁿ = e', 28, 114);

  // Axes & curve
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(36, 212);
  ctx.lineTo(205, 212);
  ctx.moveTo(46, 134);
  ctx.lineTo(46, 222);
  ctx.stroke();

  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(50, 206);
  ctx.quadraticCurveTo(118, 198, 192, 138);
  ctx.stroke();

  // Right side: Architecture / SQL / Code diagram
  ctx.strokeStyle = '#0f766e';
  ctx.lineWidth = 2;
  ctx.strokeRect(240, 72, 240, 146);
  ctx.fillStyle = '#0f766e';
  ctx.font = '700 15px "JetBrains Mono", monospace';
  ctx.fillText('SELECT * FROM tsulbp', 252, 98);
  ctx.fillStyle = '#1e293b';
  ctx.font = '600 14px "JetBrains Mono", monospace';
  ctx.fillText('WHERE lab = 402;', 252, 122);
  ctx.fillStyle = '#0369a1';
  ctx.fillText('render3D(campus, 60fps);', 252, 154);
  ctx.fillStyle = '#b45309';
  ctx.fillText('GPA >= 4.5 -> ★ КУБОК', 252, 188);

  // Chalk / marker tray strip at bottom edge
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(16, 236, 480, 12);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(60, 238, 28, 6);
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(96, 238, 28, 6);
  ctx.fillStyle = '#16a34a';
  ctx.fillRect(132, 238, 28, 6);

  return finalizeTexture(canvas, registry, maxAnisotropy, { isColor: true });
}

export function createBookshelfTexture(
  registry: TextureRegistry,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#4a2e1b';
  ctx.fillRect(0, 0, 512, 512);

  const palette = [
    '#991b1b',
    '#1e3a8a',
    '#065f46',
    '#b45309',
    '#581c87',
    '#0f766e',
    '#334155',
    '#be123c',
  ];

  const rows = 5;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const baseY = (r + 1) * rowH - 10;
    let x = 14;
    let idx = r * 7;
    while (x < 492) {
      const bw = 12 + ((idx * 13) % 12);
      const bh = 58 + ((idx * 17) % 24);
      ctx.fillStyle = palette[idx % palette.length];
      ctx.fillRect(x, baseY - bh, bw, bh);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(x + 2, baseY - bh + 8, bw - 4, 4);
      x += bw + 2;
      idx++;
    }
    // Shelf plank
    ctx.fillStyle = '#7c4d2b';
    ctx.fillRect(0, baseY, 512, 10);
  }

  return finalizeTexture(canvas, registry, maxAnisotropy, { isColor: true });
}

export function createAvenueAsphaltPbrTextures(
  registry: TextureRegistry,
  maxAnisotropy: number,
  repeatX = 12,
  repeatY = 1
): PbrTextureTriple {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = w;
  rCanvas.height = h;
  const rCtx = rCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = w;
  bCanvas.height = h;
  const bCtx = bCanvas.getContext('2d')!;

  ctx.fillStyle = '#29323d';
  ctx.fillRect(0, 0, w, h);
  rCtx.fillStyle = 'rgb(225,225,225)';
  rCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = 'rgb(122,122,122)';
  bCtx.fillRect(0, 0, w, h);

  // Subtle smoother tire-wear wheel tracks in roughnessMap
  rCtx.fillStyle = 'rgb(185,185,185)';
  rCtx.fillRect(0, 56, w, 34);
  rCtx.fillRect(0, 166, w, 34);

  for (let i = 0; i < 4200; i++) {
    const x = (i * 89) % w;
    const y = (i * 149) % h;
    const light = i % 2 === 0;
    ctx.fillStyle = light ? 'rgba(210,220,235,0.05)' : 'rgba(10,16,26,0.11)';
    ctx.fillRect(x, y, 2, 2);
    rCtx.fillStyle = light ? 'rgb(206,206,206)' : 'rgb(240,240,240)';
    rCtx.fillRect(x, y, 2, 2);
    bCtx.fillStyle = light ? 'rgb(158,158,158)' : 'rgb(92,92,92)';
    bCtx.fillRect(x, y, 2, 2);
  }

  // Outer shoulder solid white lines & double/dashed center divider
  ctx.fillStyle = 'rgba(248, 250, 252, 0.84)';
  ctx.fillRect(0, 11, w, 5);
  ctx.fillRect(0, 240, w, 5);

  ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
  for (let x = 20; x < w; x += 96) {
    ctx.fillRect(x, 121, 52, 4);
    ctx.fillRect(x, 130, 52, 4);
  }

  return {
    map: finalizeTexture(canvas, registry, maxAnisotropy, {
      isColor: true,
      repeatX,
      repeatY,
    }),
    roughnessMap: finalizeTexture(rCanvas, registry, maxAnisotropy, {
      isColor: false,
      repeatX,
      repeatY,
    }),
    bumpMap: finalizeTexture(bCanvas, registry, maxAnisotropy, {
      isColor: false,
      repeatX,
      repeatY,
    }),
  };
}

export function createAvenueAsphaltTexture(
  registry: TextureRegistry,
  maxAnisotropy: number,
  repeatX = 12,
  repeatY = 1
): THREE.CanvasTexture {
  return createAvenueAsphaltPbrTextures(registry, maxAnisotropy, repeatX, repeatY).map;
}

export function createBuildingSignTexture(
  registry: TextureRegistry,
  maxAnisotropy: number,
  title: string,
  subtitle: string,
  bgHex = '#0f172a',
  titleHex = '#f8fafc',
  accentHex = '#38bdf8'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, canvas.width, 10);
  ctx.fillRect(0, canvas.height - 10, canvas.width, 10);

  ctx.fillStyle = titleHex;
  ctx.font = '700 56px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, canvas.width / 2, 78);

  ctx.fillStyle = accentHex;
  ctx.font = '600 28px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(subtitle, canvas.width / 2, 136);

  return finalizeTexture(canvas, registry, maxAnisotropy, { isColor: true });
}

export function createTechScreenTexture(
  registry: TextureRegistry,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, '#071426');
  grad.addColorStop(1, '#0c2748');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, 488, 232);

  // Code / UI / 3D CAD panels
  ctx.fillStyle = 'rgba(14, 165, 233, 0.22)';
  ctx.fillRect(24, 24, 200, 140);
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText('TSULBP TECHNOPARK', 34, 52);
  ctx.fillStyle = '#bae6fd';
  ctx.font = '500 13px "JetBrains Mono", monospace';
  ctx.fillText('AI + 3D INNOVATION LAB', 34, 78);
  ctx.fillText('WEB DESIGN & GRAPHICS', 34, 100);

  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(360, 120, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(312, 120);
  ctx.lineTo(408, 120);
  ctx.moveTo(360, 72);
  ctx.lineTo(360, 168);
  ctx.stroke();

  ctx.fillStyle = '#f59e0b';
  for (let i = 0; i < 6; i++) {
    const h = 22 + ((i * 19) % 44);
    ctx.fillRect(34 + i * 28, 224 - h, 18, h);
  }

  return finalizeTexture(canvas, registry, maxAnisotropy, { isColor: true });
}

export function createSportsCourtTexture(
  registry: TextureRegistry,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Polished maple wood parquet planks
  ctx.fillStyle = '#d49b5a';
  ctx.fillRect(0, 0, 1024, 512);
  const plankH = 16;
  const plankW = 96;
  for (let r = 0; r < 512 / plankH; r++) {
    const off = (r % 2) * 48;
    for (let c = -1; c < 1024 / plankW + 1; c++) {
      const shade = ((r * 7 + c * 11) % 5) * 4 - 8;
      ctx.fillStyle =
        shade >= 0
          ? `rgba(255,245,220,${shade / 190})`
          : `rgba(80,40,12,${-shade / 190})`;
      ctx.fillRect(c * plankW + off + 1, r * plankH + 1, plankW - 2, plankH - 2);
    }
  }

  // Painted dark-blue basketball key areas
  ctx.fillStyle = 'rgba(29, 78, 216, 0.78)';
  ctx.fillRect(54, 176, 152, 160);
  ctx.fillRect(1024 - 54 - 152, 176, 152, 160);

  // Outer court boundary + center line + center circle
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 7;
  ctx.strokeRect(54, 42, 1024 - 108, 512 - 84);

  ctx.beginPath();
  ctx.moveTo(512, 42);
  ctx.lineTo(512, 512 - 42);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(512, 256, 68, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(185, 28, 28, 0.65)';
  ctx.fill();
  ctx.stroke();

  // Basketball 3-point arcs
  ctx.beginPath();
  ctx.arc(98, 256, 148, -Math.PI * 0.44, Math.PI * 0.44);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(1024 - 98, 256, 148, Math.PI * 0.56, Math.PI * 1.44);
  ctx.stroke();

  // Key outlines
  ctx.strokeRect(54, 176, 152, 160);
  ctx.strokeRect(1024 - 54 - 152, 176, 152, 160);

  // Crisp yellow inner volleyball court lines
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 4;
  ctx.strokeRect(212, 86, 600, 340);
  ctx.beginPath();
  ctx.moveTo(412, 86);
  ctx.lineTo(412, 426);
  ctx.moveTo(612, 86);
  ctx.lineTo(612, 426);
  ctx.stroke();

  return finalizeTexture(canvas, registry, maxAnisotropy, { isColor: true });
}

export function createRunningTrackRibbonTexture(
  registry: TextureRegistry,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Terracotta tartan rubber track base
  ctx.fillStyle = '#b4533b';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(55,15,10,0.06)';
    ctx.fillRect((i * 73) % 512, (i * 137) % 512, 2, 2);
  }

  // V axis (0..512) maps radially from inner track border to outer track border (5 lanes)
  const lanes = 5;
  const laneH = 512 / lanes;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fillRect(0, 0, 512, 10); // Inner border line
  ctx.fillRect(0, 502, 512, 10); // Outer border line

  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  for (let i = 1; i < lanes; i++) {
    ctx.fillRect(0, Math.round(i * laneH) - 3, 512, 6);
  }

  return finalizeTexture(canvas, registry, maxAnisotropy, {
    isColor: true,
    repeatX: 1,
    repeatY: 1,
  });
}

export function createGoalNetTexture(
  registry: TextureRegistry,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
  ctx.lineWidth = 3;

  const step = 24;
  for (let i = 0; i <= 256; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  return finalizeTexture(canvas, registry, maxAnisotropy, {
    isColor: true,
    repeatX: 3,
    repeatY: 2,
  });
}

export function createConferenceScreenTexture(
  registry: TextureRegistry,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 1024, 512);
  grad.addColorStop(0, '#091a38');
  grad.addColorStop(0.5, '#0f2c5c');
  grad.addColorStop(1, '#07142b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Decorative top & bottom gold bands
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 1024, 12);
  ctx.fillRect(0, 500, 1024, 12);

  // Emblem ring
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(512, 130, 54, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.font = '700 28px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ДДҲБСТ', 512, 140);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 38px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('КОНФЕРЕНЦИЯ И ЧЕМПИОНАТ ДДҲБСТ', 512, 232);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 26px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('НАУКА · ИННОВАЦИИ · СПОРТ · 2026', 512, 282);

  // Presentation slides grid at bottom
  const cards = [
    ['INNOVATION & AI', 'Модели ИИ и кампус'],
    ['DIGITAL LAW', 'Цифровое право РТ'],
    ['SMART ECONOMY', 'Финтех и аналитика'],
  ];
  cards.forEach(([title, sub], idx) => {
    const cx = 112 + idx * 278;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.fillRect(cx, 336, 244, 114);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(cx, 336, 244, 114);
    ctx.fillStyle = '#fde68a';
    ctx.font = '700 20px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(title, cx + 122, 384);
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '500 15px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(sub, cx + 122, 418);
  });

  return finalizeTexture(canvas, registry, maxAnisotropy, { isColor: true });
}

export function createScheduleStandTexture(
  registry: TextureRegistry,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(16, 16, 480, 68);
  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 26px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('РАСПИСАНИЕ ЗАНЯТИЙ · ҶАДВАЛ', 256, 58);

  const rows = [
    ['08:00 – 09:20', '1 пара · Лекции / Ауд. 401–712'],
    ['09:35 – 10:55', '2 пара · Семинары / Лаб. 408'],
    ['11:10 – 12:30', '3 пара · Практика / Деканаты'],
    ['13:30 – 14:50', '4 пара · IT-хаб / Библиотека'],
    ['15:05 – 16:25', '5 пара · Консультации и спорт'],
  ];
  rows.forEach(([time, desc], i) => {
    const ry = 104 + i * 74;
    ctx.fillStyle = i % 2 === 0 ? '#1e293b' : '#162032';
    ctx.fillRect(20, ry, 472, 62);
    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(time, 34, ry + 37);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '500 17px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(desc, 194, ry + 37);
  });

  return finalizeTexture(canvas, registry, maxAnisotropy, { isColor: true });
}

export function createServerRackTexture(
  registry: TextureRegistry,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 256, 512);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 504);

  for (let u = 0; u < 14; u++) {
    const y = 24 + u * 33;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(20, y, 216, 24);
    ctx.fillStyle = u % 3 === 0 ? '#22c55e' : '#38bdf8';
    ctx.fillRect(30, y + 8, 8, 8);
    ctx.fillStyle = u % 2 === 0 ? '#f59e0b' : '#22c55e';
    ctx.fillRect(44, y + 8, 8, 8);
    ctx.fillStyle = '#475569';
    for (let v = 0; v < 8; v++) {
      ctx.fillRect(88 + v * 16, y + 6, 10, 12);
    }
  }

  return finalizeTexture(canvas, registry, maxAnisotropy, { isColor: true });
}

export function createDoorPlaqueTexture(
  registry: TextureRegistry,
  maxAnisotropy: number,
  roomNum: string,
  subtitle: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, 250, 90);

  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 30px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(roomNum, 128, 42);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 17px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(subtitle.slice(0, 22), 128, 74);

  return finalizeTexture(canvas, registry, maxAnisotropy, { isColor: true });
}

export function createEmblemCrestTexture(
  registry: TextureRegistry,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0c2d6b';
  ctx.beginPath();
  ctx.arc(128, 128, 122, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(128, 128, 92, 0, Math.PI * 2);
  ctx.stroke();

  // Stylized book + star crest
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.moveTo(86, 146);
  ctx.lineTo(128, 134);
  ctx.lineTo(170, 146);
  ctx.lineTo(170, 174);
  ctx.lineTo(128, 162);
  ctx.lineTo(86, 174);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 32px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ДДҲБСТ', 128, 108);

  ctx.fillStyle = '#fde047';
  ctx.font = '700 20px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('1993', 128, 206);

  return finalizeTexture(canvas, registry, maxAnisotropy, { isColor: true });
}

export function createPortalPlaqueTexture(
  registry: TextureRegistry,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f2756';
  ctx.fillRect(0, 0, 1024, 192);

  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 1008, 176);

  ctx.fillStyle = '#fde047';
  ctx.font = '800 44px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ДДҲБСТ · ТГУПБП · TSULBP', 512, 86);

  ctx.fillStyle = '#e0f2fe';
  ctx.font = '600 26px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('ДОНИШГОҲИ ДАВЛАТИИ ҲУҚУҚ, БИЗНЕС ВА СИЁСАТИ ТОҶИКИСТОН', 512, 140);

  return finalizeTexture(canvas, registry, maxAnisotropy, { isColor: true });
}

export function createHonorBoardTexture(
  registry: TextureRegistry,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 512, 320);

  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(14, 14, 484, 54);
  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 492, 300);

  ctx.fillStyle = '#fef08a';
  ctx.font = '800 22px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ДОСКА ПОЧЁТА · ЛАВҲАИ ШАРАФ', 256, 48);

  const slots = 6;
  for (let i = 0; i < slots; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const sx = 42 + col * 150;
    const sy = 86 + row * 110;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(sx, sy, 128, 94);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx, sy, 128, 94);

    // Stylized silhouette portrait
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.arc(sx + 64, sy + 32, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(sx + 40, sy + 52, 48, 20);
    ctx.fillStyle = '#334155';
    ctx.fillRect(sx + 20, sy + 78, 88, 6);
  }

  return finalizeTexture(canvas, registry, maxAnisotropy, { isColor: true });
}

export function createInteriorWayfindingSignTexture(
  registry: TextureRegistry,
  maxAnisotropy: number,
  titleRu: string,
  titleTj: string,
  accentHex = '#0284c7'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 384, 128);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, 18, 128);

  ctx.strokeStyle = '#eab308';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 376, 120);

  ctx.fillStyle = '#fde047';
  ctx.font = '800 28px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(titleRu.toUpperCase(), 34, 54);

  ctx.fillStyle = '#bae6fd';
  ctx.font = '600 20px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(titleTj, 34, 92);

  return finalizeTexture(canvas, registry, maxAnisotropy, { isColor: true });
}

export function createKioskScreenTexture(
  registry: TextureRegistry,
  maxAnisotropy: number,
  title: string,
  subtitle: string,
  accentHex = '#38bdf8'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#091529');
  grad.addColorStop(1, '#112645');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, 488, 488);

  ctx.fillStyle = accentHex;
  ctx.fillRect(24, 24, 464, 76);

  ctx.fillStyle = '#071222';
  ctx.font = '800 32px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 62);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 22px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(subtitle, 256, 148);

  // Stylized UI cards
  for (let i = 0; i < 3; i++) {
    const y = 192 + i * 86;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(42, y, 428, 66);
    ctx.fillStyle = accentHex;
    ctx.fillRect(42, y, 14, 66);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(76, y + 18, 250 - i * 28, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(76, y + 40, 180, 10);
  }

  ctx.fillStyle = accentHex;
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText('[ E ] · TOUCH / CLICK', 256, 468);

  return finalizeTexture(canvas, registry, maxAnisotropy, { isColor: true });
}

export function createProjectExpoTexture(
  registry: TextureRegistry,
  maxAnisotropy: number,
  title: string,
  subtitle: string,
  accentHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 384);
  grad.addColorStop(0, '#071324');
  grad.addColorStop(1, '#102846');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 384);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 364);

  ctx.fillStyle = accentHex;
  ctx.fillRect(10, 10, 492, 64);

  ctx.fillStyle = '#071222';
  ctx.font = '800 30px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 42);

  ctx.fillStyle = '#bae6fd';
  ctx.font = '600 21px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(subtitle, 256, 118);

  // Graphic icon ring
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(256, 224, 62, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.arc(256, 224, 48, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText('HASAN GROUP · ДДҲБСТ', 256, 336);

  return finalizeTexture(canvas, registry, maxAnisotropy, { isColor: true });
}

export function createElevatorPanelTexture(
  registry: TextureRegistry,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 192, 384);
  grad.addColorStop(0, '#1e293b');
  grad.addColorStop(1, '#0f172a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 192, 384);

  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 184, 376);

  // Top digital LED indicator window
  ctx.fillStyle = '#020617';
  ctx.fillRect(26, 20, 140, 56);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.strokeRect(26, 20, 140, 56);
  ctx.fillStyle = '#38bdf8';
  ctx.font = '800 32px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('▲ 4', 96, 48);

  // Floor buttons 1..7 in 2 columns
  const floors = ['7', '6', '5', '4', '3', '2', '1'];
  floors.forEach((lbl, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = 56 + col * 80;
    const cy = 112 + row * 52;
    const isActive = lbl === '4';
    ctx.beginPath();
    ctx.arc(cx, cy, 19, 0, Math.PI * 2);
    ctx.fillStyle = isActive ? '#f59e0b' : '#334155';
    ctx.fill();
    ctx.strokeStyle = isActive ? '#fef08a' : '#cbd5e1';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = isActive ? '#0f172a' : '#f8fafc';
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText(lbl, cx, cy + 1);
  });

  // Emergency SOS bell button (bottom right) & Door Open button (bottom left)
  ctx.beginPath();
  ctx.arc(56, 332, 20, 0, Math.PI * 2);
  ctx.fillStyle = '#0284c7';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 14px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('◄►', 56, 333);

  ctx.beginPath();
  ctx.arc(136, 332, 20, 0, Math.PI * 2);
  ctx.fillStyle = '#dc2626';
  ctx.fill();
  ctx.strokeStyle = '#fca5a5';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 13px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('SOS', 136, 333);

  return finalizeTexture(canvas, registry, maxAnisotropy, { isColor: true });
}

export function createElevatorFloorDisplayTexture(
  registry: TextureRegistry,
  maxAnisotropy: number,
  text: string,
  alert = false
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#040812';
  ctx.fillRect(0, 0, 160, 96);
  ctx.strokeStyle = alert ? '#ef4444' : '#38bdf8';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 152, 88);

  ctx.fillStyle = alert ? '#fca5a5' : '#38bdf8';
  ctx.font = '800 54px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 80, 50);

  return finalizeTexture(canvas, registry, maxAnisotropy, { isColor: true });
}





