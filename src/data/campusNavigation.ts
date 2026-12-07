import type {
  CampusLocatorItem,
  CampusRouteResult,
  TeacherScheduleEntry,
} from '../types/campus';

export interface WalkwayNode {
  id: string;
  /** Site-local coordinates [sx, sz] */
  pos: [number, number];
  buildingId?: string;
}

/**
 * Connected graph of campus gates, building entrances, walkways, and plazas
 * in site-local coordinates [sx, sz] so 3D routes follow actual sidewalks & alleys.
 */
export const WALKWAY_NODES: WalkwayNode[] = [
  // Key building entrances
  { id: 'main_gate', pos: [-76, 98], buildingId: 'main_gate' },
  { id: 'rectorate', pos: [-65.5, 36], buildingId: 'rectorate' },
  { id: 'green_square', pos: [11, 66], buildingId: 'green_square' },
  { id: 'stadium', pos: [11, 16], buildingId: 'stadium' },
  { id: 'east_rotunda_hall', pos: [46, 28], buildingId: 'east_rotunda_hall' },
  { id: 'building_5_new', pos: [54, -4.5], buildingId: 'building_5_new' },
  { id: 'northeast_main_hall', pos: [40, -51], buildingId: 'northeast_main_hall' },
  { id: 'sports_gym', pos: [19, -82], buildingId: 'sports_gym' },
  { id: 'south_stadium_pavilion', pos: [46, -82], buildingId: 'south_stadium_pavilion' },

  // Walkway junction nodes
  { id: 'j_gate_inner', pos: [-72, 76] },
  { id: 'j_fountain_east', pos: [-64, 52] },
  { id: 'j_main_plaza', pos: [-44, 48] },
  { id: 'j_promenade_south', pos: [11, 96] },
  { id: 'j_promenade_mid', pos: [11, 46] },
  { id: 'j_promenade_north', pos: [11, 24] },
  { id: 'j_south_ave_mid', pos: [-32, 105] },
  { id: 'j_east_plaza_south', pos: [56, 34] },
  { id: 'j_east_plaza_mid', pos: [56, 16] },
  { id: 'j_east_plaza_north', pos: [56, -34] },
  { id: 'j_b2_court_east', pos: [40, -40] },
  { id: 'j_b2_court_west', pos: [11, -40] },
  { id: 'j_west_alley', pos: [-26, -38] },
  { id: 'j_b2_side_path', pos: [6, -64] },
  { id: 'j_north_cluster', pos: [32, -80] },
];

const WALKWAY_EDGES: Array<[string, string]> = [
  // Main Gate -> Main Building & Promenade
  ['main_gate', 'j_gate_inner'],
  ['j_gate_inner', 'j_fountain_east'],
  ['j_fountain_east', 'rectorate'],
  ['j_fountain_east', 'j_main_plaza'],
  ['main_gate', 'j_south_ave_mid'],
  ['j_south_ave_mid', 'j_promenade_south'],

  // Central Promenade -> Stadium & East Plaza
  ['j_promenade_south', 'green_square'],
  ['green_square', 'j_promenade_mid'],
  ['j_main_plaza', 'j_promenade_mid'],
  ['j_promenade_mid', 'j_promenade_north'],
  ['j_promenade_north', 'stadium'],

  // Promenade <-> East Plaza (Technopark, Library)
  ['j_promenade_mid', 'j_east_plaza_south'],
  ['j_promenade_north', 'j_east_plaza_south'],
  ['j_east_plaza_south', 'east_rotunda_hall'],
  ['east_rotunda_hall', 'j_east_plaza_mid'],
  ['j_east_plaza_south', 'j_east_plaza_mid'],
  ['j_east_plaza_mid', 'building_5_new'],
  ['building_5_new', 'j_east_plaza_north'],

  // East Plaza <-> 2nd Academic Building
  ['j_east_plaza_north', 'j_b2_court_east'],
  ['j_b2_court_east', 'northeast_main_hall'],
  ['j_b2_court_east', 'j_b2_court_west'],
  ['j_b2_court_west', 'j_west_alley'],
  ['j_west_alley', 'j_main_plaza'],

  // 2nd Building <-> 5th Building & Sports Hall (via west side walkway of B2)
  ['j_b2_court_west', 'j_b2_side_path'],
  ['j_b2_side_path', 'sports_gym'],
  ['sports_gym', 'j_north_cluster'],
  ['j_north_cluster', 'south_stadium_pavilion'],
  ['northeast_main_hall', 'j_b2_side_path'],
];

const NODE_MAP = new Map<string, WalkwayNode>(
  WALKWAY_NODES.map((n) => [n.id, n])
);

const ADJACENCY = new Map<string, Array<{ to: string; cost: number }>>();
for (const n of WALKWAY_NODES) {
  ADJACENCY.set(n.id, []);
}
for (const [aId, bId] of WALKWAY_EDGES) {
  const a = NODE_MAP.get(aId);
  const b = NODE_MAP.get(bId);
  if (!a || !b) continue;
  const dist = Math.hypot(b.pos[0] - a.pos[0], b.pos[1] - a.pos[1]);
  ADJACENCY.get(aId)!.push({ to: bId, cost: dist });
  ADJACENCY.get(bId)!.push({ to: aId, cost: dist });
}

