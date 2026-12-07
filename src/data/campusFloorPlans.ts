import { CAMPUS_TILT_RAD } from './campusData';
import type { TeleportLocation } from '../types/campus';

export interface FloorPlanRoom {
  x: number;
  z: number;
  w: number;
  d: number;
  label: string;
  highlight?: 'lab' | 'hall' | 'office' | 'stairs' | 'lift';
}

export interface FloorPlanSpec {
  buildingId: string;
  originX: number;
  originZ: number;
  halfW: number;
  halfD: number;
  corridor?: { x: number; z: number; w: number; d: number };
  rooms: FloorPlanRoom[];
  stairs?: { x: number; z: number; w: number; d: number };
  elevator?: { x: number; z: number; w: number; d: number };
  doorX?: number;
  doorZ?: number;
}

/**
 * Instant Teleport destinations for Walk Mode quick access menu
 */
export const TELEPORT_LOCATIONS: TeleportLocation[] = [
  {
    id: 'tp_rect_f1',
    buildingId: 'rectorate',
    floor: 1,
    labelRu: 'Ректорат · 1 этаж',
    labelTj: 'Раёсат · Ошёнаи 1',
    subRu: 'Главный вестибюль и расписание',
    subTj: 'Вестибюли асосӣ ва ҷадвали дарс',
    siteX: -86 + 20.5,
    siteY: 0.9,
    siteZ: 20 + 6.5,
    yawRad: CAMPUS_TILT_RAD,
  },
  {
    id: 'tp_rect_f2',
    buildingId: 'rectorate',
    floor: 2,
    labelRu: 'Ректорат · 2 этаж',
    labelTj: 'Раёсат · Ошёнаи 2',
    subRu: 'Приёмная ректора, Бухгалтерия, Кадры',
    subTj: 'Қабулгоҳи ректор, Муҳосибот',
    siteX: -86 + 16.5,
    siteY: 4.35,
    siteZ: 20 + 0.3,
    yawRad: CAMPUS_TILT_RAD + Math.PI * 0.5,
  },
  {
    id: 'tp_rect_f4',
    buildingId: 'rectorate',
    floor: 4,
    labelRu: 'Ректорат · 4 этаж',
    labelTj: 'Раёсат · Ошёнаи 4',
    subRu: 'Компьютерный класс (каб. 402)',
    subTj: 'Синфхонаи компютерӣ (ҳуҷ. 402)',
    siteX: -86 - 1.0,
    siteY: 11.25,
    siteZ: 20 + 0.3,
    yawRad: CAMPUS_TILT_RAD,
  },
  {
    id: 'tp_rect_f6',
    buildingId: 'rectorate',
    floor: 6,
    labelRu: 'Ректорат · 6 этаж (Актовый зал)',
    labelTj: 'Раёсат · Ошёнаи 6 (Толори маҷлисгоҳ)',
    subRu: 'Конференц-зал, сцена и трибуна',
    subTj: 'Толори конфронс, саҳна ва минбар',
    siteX: -86 + 13.0,
    siteY: 18.15,
    siteZ: 20,
    yawRad: CAMPUS_TILT_RAD + Math.PI * 0.5,
  },
  {
    id: 'tp_b2_f4',
    buildingId: 'northeast_main_hall',
    floor: 4,
    labelRu: '2-й корпус · 4 этаж (Комп. классы)',
    labelTj: 'Бинои 2-юм · Ошёнаи 4 (IT-синфҳо)',
    subRu: 'Лаборатория №1, Лаборантская, №2',
    subTj: 'Лабораторияи №1, Лаборантхона, №2',
    siteX: 40 + 0.0,
    siteY: 11.2,
    siteZ: -64 + 4.4,
    yawRad: CAMPUS_TILT_RAD,
  },
  {
    id: 'tp_library',
    buildingId: 'building_5_new',
    floor: 1,
    labelRu: 'Научная библиотека',
    labelTj: 'Китобхонаи илмӣ',
    subRu: 'Читальный зал и книжный фонд',
    subTj: 'Толори хониш ва хазинаи китоб',
    siteX: 44 + 2.6,
    siteY: 0.9,
    siteZ: -12 + 7.5,
    yawRad: CAMPUS_TILT_RAD + Math.PI * 0.5,
  },
  {
    id: 'tp_technopark',
    buildingId: 'east_rotunda_hall',
    floor: 1,
    labelRu: 'Технопарк ДДҲБСТ',
    labelTj: 'Парки технологии ДДҲБСТ',
    subRu: '3D-принтеры, стенды и IT-хаб',
    subTj: '3D-принтерҳо, стендҳо ва IT-марказ',
    siteX: 46,
    siteY: 0.9,
    siteZ: 19 + 3.2,
    yawRad: CAMPUS_TILT_RAD,
  },
  {
    id: 'tp_sports_gym',
    buildingId: 'sports_gym',
    floor: 1,
    labelRu: 'Спортзал',
    labelTj: 'Толори варзишӣ',
    subRu: 'Баскетбол, волейбол, мини-футбол',
    subTj: 'Баскетбол, волейбол, футзал',
    siteX: 19,
    siteY: 0.65,
    siteZ: -94 + 5.2,
    yawRad: CAMPUS_TILT_RAD,
  },
  {
    id: 'tp_stadium',
    buildingId: 'stadium',
    floor: 1,
    labelRu: 'Центральный стадион',
    labelTj: 'Варзишгоҳи марказӣ',
    subRu: 'Футбольное поле и беговые дорожки',
    subTj: 'Майдони футбол ва роҳравҳои дав',
    siteX: 2,
    siteY: 0.08,
    siteZ: -10 + 18,
    yawRad: CAMPUS_TILT_RAD,
  },
];

