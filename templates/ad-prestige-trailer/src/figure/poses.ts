// Позы персонажа из палочек. Углы в градусах от вертикали вниз, плюс значит вперёд (в сторону взгляда).
export type Pose = {
  lean: number;            // наклон корпуса вперёд
  neck: number;            // наклон головы вперёд (плюс) или назад
  hunch: number;           // 0..1, плечи к ушам (вздрагивание)
  armF: [number, number];  // ближняя рука: плечо, локоть (сгиб)
  armB: [number, number];  // дальняя рука
  legF: [number, number];  // ближняя нога: бедро, колено
  legB: [number, number];
};
export const POSES: Record<string, Pose> = {
  stand:   { lean: 0,  neck: 2,   hunch: 0,    armF: [4, 6],    armB: [-4, 8],   legF: [4, 0],   legB: [-4, 0] },
  flinch:  { lean: -3, neck: -6,  hunch: 0.55, armF: [10, 22],  armB: [2, 24],   legF: [4, 0],   legB: [-4, 0] },
  young:   { lean: -2, neck: -2,  hunch: 0,    armF: [6, 4],    armB: [-6, 6],   legF: [6, 0],   legB: [-6, 0] },
  case:    { lean: 3,  neck: 4,   hunch: 0.1,  armF: [2, 2],    armB: [-6, 10],  legF: [5, 0],   legB: [-5, 0] },
  old:     { lean: 20, neck: 16,  hunch: 0.25, armF: [34, 18],  armB: [-2, 20],  legF: [10, -14], legB: [-4, -10] },
  stare:   { lean: 4,  neck: 8,   hunch: 0.2,  armF: [9, 8],    armB: [-7, 6],   legF: [7, 0],   legB: [-6, 0] },
  lift:    { lean: 8,  neck: 12,  hunch: 0.2,  armF: [62, 70],  armB: [-2, 10],  legF: [4, 0],   legB: [-4, 0] },
  oilUp:   { lean: 6,  neck: -10, hunch: 0.2,  armF: [158, -6], armB: [-50, 12], legF: [10, -14], legB: [-4, -10] },
  oilLow:  { lean: 34, neck: 22, hunch: 0.15, armF: [42, 4],  armB: [-62, 8], legF: [14, -22], legB: [-2, -16] },
  sit:     { lean: 8,  neck: 10,  hunch: 0.35, armF: [38, 34],  armB: [30, 40],  legF: [84, -86], legB: [78, -80] },
  oldHold: { lean: 16, neck: 10,  hunch: 0.25, armF: [70, 20],  armB: [-50, 12],  legF: [10, -14], legB: [-4, -10] },
};
export const mixPose = (a: Pose, b: Pose, t: number): Pose => {
  const m = (x: number, y: number) => x + (y - x) * t;
  const m2 = (x: [number, number], y: [number, number]): [number, number] => [m(x[0], y[0]), m(x[1], y[1])];
  return { lean: m(a.lean, b.lean), neck: m(a.neck, b.neck), hunch: m(a.hunch, b.hunch),
    armF: m2(a.armF, b.armF), armB: m2(a.armB, b.armB), legF: m2(a.legF, b.legF), legB: m2(a.legB, b.legB) };
};

// Вздрагивание как добавка к любой позе: плечи к ушам, голова назад, руки подбираются. k 0..1.
export const flinch = (p: Pose, k: number): Pose => ({ ...p, lean: p.lean - 4 * k, neck: p.neck - 12 * k, hunch: Math.min(1, p.hunch + 0.55 * k),
  armF: [p.armF[0] + 6 * k, p.armF[1] + 16 * k], armB: [p.armB[0] + 4 * k, p.armB[1] + 16 * k] });