export function findCampusRoute(
  fromBuildingId: string,
  toBuildingId: string
): CampusRouteResult | null {
  if (!NODE_MAP.has(fromBuildingId) || !NODE_MAP.has(toBuildingId)) {
    return null;
  }
  if (fromBuildingId === toBuildingId) {
    const node = NODE_MAP.get(fromBuildingId)!;
    return {
      fromId: fromBuildingId,
      toId: toBuildingId,
      pointsSite: [node.pos],
      distanceMeters: 0,
      walkMinutes: 0,
    };
  }

  const dist = new Map<string, number>();
  const prev = new Map<string, string | null>();
  const unvisited = new Set<string>();

  for (const n of WALKWAY_NODES) {
    dist.set(n.id, Infinity);
    prev.set(n.id, null);
    unvisited.add(n.id);
  }
  dist.set(fromBuildingId, 0);

  while (unvisited.size > 0) {
    let u: string | null = null;
    let best = Infinity;
    for (const id of unvisited) {
      const d = dist.get(id)!;
      if (d < best) {
        best = d;
        u = id;
      }
    }
    if (!u || best === Infinity || u === toBuildingId) break;
    unvisited.delete(u);

    for (const edge of ADJACENCY.get(u) ?? []) {
      if (!unvisited.has(edge.to)) continue;
      const alt = best + edge.cost;
      if (alt < dist.get(edge.to)!) {
        dist.set(edge.to, alt);
        prev.set(edge.to, u);
      }
    }
  }

  const totalDist = dist.get(toBuildingId) ?? Infinity;
  if (!Number.isFinite(totalDist)) return null;

  const pathIds: string[] = [];
  let cur: string | null = toBuildingId;
  while (cur) {
    pathIds.unshift(cur);
    cur = prev.get(cur) ?? null;
  }

  const pointsSite = pathIds.map((id) => NODE_MAP.get(id)!.pos);
  const distanceMeters = Math.round(totalDist);
  const walkMinutes = Math.max(1, Math.round(distanceMeters / 75));

  return {
    fromId: fromBuildingId,
    toId: toBuildingId,
    pointsSite,
    distanceMeters,
    walkMinutes,
  };
}

// Indoor door coordinates [localX, localZ, floorNum] inside multi-story buildings
const INDOOR_DOOR_TARGETS: Record<string, { localX: number; corridorZ: number; doorZ: number; floor: number }> = {
  loc_rectorate: { localX: -16.5, corridorZ: 0.3, doorZ: -2.2, floor: 2 },
  loc_accounting: { localX: -16.5, corridorZ: 0.3, doorZ: 2.8, floor: 2 },
  loc_hr: { localX: -1.0, corridorZ: 0.3, doorZ: 2.8, floor: 2 },
  loc_legal_intl: { localX: -12.5, corridorZ: 0.3, doorZ: -2.2, floor: 3 },
  loc_law_faculty: { localX: 7.8, corridorZ: 0.3, doorZ: -2.2, floor: 3 },
  loc_rect_306: { localX: 9.4, corridorZ: 0.3, doorZ: 2.8, floor: 3 },
  loc_rect_401: { localX: -16.7, corridorZ: 0.3, doorZ: -2.2, floor: 4 },
  loc_rect_computer_lab: { localX: -1.0, corridorZ: 0.3, doorZ: -2.2, floor: 4 },
  loc_rect_403: { localX: 10.9, corridorZ: 0.3, doorZ: -2.2, floor: 4 },
  loc_rect_501: { localX: -16.7, corridorZ: 0.3, doorZ: -2.2, floor: 5 },
  loc_business_faculty: { localX: 10.9, corridorZ: 0.3, doorZ: -2.2, floor: 5 },
  loc_rect_505: { localX: 7.4, corridorZ: 0.3, doorZ: 2.8, floor: 5 },
  loc_assembly_hall: { localX: 12.5, corridorZ: 0.0, doorZ: 0.0, floor: 6 },
  loc_masters: { localX: -1.0, corridorZ: 0.3, doorZ: -2.2, floor: 7 },
  loc_rect_703: { localX: 10.9, corridorZ: 0.3, doorZ: -2.2, floor: 7 },
  loc_innov_tech: { localX: -15.0, corridorZ: 0.25, doorZ: -2.2, floor: 2 },
  loc_b2_202: { localX: 0.0, corridorZ: 0.25, doorZ: -2.2, floor: 2 },
  loc_b2_203: { localX: 10.6, corridorZ: 0.25, doorZ: -2.2, floor: 2 },
  loc_tajik_lang: { localX: -15.0, corridorZ: 0.25, doorZ: -2.2, floor: 3 },
  loc_b2_302: { localX: 0.0, corridorZ: 0.25, doorZ: -2.2, floor: 3 },
  loc_b2_303: { localX: 10.6, corridorZ: 0.25, doorZ: -2.2, floor: 3 },
  loc_b2_lab1: { localX: -13.5, corridorZ: 4.2, doorZ: 0.5, floor: 4 },
  loc_b2_lab_assistant: { localX: -0.4, corridorZ: 4.2, doorZ: 0.5, floor: 4 },
  loc_b2_lab2: { localX: 9.0, corridorZ: 4.2, doorZ: 0.5, floor: 4 },
  loc_b5_aud: { localX: -4.0, corridorZ: 1.5, doorZ: -1.5, floor: 1 },
  loc_b5_201: { localX: -4.0, corridorZ: 1.5, doorZ: -1.5, floor: 2 },
};