/**
 * Detects whether the player is currently inside one of the enterable campus buildings
 * and returns the buildingId + floor number (1..7) for the dynamic floor-plan radar.
 */
export function detectInsideBuildingAndFloor(
  sx: number,
  sz: number,
  feetY: number
): { buildingId: string; floor: number } | null {
  // 1. Main Building (Rectorate): (-86, 20), 52x18 -> localX -26..+26, localZ -9..+9
  if (sx >= -112 && sx <= -60 && sz >= 11 && sz <= 29.5) {
    const fl =
      feetY < 3.4
        ? 1
        : Math.min(7, Math.max(2, Math.round((feetY - 4.35) / 3.45) + 2));
    return { buildingId: 'rectorate', floor: fl };
  }

  // 2. 2nd Academic Building: (40, -64), 48.5x15 -> localX -24.5..+24.5, localZ -7.5..+7.5
  if (sx >= 15.5 && sx <= 64.5 && sz >= -71.5 && sz <= -56.2) {
    const fl =
      feetY < 3.4
        ? 1
        : Math.min(4, Math.max(2, Math.round((feetY - 4.3) / 3.45) + 2));
    return { buildingId: 'northeast_main_hall', floor: fl };
  }

  // 3. Library: (44, -12), 11.2x28 + rotunda
  if (sx >= 38.2 && sx <= 49.8 && sz >= -27.5 && sz <= 5.5) {
    return { buildingId: 'building_5_new', floor: 1 };
  }

  // 4. Technopark: (46, 19), 24x11
  if (sx >= 34 && sx <= 58 && sz >= 13.5 && sz <= 24.5) {
    return { buildingId: 'east_rotunda_hall', floor: 1 };
  }

  // 5. 5th Academic Building: (46, -94), 28.2x15
  if (sx >= 31.8 && sx <= 60.2 && sz >= -101.6 && sz <= -86.2) {
    const fl = feetY < 3.1 ? 1 : 2;
    return { buildingId: 'south_stadium_pavilion', floor: fl };
  }

  // 6. Sports Hall: (19, -94), 22x15.6
  if (sx >= 8 && sx <= 30 && sz >= -101.8 && sz <= -86) {
    return { buildingId: 'sports_gym', floor: 1 };
  }

  return null;
}

/**
 * Generates clean 2D architectural floor-plan geometry for LiveCampusRadar
 */
