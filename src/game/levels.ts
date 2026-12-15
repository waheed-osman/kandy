import { CandyColor, LevelConfig } from './types';

export const ALL_CANDY_COLORS: CandyColor[] = [
  'ruby',
  'lemon',
  'emerald',
  'sapphire',
  'tangerine',
  'amethyst',
];

export const CANDY_LABELS_AR: Record<CandyColor, string> = {
  ruby: 'الفراولة',
  lemon: 'الليمون',
  emerald: 'التفاح',
  sapphire: 'التوت',
  tangerine: 'البرتقال',
  amethyst: 'العنب',
};

const rectJelly = (
  r1: number,
  c1: number,
  r2: number,
  c2: number,
  level: 1 | 2 = 1
): Array<[number, number, 1 | 2]> => {
  const result: Array<[number, number, 1 | 2]> = [];
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) {
      result.push([r, c, level]);
    }
  }
  return result;
};

export const LEVELS: LevelConfig[] = [
  {
    id: 1,
    name: 'بداية السكر',
    subtitle: 'اجمع النقاط المطلوبة بتطابق ٣ قطع أو أكثر',
    moves: 18,
    colorsCount: 5,
    targetScore: 1800,
    starScores: [1800, 3200, 4800],
  },
  {
    id: 2,
    name: 'طبقة الكريمة',
    subtitle: 'أزل كل مربعات الجيلي المثلجة',
    moves: 20,
    colorsCount: 5,
    targetScore: 2200,
    starScores: [2200, 3800, 5600],
    requireClearAllJelly: true,
    jellyLayout: rectJelly(2, 2, 5, 5, 1),
  },
  {
    id: 3,
    name: 'حصاد التوت',
    subtitle: 'اجمع حلوى الفراولة والتوت الأزرق',
    moves: 22,
    colorsCount: 5,
    targetScore: 2600,
    starScores: [2600, 4200, 6200],
    colorGoals: [
      { color: 'ruby', target: 18 },
      { color: 'sapphire', target: 18 },
    ],
  },
  {
    id: 4,
    name: 'أقفاص الكراميل',
    subtitle: 'اكسر الأقفاص وحرّر الجيلي الكامل',
    moves: 24,
    colorsCount: 5,
    targetScore: 3200,
    starScores: [3200, 5000, 7200],
    requireClearAllJelly: true,
    jellyLayout: [
      ...rectJelly(1, 1, 2, 6, 1),
      ...rectJelly(5, 1, 6, 6, 1),
    ],
    lockedCells: [
      [2, 2],
      [2, 5],
      [5, 2],
      [5, 5],
    ],
  },
  {
    id: 5,
    name: 'ساحة الألماس',
    subtitle: 'ميدان مقطوع الزوايا بـ ٦ ألوان كاملة',
    moves: 22,
    colorsCount: 6,
    targetScore: 4500,
    starScores: [4500, 6800, 9200],
    blockedCells: [
      [0, 0],
      [0, 7],
      [7, 0],
      [7, 7],
    ],
  },
  {
    id: 6,
    name: 'جليد مضاعف',
    subtitle: 'طابق مرتين فوق الجيلي المزدوج لإزالته',
    moves: 26,
    colorsCount: 6,
    targetScore: 4200,
    starScores: [4200, 6400, 8800],
    requireClearAllJelly: true,
    jellyLayout: [
      ...rectJelly(2, 1, 5, 2, 2),
      ...rectJelly(2, 5, 5, 6, 2),
      ...rectJelly(3, 3, 4, 4, 1),
    ],
  },
  {
    id: 7,
    name: 'انتعاش الحمضيات',
    subtitle: 'اجمع الليمون والتفاح الأخضر والبرتقال',
    moves: 24,
    colorsCount: 6,
    targetScore: 4800,
    starScores: [4800, 7200, 9800],
    colorGoals: [
      { color: 'lemon', target: 22 },
      { color: 'emerald', target: 22 },
      { color: 'tangerine', target: 18 },
    ],
  },
  {
    id: 8,
    name: 'قصر الشوكولاتة',
    subtitle: 'أزل كل الجيلي مع كسر الأقفاص المحيطة',
    moves: 26,
    colorsCount: 6,
    targetScore: 5500,
    starScores: [5500, 8000, 11000],
    requireClearAllJelly: true,
    blockedCells: [
      [3, 3],
      [3, 4],
      [4, 3],
      [4, 4],
    ],
    jellyLayout: [
      ...rectJelly(1, 1, 1, 6, 2),
      ...rectJelly(6, 1, 6, 6, 2),
      ...rectJelly(2, 1, 5, 1, 1),
      ...rectJelly(2, 6, 5, 6, 1),
    ],
    lockedCells: [
      [1, 3],
      [1, 4],
      [6, 3],
      [6, 4],
      [3, 1],
      [4, 6],
    ],
  },
  {
    id: 9,
    name: 'حصن الكراميل',
    subtitle: 'تحدي المربعات المحمية والنقاط العالية',
    moves: 28,
    colorsCount: 6,
    targetScore: 7200,
    starScores: [7200, 10200, 13800],
    requireClearAllJelly: true,
    blockedCells: [
      [0, 0],
      [0, 1],
      [1, 0],
      [0, 6],
      [0, 7],
      [1, 7],
      [6, 0],
      [7, 0],
      [7, 1],
      [6, 7],
      [7, 6],
      [7, 7],
    ],
    jellyLayout: rectJelly(2, 2, 5, 5, 2),
    lockedCells: [
      [2, 2],
      [2, 5],
      [5, 2],
      [5, 5],
    ],
  },
  {
    id: 10,
    name: 'المهرجان الملكي',
    subtitle: 'المرحلة الختامية — أتقن القنابل اللونية!',
    moves: 30,
    colorsCount: 6,
    targetScore: 9500,
    starScores: [9500, 13500, 18000],
    requireClearAllJelly: true,
    jellyLayout: [
      ...rectJelly(1, 1, 6, 6, 2),
    ],
    lockedCells: [
      [2, 3],
      [2, 4],
      [5, 3],
      [5, 4],
      [3, 2],
      [4, 5],
    ],
  },
];