export function buildIndoorWayfindingRoute(
  fromBuildingId: string,
  locator: CampusLocatorItem
): CampusRouteResult | null {
  const baseRoute = findCampusRoute(fromBuildingId, locator.buildingId);
  if (!baseRoute) return null;

  const targetSpec = INDOOR_DOOR_TARGETS[locator.id];
  const targetFloor = locator.floorNum ?? targetSpec?.floor ?? 1;
  const indoorPts: Array<[number, number, number]> = baseRoute.pointsSite.map(
    ([sx, sz]) => [sx, 0.28, sz]
  );

  if (locator.buildingId === 'rectorate' && targetSpec) {
    const rX = -86;
    const rZ = 20;
    indoorPts.push([rX + 20.5, 0.95, rZ + 9.4]); // Portico entrance
    indoorPts.push([rX + 20.5, 0.95, rZ + 2.5]); // Ground lobby
    for (let f = 1; f < targetSpec.floor; f++) {
      const y0 = f === 1 ? 0.95 : 4.35 + (f - 2) * 3.45;
      const y1 = 4.35 + (f - 1) * 3.45;
      const yMid = (y0 + y1) * 0.5;
      indoorPts.push([rX + 20.8, y0 + 0.1, rZ - 1.5]);
      indoorPts.push([rX + 20.8, yMid + 0.1, rZ - 6.8]);
      indoorPts.push([rX + 23.8, yMid + 0.1, rZ - 6.8]);
      indoorPts.push([rX + 23.8, y1 + 0.1, rZ - 1.4]);
    }
    const destY = targetSpec.floor === 1 ? 0.95 : 4.35 + (targetSpec.floor - 2) * 3.45;
    indoorPts.push([rX + 20.5, destY + 0.1, rZ + targetSpec.corridorZ]);
    indoorPts.push([rX + targetSpec.localX, destY + 0.1, rZ + targetSpec.corridorZ]);
    if (targetSpec.doorZ !== targetSpec.corridorZ) {
      indoorPts.push([rX + targetSpec.localX, destY + 0.1, rZ + targetSpec.doorZ]);
    }
  } else if (locator.buildingId === 'northeast_main_hall' && targetSpec) {
    const b2X = 40;
    const b2Z = -64;
    indoorPts.push([b2X, 0.9, b2Z + 7.2]); // Recessed portico
    indoorPts.push([b2X, 0.9, b2Z + 2.5]); // Lobby
    indoorPts.push([b2X + 19.6, 0.9, b2Z + 1.2]);
    for (let f = 1; f < targetSpec.floor; f++) {
      const y0 = f === 1 ? 0.9 : 4.3 + (f - 2) * 3.45;
      const y1 = 4.3 + (f - 1) * 3.45;
      const yMid = (y0 + y1) * 0.5;
      indoorPts.push([b2X + 19.6, y0 + 0.1, b2Z - 0.8]);
      indoorPts.push([b2X + 19.6, yMid + 0.1, b2Z - 6.0]);
      indoorPts.push([b2X + 22.4, yMid + 0.1, b2Z - 6.0]);
      indoorPts.push([b2X + 22.4, y1 + 0.1, b2Z - 0.8]);
    }
    const destY = targetSpec.floor === 1 ? 0.9 : 4.3 + (targetSpec.floor - 2) * 3.45;
    indoorPts.push([b2X + 19.6, destY + 0.1, b2Z + targetSpec.corridorZ]);
    indoorPts.push([b2X + targetSpec.localX, destY + 0.1, b2Z + targetSpec.corridorZ]);
    indoorPts.push([b2X + targetSpec.localX, destY + 0.1, b2Z + targetSpec.doorZ]);
  } else if (locator.buildingId === 'south_stadium_pavilion') {
    const b5X = 46;
    const b5Z = -94;
    indoorPts.push([b5X, 0.72, b5Z + 5.2]);
    indoorPts.push([b5X, 0.72, b5Z + 1.5]);
    if (targetFloor >= 2) {
      indoorPts.push([b5X + 6.5, 0.72, b5Z + 0.5]);
      indoorPts.push([b5X + 6.5, 4.15, b5Z - 2.0]);
      indoorPts.push([b5X - 3.5, 4.15, b5Z + 1.0]);
    }
  } else if (locator.buildingId === 'building_5_new') {
    indoorPts.push([46.5, 0.85, -5.5]);
    indoorPts.push([44.0, 0.85, -12.0]);
  } else if (locator.buildingId === 'east_rotunda_hall') {
    indoorPts.push([46.0, 0.75, 22.5]);
    indoorPts.push([46.0, 0.75, 18.5]);
  } else if (locator.buildingId === 'sports_gym') {
    indoorPts.push([19.0, 0.72, -88.5]);
    indoorPts.push([19.0, 0.72, -93.0]);
  }

  let extraMeters = 0;
  for (let i = baseRoute.pointsSite.length - 1; i < indoorPts.length - 1; i++) {
    if (i < 0) continue;
    const a = indoorPts[i];
    const b = indoorPts[i + 1];
    extraMeters += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  }
  const totalMeters = Math.round(baseRoute.distanceMeters + extraMeters);
  return {
    ...baseRoute,
    indoorPointsSite: indoorPts.length >= 2 ? indoorPts : undefined,
    targetFloor,
    targetRoomLabelRu: `${locator.titleRu} (${locator.floorRu}, ${locator.room})`,
    targetRoomLabelTj: `${locator.titleTj} (${locator.floorTj}, ${locator.room})`,
    distanceMeters: totalMeters,
    walkMinutes: Math.max(1, Math.round(totalMeters / 72)),
  };
}