export function getBuildingFloorPlan(
  buildingId: string,
  floor: number
): FloorPlanSpec | null {
  if (buildingId === 'rectorate') {
    const base: Omit<FloorPlanSpec, 'rooms' | 'corridor'> = {
      buildingId,
      originX: -86,
      originZ: 20,
      halfW: 26,
      halfD: 9,
      stairs: { x: 22.3, z: -4.85, w: 6.2, d: 7.3 },
      elevator: { x: 17.3, z: -7.2, w: 2.5, d: 2.2 },
      doorX: 20.5,
      doorZ: 8.8,
    };

    if (floor === 1) {
      return {
        ...base,
        corridor: { x: 0, z: 5.4, w: 50.8, d: 6.4 },
        rooms: [
          { x: -18.7, z: -3.3, w: 13.2, d: 10.4, label: '101' },
          { x: -6.0, z: -3.3, w: 11.8, d: 10.4, label: '102' },
          { x: 6.0, z: -3.3, w: 11.8, d: 10.4, label: '103' },
          { x: 13.5, z: 7.4, w: 4.8, d: 1.6, label: 'ГАРД.', highlight: 'office' },
        ],
      };
    }
    if (floor === 2) {
      return {
        ...base,
        corridor: { x: -3.5, z: 0.3, w: 43.8, d: 2.6 },
        rooms: [
          { x: -16.7, z: -4.8, w: 17.2, d: 7.5, label: '201 РЕК.', highlight: 'office' },
          { x: -2.0, z: -4.8, w: 11.8, d: 7.5, label: '202', highlight: 'office' },
          { x: 9.9, z: -4.8, w: 11.6, d: 7.5, label: '203', highlight: 'office' },
          { x: -16.7, z: 5.1, w: 17.2, d: 7.0, label: '204 БУХ.', highlight: 'office' },
          { x: -1.0, z: 5.1, w: 13.8, d: 7.0, label: '205', highlight: 'office' },
          { x: 12.4, z: 5.1, w: 12.6, d: 7.0, label: '206 ЗАЛ', highlight: 'hall' },
        ],
      };
    }
    if (floor === 3) {
      return {
        ...base,
        corridor: { x: -3.5, z: 0.3, w: 43.8, d: 2.6 },
        rooms: [
          { x: -19.0, z: -4.8, w: 12.6, d: 7.5, label: '301', highlight: 'office' },
          { x: -6.2, z: -4.8, w: 12.2, d: 7.5, label: '302', highlight: 'office' },
          { x: 7.9, z: -4.8, w: 15.4, d: 7.5, label: '305 ДЕК.', highlight: 'office' },
          { x: -17.7, z: 5.1, w: 15.0, d: 7.0, label: '303', highlight: 'office' },
          { x: -5.0, z: 5.1, w: 9.8, d: 7.0, label: '304', highlight: 'office' },
          { x: 9.4, z: 5.1, w: 18.4, d: 7.0, label: '306 ПРАВО' },
        ],
      };
    }
    if (floor === 6) {
      return {
        ...base,
        corridor: { x: 17.0, z: 0, w: 4.0, d: 14.0 },
        rooms: [
          { x: -5.0, z: 0, w: 39.6, d: 16.8, label: '601 АКТОВЫЙ ЗАЛ', highlight: 'hall' },
          { x: -21.4, z: 0, w: 7.4, d: 16.0, label: 'СЦЕНА', highlight: 'office' },
        ],
      };
    }
    const f = Math.min(7, Math.max(4, floor));
    return {
      ...base,
      corridor: { x: -3.5, z: 0.3, w: 43.8, d: 2.6 },
      rooms: [
        { x: -16.7, z: -4.8, w: 17.2, d: 7.5, label: `${f}01` },
        {
          x: -1.0,
          z: -4.8,
          w: 13.8,
          d: 7.5,
          label: f === 4 ? '402 IT' : `${f}02`,
          highlight: f === 4 ? 'lab' : undefined,
        },
        { x: 10.9, z: -4.8, w: 9.6, d: 7.5, label: `${f}03`, highlight: 'office' },
        { x: -14.7, z: 5.1, w: 21.0, d: 7.0, label: `${f}04` },
        { x: 7.4, z: 5.1, w: 22.4, d: 7.0, label: `${f}05` },
      ],
    };
  }

  if (buildingId === 'northeast_main_hall') {
    const base: Omit<FloorPlanSpec, 'rooms' | 'corridor'> = {
      buildingId,
      originX: 40,
      originZ: -64,
      halfW: 24.5,
      halfD: 7.5,
      stairs: { x: 21.0, z: -3.85, w: 5.6, d: 6.5 },
      elevator: { x: 16.8, z: -5.8, w: 2.5, d: 2.2 },
      doorX: 0,
      doorZ: 7.3,
    };
    if (floor === 1) {
      return {
        ...base,
        corridor: { x: 0, z: 4.5, w: 47.0, d: 5.0 },
        rooms: [
          { x: -15.6, z: -2.7, w: 15.6, d: 8.6, label: '101' },
          { x: 12.1, z: -2.7, w: 10.6, d: 8.6, label: '102' },
        ],
      };
    }
    if (floor === 4) {
      return {
        ...base,
        corridor: { x: -3.0, z: 4.5, w: 41.2, d: 4.8 },
        rooms: [
          { x: -13.7, z: -2.5, w: 20.0, d: 9.0, label: '401 ЛАБ 1', highlight: 'lab' },
          { x: -0.4, z: -2.5, w: 6.2, d: 9.0, label: '402 ЛАБ.', highlight: 'office' },
          { x: 10.2, z: -2.5, w: 14.6, d: 9.0, label: '403 ЛАБ 2', highlight: 'lab' },
        ],
      };
    }
    const f = floor === 2 ? 2 : 3;
    return {
      ...base,
      corridor: { x: -3.0, z: 0.25, w: 41.2, d: 2.5 },
      rooms: [
        { x: -14.9, z: -4.1, w: 17.6, d: 6.2, label: f === 2 ? '201 ДЕК.' : '312 КАФ.', highlight: 'office' },
        { x: 0.0, z: -4.1, w: 11.8, d: 6.2, label: `${f}02` },
        { x: 10.6, z: -4.1, w: 9.2, d: 6.2, label: `${f}03`, highlight: 'office' },
        { x: -12.8, z: 4.3, w: 21.4, d: 5.6, label: `${f}04` },
        { x: 7.8, z: 4.3, w: 19.4, d: 5.6, label: `${f}05` },
      ],
    };
  }

  if (buildingId === 'building_5_new') {
    return {
      buildingId,
      originX: 44,
      originZ: -12,
      halfW: 5.8,
      halfD: 15.0,
      corridor: { x: 1.5, z: -1.0, w: 5.0, d: 24.0 },
      rooms: [
        { x: -3.2, z: -4.0, w: 3.4, d: 19.0, label: 'СТЕЛЛАЖИ', highlight: 'office' },
        { x: 0.8, z: -4.0, w: 4.0, d: 15.0, label: 'ЧИТ. ЗАЛ', highlight: 'hall' },
        { x: 0.0, z: 10.6, w: 8.6, d: 5.8, label: 'АБОНЕМЕНТ', highlight: 'office' },
      ],
      doorX: 5.4,
      doorZ: 7.5,
    };
  }

  if (buildingId === 'east_rotunda_hall') {
    return {
      buildingId,
      originX: 46,
      originZ: 19,
      halfW: 12.2,
      halfD: 5.6,
      rooms: [
        { x: -6.0, z: 0, w: 11.0, d: 9.6, label: 'IT-ХАБ / ПК', highlight: 'lab' },
        { x: 6.2, z: 0, w: 10.8, d: 9.6, label: '3D-ПРИНТЕРЫ', highlight: 'hall' },
      ],
      doorX: 0,
      doorZ: 5.3,
    };
  }

  if (buildingId === 'south_stadium_pavilion') {
    const f = floor >= 2 ? 2 : 1;
    return {
      buildingId,
      originX: 46,
      originZ: -94,
      halfW: 14.2,
      halfD: 7.5,
      corridor: { x: 0, z: 3.8, w: 26.8, d: 5.2 },
      stairs: { x: 10.8, z: -1.8, w: 4.2, d: 6.2 },
      rooms: [
        { x: -7.5, z: -3.0, w: 11.4, d: 8.0, label: `${f}01` },
        { x: 3.2, z: -3.0, w: 8.8, d: 8.0, label: `${f}02` },
      ],
      doorX: 0,
      doorZ: 7.3,
    };
  }

  if (buildingId === 'sports_gym') {
    return {
      buildingId,
      originX: 19,
      originZ: -94,
      halfW: 11.2,
      halfD: 7.8,
      rooms: [
        { x: 0, z: 0, w: 19.6, d: 13.0, label: 'ПЛОЩАДКА', highlight: 'hall' },
      ],
      doorX: 0,
      doorZ: 7.7,
    };
  }

  return null;
}
