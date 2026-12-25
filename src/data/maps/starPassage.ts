import type { MapEntity } from '../../types/MapEntity.type';
import type { StageDef } from '../maps';

const entities: MapEntity[] = [];
const cyan = '#54dcff';
const gold = '#ffc868';
const pink = '#ff78ae';

// Mirrored rails keep the entry and the two bypass lanes open.
for (const side of [-1, 1]) {
  const points: [number, number][] = [
    [11, -300],
    [11, 6],
    [8, 14],
    [10, 21],
    [10, 76],
    [5.2, 81],
    [6.5, 87],
    [6.5, 91],
    [10, 99],
    [10, 181],
    [5, 188],
    [0.7, 196],
    [0.7, 200],
  ];
  entities.push({
    type: 'static',
    position: { x: 0, y: 0 },
    shape: { type: 'polyline', points: points.map(([dx, y]) => [13 + side * dx, y]), rotation: 0, color: cyan },
    props: { density: 1, restitution: 0, angularVelocity: 0 },
  });
}

function wheel(x: number, y: number, width: number, angularVelocity: number, pairs = 2) {
  for (let i = 0; i < pairs; i++) {
    entities.push({
      type: 'kinematic',
      position: { x, y },
      shape: { type: 'box', width, height: 0.15, rotation: (i * Math.PI) / pairs, color: gold },
      props: { density: 1, restitution: 0.24, angularVelocity },
    });
  }
}

function slide(y: number, side: number) {
  entities.push({
    type: 'kinematic',
    position: { x: 13 - side * 4, y },
    shape: { type: 'box', width: 7.5, height: 0.16, rotation: side * 0.085, color: pink },
    linearMotion: { axis: 'x', distance: 1.35, speed: 1.65, phase: side > 0 ? 0 : 0.5 },
    props: { density: 1, restitution: 0.14, angularVelocity: 0 },
  });
}

function pins(y: number, rows = 3, inset = 0) {
  for (let row = 0; row < rows; row++) {
    for (let x = (row === 1 ? 5 : 7) + inset; x <= 21 - inset; x += 4) {
      entities.push({
        type: 'static',
        position: { x, y: y + row * 3 },
        shape: { type: 'circle', radius: 0.49, color: cyan },
        props: { density: 1, restitution: 0.68, angularVelocity: 0 },
      });
    }
  }
}

wheel(8, 20, 3.7, 1.45, 3);
wheel(18, 20, 3.7, -1.28, 3);
pins(28);
for (const side of [1, -1]) {
  entities.push({
    type: 'static',
    position: { x: 13 - side * 5, y: side === 1 ? 40 : 48 },
    shape: { type: 'box', width: 6, height: 0.18, rotation: side * 0.32, color: cyan },
    props: { density: 1, restitution: 0.18, angularVelocity: 0 },
  });
}
wheel(19, 40, 2.7, -1.7);
wheel(7, 48, 2.7, 1.7);
wheel(13, 60, 6.2, 1.14);
pins(71, 1);
wheel(13, 80, 3.4, 1.55);
pins(85, 1, 4);
wheel(13, 105, 5.4, -1.45, 3);
wheel(9, 116, 4.7, 1.25);
wheel(19, 118, 2.8, -1.9, 3);
pins(125, 2);
wheel(15, 135, 4.1, -1.6);
pins(142);
wheel(8, 156, 3.9, 1.57);
wheel(18, 156, 3.9, -1.33);
slide(165, 1);
slide(174, -1);
wheel(13, 183, 4.5, 1.2);

export const starPassage: StageDef = {
  title: 'Interstellar Adventure',
  goalY: 198,
  zoomY: 194,
  spawnJitterX: 0.05,
  antiStuck: { delayMs: 2800, horizontalImpulse: 0.2, downwardImpulse: 0.28 },
  portal: {
    entry: { x: 13, y: 90, radius: 2.65 },
    exits: [
      { x: 7, y: 75, color: cyan },
      { x: 19, y: 75, color: pink },
    ],
  },
  entities,
};