export const CAMPUS_LOCATOR_ITEMS: CampusLocatorItem[] = [
  {
    id: 'loc_assembly_hall',
    buildingId: 'rectorate',
    floorRu: '6-й этаж',
    floorTj: 'Ошёнаи 6-ум',
    floorNum: 6,
    room: '601 (Зал)',
    titleRu: 'Актовый зал (Конференц-зал)',
    titleTj: 'Толори маҷлисгоҳ (Актовый зал)',
    personRu: 'Сцена, трибуна, экран и зрительный зал',
    personTj: 'Саҳна, минбар, экран ва толори нишаст',
    hoursRu: 'Пн–Сб · 08:00–18:00',
    hoursTj: 'Дш–Шб · 08:00–18:00',
    kind: 'facility',
  },
  {
    id: 'loc_rect_computer_lab',
    buildingId: 'rectorate',
    floorRu: '4-й этаж',
    floorTj: 'Ошёнаи 4-ум',
    floorNum: 4,
    room: '402',
    titleRu: 'Компьютерный класс (Главный корпус)',
    titleTj: 'Синфхонаи компютерӣ (Бинои асосӣ)',
    personRu: 'ПК, серверная стойка, проектор и кондиционер',
    personTj: 'Компютерҳо, сервер, проектор ва кондитсионер',
    hoursRu: 'Пн–Сб · 08:00–17:30',
    hoursTj: 'Дш–Шб · 08:00–17:30',
    kind: 'facility',
  },
  {
    id: 'loc_b2_lab1',
    buildingId: 'northeast_main_hall',
    floorRu: '4-й этаж',
    floorTj: 'Ошёнаи 4-ум',
    floorNum: 4,
    room: '401 (Лаб. №1)',
    titleRu: 'Компьютерный класс №1 (Лаборатория №1)',
    titleTj: 'Синфхонаи компютерии №1 (Лабораторияи №1)',
    personRu: 'IT-блок 2-го корпуса · Сетевые рабочие станции',
    personTj: 'Бахши IT-и бинои 2-юм · Пойгоҳҳои компютерӣ',
    hoursRu: 'Пн–Сб · 08:00–18:00',
    hoursTj: 'Дш–Шб · 08:00–18:00',
    kind: 'facility',
  },
  {
    id: 'loc_b2_lab2',
    buildingId: 'northeast_main_hall',
    floorRu: '4-й этаж',
    floorTj: 'Ошёнаи 4-ум',
    floorNum: 4,
    room: '403 (Лаб. №2)',
    titleRu: 'Компьютерный класс №2 (Лаборатория №2)',
    titleTj: 'Синфхонаи компютерии №2 (Лабораторияи №2)',
    personRu: 'IT-блок 2-го корпуса · Практические занятия',
    personTj: 'Бахши IT-и бинои 2-юм · Дарсҳои амалӣ',
    hoursRu: 'Пн–Сб · 08:00–18:00',
    hoursTj: 'Дш–Шб · 08:00–18:00',
    kind: 'facility',
  },
  {
    id: 'loc_b2_lab_assistant',
    buildingId: 'northeast_main_hall',
    floorRu: '4-й этаж',
    floorTj: 'Ошёнаи 4-ум',
    floorNum: 4,
    room: '402 (Лаборантская)',
    titleRu: 'Лаборантская комната (2-й корпус)',
    titleTj: 'Лаборантхона (Бинои 2-юм)',
    personRu: 'Сетевое оборудование, серверная и техподдержка',
    personTj: 'Таҷҳизоти шабакавӣ ва дастгирии техникӣ',
    hoursRu: 'Пн–Сб · 08:00–17:30',
    hoursTj: 'Дш–Шб · 08:00–17:30',
    kind: 'facility',
  },
  {
    id: 'loc_rectorate',
    buildingId: 'rectorate',
    floorRu: '2-й этаж',
    floorTj: 'Ошёнаи 2-юм',
    floorNum: 2,
    room: '201–202',
    titleRu: 'Ректорат и приёмная ректора',
    titleTj: 'Раёсати донишгоҳ ва қабулгоҳи ректор',
    personRu: 'Администрация ТГУПБП (ДДҲБСТ)',
    personTj: 'Маъмурияти ДДҲБСТ',
    hoursRu: 'Пн–Пт · 08:00–17:00',
    hoursTj: 'Дш–Ҷм · 08:00–17:00',
    kind: 'admin',
  },
  {
    id: 'loc_accounting',
    buildingId: 'rectorate',
    floorRu: '2-й этаж',
    floorTj: 'Ошёнаи 2-юм',
    floorNum: 2,
    room: '204',
    titleRu: 'Бухгалтерия университета',
    titleTj: 'Муҳосиботи донишгоҳ',
    personRu: 'Финансово-расчётный отдел · Каб. 204',
    personTj: 'Шӯъбаи молия ва ҳисобдорӣ · Ҳуҷраи 204',
    hoursRu: 'Пн–Пт · 08:00–17:00',
    hoursTj: 'Дш–Ҷм · 08:00–17:00',
    kind: 'admin',
  },
  {
    id: 'loc_hr',
    buildingId: 'rectorate',
    floorRu: '2-й этаж',
    floorTj: 'Ошёнаи 2-юм',
    floorNum: 2,
    room: '205',
    titleRu: 'Отдел кадров и Учёный совет',
    titleTj: 'Шӯъбаи кадрҳо ва Шӯрои олимон',
    personRu: 'Административный блок · Каб. 205–206',
    personTj: 'Бахши маъмурӣ · Ҳуҷраҳои 205–206',
    hoursRu: 'Пн–Пт · 08:00–17:00',
    hoursTj: 'Дш–Ҷм · 08:00–17:00',
    kind: 'admin',
  },
  {
    id: 'loc_legal_intl',
    buildingId: 'rectorate',
    floorRu: '3-й этаж',
    floorTj: 'Ошёнаи 3-юм',
    floorNum: 3,
    room: '301–302',
    titleRu: 'Юридический и международный отделы',
    titleTj: 'Шӯъбаҳои ҳуқуқӣ ва байналмилалӣ',
    personRu: 'Западное крыло 3-го этажа · Канцелярия (303)',
    personTj: 'Қисми ғарбии ошёнаи 3 · Дафтардорӣ (303)',
    hoursRu: 'Пн–Пт · 08:00–17:00',
    hoursTj: 'Дш–Ҷм · 08:00–17:00',
    kind: 'admin',
  },
  {
    id: 'loc_law_faculty',
    buildingId: 'rectorate',
    floorRu: '3-й этаж',
    floorTj: 'Ошёнаи 3-юм',
    floorNum: 3,
    room: '305',
    titleRu: 'Юридический факультет (Деканат)',
    titleTj: 'Факултети ҳуқуқшиносӣ (Деканат)',
    personRu: 'Восточное крыло 3-го этажа · Кафедры права',
    personTj: 'Қисми шарқии ошёнаи 3 · Кафедраҳои ҳуқуқ',
    hoursRu: 'Пн–Сб · 08:00–16:30',
    hoursTj: 'Дш–Шб · 08:00–16:30',
    kind: 'faculty',
  },
  {
    id: 'loc_business_faculty',
    buildingId: 'rectorate',
    floorRu: '5-й этаж',
    floorTj: 'Ошёнаи 5-ум',
    floorNum: 5,
    room: '503',
    titleRu: 'Факультет бизнеса и управления',
    titleTj: 'Факултети бизнес ва идоракунӣ',
    personRu: 'Деканат и кафедра менеджмента',
    personTj: 'Деканат ва кафедраи менеҷмент',
    hoursRu: 'Пн–Сб · 08:00–16:30',
    hoursTj: 'Дш–Шб · 08:00–16:30',
    kind: 'faculty',
  },
  {
    id: 'loc_masters',
    buildingId: 'rectorate',
    floorRu: '7-й этаж',
    floorTj: 'Ошёнаи 7-ум',
    floorNum: 7,
    room: '701–705',
    titleRu: 'Аудитории магистратуры и политологии',
    titleTj: 'Синфхонаҳои магистратура ва сиёсатшиносӣ',
    personRu: 'Верхний учебный этаж Главного корпуса',
    personTj: 'Ошёнаи болоии таълимии Бинои асосӣ',
    hoursRu: 'Пн–Сб · 08:00–16:30',
    hoursTj: 'Дш–Шб · 08:00–16:30',
    kind: 'department',
  },
  {
    id: 'loc_tajik_lang',
    buildingId: 'northeast_main_hall',
    floorRu: '3-й этаж',
    floorTj: 'Ошёнаи 3-юм',
    floorNum: 3,
    room: '312',
    titleRu: 'Кафедра таджикского языка и литературы',
    titleTj: 'Кафедраи забон ва адабиёти тоҷик',
    personRu: 'Кенҷаев Ю. · Преподавательский состав',
    personTj: 'Кенҷаев Ю. · Ҳайати омӯзгорон',
    hoursRu: 'Пн–Сб · 08:00–16:30',
    hoursTj: 'Дш–Шб · 08:00–16:30',
    kind: 'department',
  },
  {
    id: 'loc_innov_tech',
    buildingId: 'northeast_main_hall',
    floorRu: '2-й этаж',
    floorTj: 'Ошёнаи 2-юм',
    floorNum: 2,
    room: '201',
    titleRu: 'Факультет инновационных технологий и бухгалтерии (Деканат)',
    titleTj: 'Факултети технологияҳои инноватсионӣ ва баҳисобгирӣ (Деканат)',
    personRu: 'Деканат ФТИиБ · Каб. 201',
    personTj: 'Деканати факултет · Ҳуҷраи 201',
    hoursRu: 'Пн–Сб · 08:00–17:00',
    hoursTj: 'Дш–Шб · 08:00–17:00',
    kind: 'faculty',
  },
  {
    id: 'loc_web_design',
    buildingId: 'east_rotunda_hall',
    floorRu: '1-й этаж',
    floorTj: 'Ошёнаи 1-ум',
    floorNum: 1,
    room: 'Lab 2',
    titleRu: 'Лаборатория веб-дизайна и IT (1-31.03.04.08)',
    titleTj: 'Лабораторияи веб-дизайн ва IT (1-31.03.04.08)',
    personRu: 'Технопарк ДДҲБСТ · Компьютерный хаб',
    personTj: 'Парки технологии ДДҲБСТ · Маркази IT',
    hoursRu: 'Пн–Сб · 08:30–18:00',
    hoursTj: 'Дш–Шб · 08:30–18:00',
    kind: 'department',
  },
  {
    id: 'loc_library_hall',
    buildingId: 'building_5_new',
    floorRu: '1–2 этажи',
    floorTj: 'Ошёнаи 1–2',
    floorNum: 1,
    room: 'Читальный зал 1',
    titleRu: 'Научная и электронная библиотека',
    titleTj: 'Китобхонаи илмӣ ва электронӣ',
    personRu: 'Абонемент и ротонда для чтения',
    personTj: 'Шӯъбаи хизматрасонӣ ва толори хониш',
    hoursRu: 'Пн–Сб · 08:00–18:00',
    hoursTj: 'Дш–Шб · 08:00–18:00',
    kind: 'facility',
  },
  {
    id: 'loc_b5_aud',
    buildingId: 'south_stadium_pavilion',
    floorRu: '1-й этаж',
    floorTj: 'Ошёнаи 1-ум',
    floorNum: 1,
    room: '105',
    titleRu: 'Семинарские аудитории 5-го корпуса',
    titleTj: 'Синфхонаҳои семинарии бинои 5-ум',
    personRu: 'Преподавательская и учебный отдел',
    personTj: 'Утоқи омӯзгорон ва қисми таълим',
    hoursRu: 'Пн–Сб · 08:00–16:30',
    hoursTj: 'Дш–Шб · 08:00–16:30',
    kind: 'department',
  },
  {
    id: 'loc_sport_dept',
    buildingId: 'sports_gym',
    floorRu: '1-й этаж',
    floorTj: 'Ошёнаи 1-ум',
    floorNum: 1,
    room: 'Зал 1',
    titleRu: 'Кафедра физического воспитания',
    titleTj: 'Кафедраи тарбияи ҷисмонӣ',
    personRu: 'Тренерская и крытая площадка',
    personTj: 'Утоқи мураббиён ва майдони варзишӣ',
    hoursRu: 'Пн–Сб · 08:00–19:00',
    hoursTj: 'Дш–Шб · 08:00–19:00',
    kind: 'facility',
  },
];

