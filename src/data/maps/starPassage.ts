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
    [10, 80],
    [4, 89],
    [9, 96],
    [10, 108],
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

function pins(y: number) {
  for (let row = 0; row < 3; row++) {
    for (let x = row === 1 ? 5 : 7; x <= 21; x += 4) {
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
slide(41, 1);
slide(50, -1);
wheel(13, 60, 6.2, 1.14);
wheel(8, 76, 3.8, -1.6);
wheel(18, 76, 3.8, 1.8);
wheel(13, 105, 5.4, -1.45, 3);
slide(117, -1);
slide(126, 1);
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
    entry: { x: 11.5, y: 89.5, radius: 2.1 },
    exits: [
      { x: 13, y: 134, color: cyan },
      { x: 19, y: 95, color: '#bc94ff' },
      { x: 13, y: 69, color: pink },
    ],
  },
  entities,
};
