import type { CampusLocatorItem, CampusRouteResult } from '../types/campus';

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

export const CAMPUS_LOCATOR_ITEMS: CampusLocatorItem[] = [
  {
    id: 'loc_tajik_lang',
    buildingId: 'northeast_main_hall',
    floorRu: '3-й этаж',
    floorTj: 'Ошёнаи 3-юм',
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
    room: '204',
    titleRu: 'Факультет инновационных технологий и бухгалтерии (Деканат)',
    titleTj: 'Факултети технологияҳои инноватсионӣ ва баҳисобгирӣ (Деканат)',
    personRu: 'Деканат ФТИиБ · Каб. 204',
    personTj: 'Деканати факултет · Ҳуҷраи 204',
    hoursRu: 'Пн–Сб · 08:00–17:00',
    hoursTj: 'Дш–Шб · 08:00–17:00',
    kind: 'faculty',
  },
  {
    id: 'loc_web_design',
    buildingId: 'east_rotunda_hall',
    floorRu: '1-й этаж',
    floorTj: 'Ошёнаи 1-ум',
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
    id: 'loc_rectorate',
    buildingId: 'rectorate',
    floorRu: '2-й этаж',
    floorTj: 'Ошёнаи 2-юм',
    room: '201',
    titleRu: 'Ректорат и приёмная ректора',
    titleTj: 'Раёсати донишгоҳ ва қабулгоҳи ректор',
    personRu: 'Администрация ТГУПБП (ДДҲБСТ)',
    personTj: 'Маъмурияти ДДҲБСТ',
    hoursRu: 'Пн–Пт · 08:00–17:00',
    hoursTj: 'Дш–Ҷм · 08:00–17:00',
    kind: 'admin',
  },
  {
    id: 'loc_law_faculty',
    buildingId: 'rectorate',
    floorRu: '4-й этаж',
    floorTj: 'Ошёнаи 4-ум',
    room: '405',
    titleRu: 'Юридический факультет (Деканат)',
    titleTj: 'Факултети ҳуқуқшиносӣ (Деканат)',
    personRu: 'Зал судебных заседаний и кафедры права',
    personTj: 'Толори мурофиаи судӣ ва кафедраҳои ҳуқуқ',
    hoursRu: 'Пн–Сб · 08:00–16:30',
    hoursTj: 'Дш–Шб · 08:00–16:30',
    kind: 'faculty',
  },
  {
    id: 'loc_business_faculty',
    buildingId: 'rectorate',
    floorRu: '5-й этаж',
    floorTj: 'Ошёнаи 5-ум',
    room: '508',
    titleRu: 'Факультет бизнеса и управления',
    titleTj: 'Факултети бизнес ва идоракунӣ',
    personRu: 'Деканат и кафедра менеджмента',
    personTj: 'Деканат ва кафедраи менеҷмент',
    hoursRu: 'Пн–Сб · 08:00–16:30',
    hoursTj: 'Дш–Шб · 08:00–16:30',
    kind: 'faculty',
  },
  {
    id: 'loc_finance_faculty',
    buildingId: 'northeast_main_hall',
    floorRu: '4-й этаж',
    floorTj: 'Ошёнаи 4-ум',
    room: '410',
    titleRu: 'Финансовый факультет',
    titleTj: 'Факултети молия',
    personRu: 'Деканат и кафедра финансов и кредита',
    personTj: 'Деканат ва кафедраи молия ва қарз',
    hoursRu: 'Пн–Сб · 08:00–16:30',
    hoursTj: 'Дш–Шб · 08:00–16:30',
    kind: 'faculty',
  },
  {
    id: 'loc_library_hall',
    buildingId: 'building_5_new',
    floorRu: '1–2 этажи',
    floorTj: 'Ошёнаи 1–2',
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