export const TEACHER_DIRECTORY: TeacherScheduleEntry[] = [
  {
    id: 't_kenjaev',
    nameRu: 'Кенҷаев Ю.',
    nameTj: 'Кенҷаев Ю.',
    roleRu: 'Доцент · Заведующий кафедрой',
    roleTj: 'Дотсент · Мудири кафедра',
    facultyRu: 'Кафедра таджикского языка и литературы',
    facultyTj: 'Кафедраи забон ва адабиёти тоҷик',
    officeBuildingId: 'northeast_main_hall',
    officeFloor: 3,
    officeRoom: 'Каб. 312',
    officeLocatorId: 'loc_tajik_lang',
    classBuildingId: 'northeast_main_hall',
    classFloor: 3,
    classRoom: 'Ауд. 302',
    classLocatorId: 'loc_b2_302',
    subjectRu: 'Таджикский язык и деловая риторика',
    subjectTj: 'Забони тоҷикӣ ва суханварӣ',
    pairTime: '09:35 – 10:55',
  },
  {
    id: 't_rahimov',
    nameRu: 'Рахимов А.М.',
    nameTj: 'Раҳимов А.М.',
    roleRu: 'Профессор · Право и госуправление',
    roleTj: 'Профессор · Ҳуқуқ ва идоракунӣ',
    facultyRu: 'Юридический факультет',
    facultyTj: 'Факултети ҳуқуқшиносӣ',
    officeBuildingId: 'rectorate',
    officeFloor: 3,
    officeRoom: 'Деканат 305',
    officeLocatorId: 'loc_law_faculty',
    classBuildingId: 'rectorate',
    classFloor: 3,
    classRoom: 'Ауд. 306',
    classLocatorId: 'loc_rect_306',
    subjectRu: 'Конституционное право РТ',
    subjectTj: 'Ҳуқуқи конститутсионии ҶТ',
    pairTime: '08:00 – 09:20',
  },
  {
    id: 't_mirzoev',
    nameRu: 'Мирзоев Д.С.',
    nameTj: 'Мирзоев Д.С.',
    roleRu: 'Старший преподаватель · IT и AI',
    roleTj: 'Омӯзгори калон · IT ва зеҳни сунъӣ',
    facultyRu: 'Факультет инновационных технологий (ФТИиБ)',
    facultyTj: 'Факултети технологияҳои инноватсионӣ (ФТИваБ)',
    officeBuildingId: 'northeast_main_hall',
    officeFloor: 4,
    officeRoom: 'Лаб. 402',
    officeLocatorId: 'loc_b2_lab_assistant',
    classBuildingId: 'northeast_main_hall',
    classFloor: 4,
    classRoom: 'Комп. класс 401',
    classLocatorId: 'loc_b2_lab1',
    subjectRu: 'Веб-архитектура и алгоритмы ИИ',
    subjectTj: 'Меъмории веб ва алгоритмҳои AI',
    pairTime: '09:35 – 10:55',
  },
  {
    id: 't_karimova',
    nameRu: 'Каримова М.Ф.',
    nameTj: 'Каримова М.Ф.',
    roleRu: 'Доцент · Менеджмент и маркетинг',
    roleTj: 'Дотсент · Менеҷмент ва маркетинг',
    facultyRu: 'Факультет бизнеса и управления',
    facultyTj: 'Факултети бизнес ва идоракунӣ',
    officeBuildingId: 'rectorate',
    officeFloor: 5,
    officeRoom: 'Деканат 503',
    officeLocatorId: 'loc_business_faculty',
    classBuildingId: 'rectorate',
    classFloor: 5,
    classRoom: 'Ауд. 501',
    classLocatorId: 'loc_rect_501',
    subjectRu: 'Стратегический бизнес-менеджмент',
    subjectTj: 'Менеҷменти стратегии бизнес',
    pairTime: '11:10 – 12:30',
  },
  {
    id: 't_navruzov',
    nameRu: 'Наврузов Б.Х.',
    nameTj: 'Наврӯзов Б.Х.',
    roleRu: 'Доцент · Финансы и аудит',
    roleTj: 'Дотсент · Молия ва аудит',
    facultyRu: 'Факультет финансов и бухучёта',
    facultyTj: 'Факултети молия ва баҳисобгирӣ',
    officeBuildingId: 'northeast_main_hall',
    officeFloor: 2,
    officeRoom: 'Каф. 203',
    officeLocatorId: 'loc_b2_203',
    classBuildingId: 'northeast_main_hall',
    classFloor: 2,
    classRoom: 'Ауд. 202',
    classLocatorId: 'loc_b2_202',
    subjectRu: 'Цифровой банкинг и налоги',
    subjectTj: 'Бонкдории рақамӣ ва андоз',
    pairTime: '09:35 – 10:55',
  },
  {
    id: 't_sultonova',
    nameRu: 'Султонова З.Р.',
    nameTj: 'Султонова З.Р.',
    roleRu: 'Преподаватель · Веб-дизайн (1-31.03.04)',
    roleTj: 'Омӯзгор · Веб-дизайн (1-31.03.04)',
    facultyRu: 'Технопарк ДДҲБСТ',
    facultyTj: 'Парки технологии ДДҲБСТ',
    officeBuildingId: 'east_rotunda_hall',
    officeFloor: 1,
    officeRoom: 'Технопарк · Lab 2',
    officeLocatorId: 'loc_web_design',
    classBuildingId: 'northeast_main_hall',
    classFloor: 4,
    classRoom: 'Комп. класс 403',
    classLocatorId: 'loc_b2_lab2',
    subjectRu: '3D-графика и UX-проектирование',
    subjectTj: 'Графикаи 3D ва тарроҳии UX',
    pairTime: '11:10 – 12:30',
  },
  {
    id: 't_boboev',
    nameRu: 'Бобоев Ш.К.',
    nameTj: 'Бобоев Ш.К.',
    roleRu: 'Профессор · Политология',
    roleTj: 'Профессор · Сиёсатшиносӣ',
    facultyRu: 'Факультет политологии и международных отношений',
    facultyTj: 'Факултети сиёсатшиносӣ ва муносибатҳои байналмилалӣ',
    officeBuildingId: 'rectorate',
    officeFloor: 7,
    officeRoom: 'Каф. 703',
    officeLocatorId: 'loc_rect_703',
    classBuildingId: 'rectorate',
    classFloor: 7,
    classRoom: 'Ауд. 702',
    classLocatorId: 'loc_masters',
    subjectRu: 'Мировая политика и дипломатия',
    subjectTj: 'Сиёсати ҷаҳонӣ ва дипломатия',
    pairTime: '13:30 – 14:50',
  },
  {
    id: 't_ahmadov',
    nameRu: 'Ахмадов И.Т.',
    nameTj: 'Аҳмадов И.Т.',
    roleRu: 'Доцент · Кибербезопасность',
    roleTj: 'Дотсент · Амнияти киберӣ',
    facultyRu: 'Главный корпус · Центр ИКТ',
    facultyTj: 'Бинои асосӣ · Маркази ТИК',
    officeBuildingId: 'rectorate',
    officeFloor: 4,
    officeRoom: 'Каф. 403',
    officeLocatorId: 'loc_rect_403',
    classBuildingId: 'rectorate',
    classFloor: 4,
    classRoom: 'Комп. класс 402',
    classLocatorId: 'loc_rect_computer_lab',
    subjectRu: 'Защита информационных систем',
    subjectTj: 'Ҳифзи низомҳои иттилоотӣ',
    pairTime: '09:35 – 10:55',
  },
  {
    id: 't_sharipov',
    nameRu: 'Шарипов Ф.Н.',
    nameTj: 'Шарипов Ф.Н.',
    roleRu: 'Преподаватель · Иностранные языки',
    roleTj: 'Омӯзгор · Забонҳои хориҷӣ',
    facultyRu: '5-й учебный корпус',
    facultyTj: 'Бинои таълимии 5-ум',
    officeBuildingId: 'south_stadium_pavilion',
    officeFloor: 1,
    officeRoom: 'Каб. 105',
    officeLocatorId: 'loc_b5_aud',
    classBuildingId: 'south_stadium_pavilion',
    classFloor: 2,
    classRoom: 'Ауд. 201',
    classLocatorId: 'loc_b5_201',
    subjectRu: 'Академический английский язык',
    subjectTj: 'Забони англисии академӣ',
    pairTime: '08:00 – 09:20',
  },
  {
    id: 't_usmonov',
    nameRu: 'Усмонов Т.Дж.',
    nameTj: 'Усмонов Т.Ҷ.',
    roleRu: 'Старший тренер · Физвоспитание',
    roleTj: 'Мураббии калон · Тарбияи ҷисмонӣ',
    facultyRu: 'Спортивный комплекс ДДҲБСТ',
    facultyTj: 'Маҷмааи варзишии ДДҲБСТ',
    officeBuildingId: 'sports_gym',
    officeFloor: 1,
    officeRoom: 'Тренерская',
    officeLocatorId: 'loc_sport_dept',
    classBuildingId: 'sports_gym',
    classFloor: 1,
    classRoom: 'Зал мини-футбола',
    classLocatorId: 'loc_sport_dept',
    subjectRu: 'Спортивная подготовка и мини-футбол',
    subjectTj: 'Омодагии варзишӣ ва мини-футбол',
    pairTime: '15:05 – 16:25',
  },
];

export function getTeacherActiveAssignment(
  teacher: TeacherScheduleEntry,
  isBreak: boolean
): {
  buildingId: string;
  floor: number;
  room: string;
  locatorItem: CampusLocatorItem;
  statusRu: string;
  statusTj: string;
} {
  const buildingId = isBreak ? teacher.officeBuildingId : teacher.classBuildingId;
  const floor = isBreak ? teacher.officeFloor : teacher.classFloor;
  const room = isBreak ? teacher.officeRoom : teacher.classRoom;
  const locatorId = isBreak ? teacher.officeLocatorId : teacher.classLocatorId;
  const statusRu = isBreak
    ? `На перемене: на кафедре (${room})`
    : `Ведёт пару: ${teacher.subjectRu} (${room})`;
  const statusTj = isBreak
    ? `Дар танаффус: дар кафедра (${room})`
    : `Дарс мегузаронад: ${teacher.subjectTj} (${room})`;

  const existing = CAMPUS_LOCATOR_ITEMS.find((item) => item.id === locatorId);
  const locatorItem: CampusLocatorItem = existing
    ? {
        ...existing,
        buildingId,
        floorNum: floor,
        floorRu: `${floor}-й этаж`,
        floorTj: `Ошёнаи ${floor}-ум`,
        room,
        titleRu: `${teacher.nameRu} · ${room}`,
        titleTj: `${teacher.nameTj} · ${room}`,
        personRu: statusRu,
        personTj: statusTj,
      }
    : {
        id: locatorId,
        buildingId,
        floorRu: `${floor}-й этаж`,
        floorTj: `Ошёнаи ${floor}-ум`,
        floorNum: floor,
        room,
        titleRu: `${teacher.nameRu} · ${room}`,
        titleTj: `${teacher.nameTj} · ${room}`,
        personRu: statusRu,
        personTj: statusTj,
        hoursRu: teacher.pairTime,
        hoursTj: teacher.pairTime,
        kind: 'department',
      };

  return {
    buildingId,
    floor,
    room,
    locatorItem,
    statusRu,
    statusTj,
  };
}

/**
 * Identify the user's current campus zone or building interior from site-local [sx, sz].
 */
export function detectCampusZone(
  sx: number,
  sz: number
): { zoneRu: string; zoneTj: string } {
  if (sx >= -108 && sx <= -68 && sz >= 8 && sz <= 34) {
    return {
      zoneRu: 'Главный корпус (внутри)',
      zoneTj: 'Бинои асосӣ (дохил)',
    };
  }
  if (sx >= 14 && sx <= 66 && sz >= -73 && sz <= -55) {
    return {
      zoneRu: '2-й корпус (внутри)',
      zoneTj: 'Бинои 2-юм (дохил)',
    };
  }
  if (sx >= 37 && sx <= 51 && sz >= -27 && sz <= 2) {
    return {
      zoneRu: 'Библиотека (внутри)',
      zoneTj: 'Китобхона (дохил)',
    };
  }
  if (sx >= 37 && sx <= 55 && sz >= 11 && sz <= 27) {
    return {
      zoneRu: 'Технопарк ДДҲБСТ',
      zoneTj: 'Парки технологии ДДҲБСТ',
    };
  }
  if (sx >= 34 && sx <= 58 && sz >= -92 && sz <= -76) {
    return {
      zoneRu: '5-й учебный корпус',
      zoneTj: 'Бинои таълимии 5-ум',
    };
  }
  if (sx >= 7 && sx <= 31 && sz >= -92 && sz <= -76) {
    return {
      zoneRu: 'Спортзал ДДҲБСТ',
      zoneTj: 'Толори варзишӣ',
    };
  }
  if (sx >= -24 && sx <= 28 && sz >= -34 && sz <= 14) {
    return {
      zoneRu: 'Стадион кампуса',
      zoneTj: 'Варзишгоҳи шаҳрак',
    };
  }
  if (sx >= -116 && sx <= -64 && sz >= 36 && sz <= 56) {
    return {
      zoneRu: 'Площадь и фонтан Ректората',
      zoneTj: 'Майдон ва фаввораи Раёсат',
    };
  }
  if (sx >= -92 && sx <= -60 && sz >= 86 && sz <= 108) {
    return {
      zoneRu: 'Главные ворота кампуса',
      zoneTj: 'Дарвозаи асосии шаҳрак',
    };
  }
  if (sx >= 2 && sx <= 20 && sz >= 22 && sz <= 104) {
    return {
      zoneRu: 'Центральная парковая аллея',
      zoneTj: 'Хиёбони марказии боғ',
    };
  }
  if (sx >= 28 && sx <= 68 && sz >= -38 && sz <= 38) {
    return {
      zoneRu: 'Восточная площадь',
      zoneTj: 'Майдони шарқӣ',
    };
  }
  if (sx >= -150 && sx <= 140 && sz >= 108 && sz <= 132) {
    return {
      zoneRu: 'Проспект Ташкентский',
      zoneTj: 'Хиёбони Тошканд',
    };
  }
  if (sx >= 134 && sx <= 190 && sz >= 90 && sz <= 145) {
    return {
      zoneRu: 'Кольцевая стела',
      zoneTj: 'Давраи стелаи хуҷандӣ',
    };
  }
  if (sx >= -138 && sx <= 130 && sz >= -108 && sz <= 108) {
    return {
      zoneRu: 'Территория кампуса',
      zoneTj: 'Ҳудуди шаҳрак',
    };
  }
  return {
    zoneRu: '17-й мкр., Худжанд',
    zoneTj: 'Маҳаллаи 17, Хуҷанд',
  };
}

/**
 * Compute real-time remaining distance, turn-by-turn guidance, and arrival state
 * from user's current site-local [sx, sz] and camera heading to the active route.
 */
export function computeLiveRouteProgress(
  route: CampusRouteResult,
  userSx: number,
  userSz: number,
  destNameRu: string,
  destNameTj: string
): {
  remainingMeters: number;
  walkMinutes: number;
  instructionRu: string;
  instructionTj: string;
  arrived: boolean;
} {
  const pts = route.pointsSite;
  if (pts.length === 0) {
    return {
      remainingMeters: 0,
      walkMinutes: 0,
      instructionRu: '',
      instructionTj: '',
      arrived: false,
    };
  }

  const endPt = pts[pts.length - 1];
  const distToEnd = Math.hypot(endPt[0] - userSx, endPt[1] - userSz);

  if (distToEnd <= 7.2) {
    return {
      remainingMeters: 0,
      walkMinutes: 0,
      instructionRu: `Вы прибыли: ${destNameRu}`,
      instructionTj: `Шумо расидед: ${destNameTj}`,
      arrived: true,
    };
  }

  if (pts.length === 1) {
    const meters = Math.round(distToEnd);
    return {
      remainingMeters: meters,
      walkMinutes: Math.max(1, Math.round(meters / 75)),
      instructionRu: `Направляйтесь к ${destNameRu}`,
      instructionTj: `Ба сӯи ${destNameTj} равед`,
      arrived: false,
    };
  }

  // Find nearest segment along the route polyline
  let bestSegIdx = 0;
  let bestProjX = pts[0][0];
  let bestProjZ = pts[0][1];
  let bestDistSq = Infinity;

  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[i + 1];
    const abx = bx - ax;
    const abz = bz - az;
    const lenSq = abx * abx + abz * abz;
    const t =
      lenSq > 0.0001
        ? Math.max(
            0,
            Math.min(1, ((userSx - ax) * abx + (userSz - az) * abz) / lenSq)
          )
        : 0;
    const px = ax + abx * t;
    const pz = az + abz * t;
    const dSq = (userSx - px) * (userSx - px) + (userSz - pz) * (userSz - pz);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestSegIdx = i;
      bestProjX = px;
      bestProjZ = pz;
    }
  }

  // Sum remaining polyline length from projection to destination
  let remaining = Math.hypot(
    pts[bestSegIdx + 1][0] - bestProjX,
    pts[bestSegIdx + 1][1] - bestProjZ
  );
  for (let i = bestSegIdx + 1; i < pts.length - 1; i++) {
    remaining += Math.hypot(
      pts[i + 1][0] - pts[i][0],
      pts[i + 1][1] - pts[i][1]
    );
  }
  const offRouteDist = Math.sqrt(bestDistSq);
  if (offRouteDist > 12) {
    remaining += offRouteDist;
  }

  const remainingMeters = Math.max(1, Math.round(remaining));
  const walkMinutes = Math.max(1, Math.round(remainingMeters / 75));

  // Turn hint based on next corner angle
  let instructionRu = `Прямо по маршруту к ${destNameRu}`;
  let instructionTj = `Рост бо масир ба сӯи ${destNameTj}`;

  if (offRouteDist > 18) {
    instructionRu = `Вернитесь на подсвеченную тропу к ${destNameRu}`;
    instructionTj = `Ба хатти равшан ба сӯи ${destNameTj} баргардед`;
  } else if (bestSegIdx + 2 < pts.length) {
    const p0 = pts[bestSegIdx];
    const p1 = pts[bestSegIdx + 1];
    const p2 = pts[bestSegIdx + 2];
    const distToCorner = Math.hypot(p1[0] - userSx, p1[1] - userSz);
    if (distToCorner < 16) {
      const v1x = p1[0] - p0[0];
      const v1z = p1[1] - p0[1];
      const v2x = p2[0] - p1[0];
      const v2z = p2[1] - p1[1];
      const cross = v1x * v2z - v1z * v2x;
      const dot = v1x * v2x + v1z * v2z;
      const angle = Math.atan2(cross, dot);
      if (angle > 0.45) {
        instructionRu = `Через ${Math.round(distToCorner)} м поверните направо`;
        instructionTj = `Пас аз ${Math.round(distToCorner)} м ба рост гардед`;
      } else if (angle < -0.45) {
        instructionRu = `Через ${Math.round(distToCorner)} м поверните налево`;
        instructionTj = `Пас аз ${Math.round(distToCorner)} м ба чап гардед`;
      }
    }
  } else if (remainingMeters < 22) {
    instructionRu = `Вход в ${destNameRu} впереди (${remainingMeters} м)`;
    instructionTj = `Даромадгоҳи ${destNameTj} дар пеш (${remainingMeters} м)`;
  }

  return {
    remainingMeters,
    walkMinutes,
    instructionRu,
    instructionTj,
    arrived: false,
  };
}

