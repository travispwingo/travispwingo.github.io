// The floors of the towns. The old dais lies at the heart of Bellwick and before every dungeon: dark
// flagstones, mossy joints and a worn ring of gold runes that still holds some light. pavements.js paints the
// others.
import * as T from './lib/three.module.min.js';
import { zones, sites, levels } from './realm.js';
import { size, right, mason, flags, courses } from './mason.js';
import { star, court, yard, starReach, courtReach, yardReach } from './pavements.js';
import { dais as stage, paving } from './layout.js';
import { towns } from './plots.js';
import { snowGLSL } from './paint.js';

const radius = 9.4;

function dais() {
  const { rand, m, spot, c, relief, bed, lay, gold, metal, line, inlay, moss } = mason(4471, radius);
  bed((sheet) => sheet.rect(0, 0, size, size));
  flags(rand, 0, 4.72, 0.72).forEach((cell) => lay(cell));
  courses(rand, [6.2, 6.92, 7.55, 8.3, 8.92, 9.7], 0.86).forEach((cell) => lay(cell));
  // Everything beyond the inner floor is covered by dressed kerbs, which carry the gold.
  bed((sheet) => {
    sheet.arc(0, 0, 6.2 * m, 0, 7);
    sheet.arc(0, 0, 4.7 * m, 7, 0, true);
  });
  courses(rand, [4.72, 6.19], 1.3).forEach((cell) => lay(cell, 14));

  metal(['#a8742a', '#e2ae52', '#c08a38']);
  for (const [r, w] of [
    [2.3, 3],
    [2.42, 1.6],
    [4.86, 7],
    [5.01, 2.4],
    [5.9, 2.4],
    [6.05, 7],
  ])
    line(w, () => gold.arc(0, 0, r * m, 0, right));
  // Vine scrolls run between the rings. Each wave ends in a curl with a pair of leaves.
  const waves = 5;
  for (let k = 0; k < waves; k++) {
    const mid = ((k + 0.5) / waves) * right,
      half = right / waves / 2,
      s = k % 2 ? 1 : -1;
    line(4.5, () => {
      gold.moveTo(...spot(5.455 - s * 0.27, mid - half));
      gold.bezierCurveTo(
        ...spot(5.455 - s * 0.2, mid - half * 0.45),
        ...spot(5.455 + s * 0.36, mid - half * 0.7),
        ...spot(5.455 + s * 0.3, mid),
      );
      gold.bezierCurveTo(
        ...spot(5.455 + s * 0.24, mid + half * 0.6),
        ...spot(5.455 - s * 0.24, mid + half * 0.55),
        ...spot(5.455 - s * 0.2, mid + half * 0.08),
      );
      gold.bezierCurveTo(
        ...spot(5.455 - s * 0.17, mid - half * 0.22),
        ...spot(5.455 + s * 0.13, mid - half * 0.2),
        ...spot(5.455 + s * 0.08, mid + half * 0.12),
      );
    });
    line(3.4, () => {
      gold.moveTo(...spot(5.455 + s * 0.3, mid));
      gold.quadraticCurveTo(
        ...spot(5.455 + s * 0.32, mid + half * 0.75),
        ...spot(5.455 + s * 0.27, mid + half),
      );
    });
    for (const [at, r, turn] of [
      [mid - half * 0.62, 5.455 + s * 0.12, 0.7],
      [mid + half * 0.72, 5.455 + s * 0.02, -0.6],
      [mid + half * 0.4, 5.455 + s * 0.27, 0.3],
    ]) {
      gold.save();
      gold.translate(...spot(r, at));
      gold.rotate(at + right + s * turn);
      gold.beginPath();
      gold.moveTo(-0.15 * m, 0);
      gold.quadraticCurveTo(0, -0.085 * m, 0.16 * m, 0);
      gold.quadraticCurveTo(0, 0.085 * m, -0.15 * m, 0);
      gold.fill();
      gold.restore();
    }
  }
  // Slender star points at the compass. The mirror completes whatever lies on an axis.
  const star = (r0, r1, a, width, at = 0.4) => {
    const mid = r0 + (r1 - r0) * at;
    for (const [side, alpha] of [
      [1, 1],
      [-1, 0.55],
    ]) {
      gold.globalAlpha = alpha;
      gold.beginPath();
      gold.moveTo(...spot(r1, a));
      gold.lineTo(...spot(mid, a + (side * width) / mid));
      gold.lineTo(...spot(r0, a));
      gold.closePath();
      gold.fill();
    }
    gold.globalAlpha = 1;
  };
  star(4.45, 6.75, 0, 0.17, 0.44);
  star(4.45, 6.75, right, 0.17, 0.44);
  star(0.12, 2.24, 0, 0.17, 0.2);
  star(0.12, 2.24, right, 0.17, 0.2);
  star(0.3, 1.5, right / 2, 0.12, 0.25);
  // Small runes stand around the inner ring.
  const runes = [
    'M-6 10V-10L6 -3L-6 3',
    'M-6 -10L6 10M6 -10L-6 10M0 -12V12',
    'M0 12V-10M-8 -2L0 -11L8 -2',
    'M-5 -11V11M-5 -1L7 -10M-5 -1L7 10',
    'M-7 -9L0 0L7 -9M0 0V12',
  ];
  gold.lineWidth = 2.6;
  for (let k = 0; k < 9; k++) {
    gold.save();
    const a = ((k + 0.5) / 9) * right;
    gold.translate(...spot(2.72, a));
    gold.rotate(a + right);
    gold.stroke(new Path2D(runes[(k * 3) % 5]));
    gold.restore();
  }
  inlay();
  moss();

  // The rim breaks up into the surrounding earth, stone by stone.
  c.globalCompositeOperation = 'destination-out';
  for (let k = 0; k < 130; k++) {
    const [x, y] = spot(9.42 - rand() * rand() * 0.75, rand() * right);
    const s = 7 + rand() * 24;
    c.globalAlpha = 0.3 + 0.6 * rand();
    c.beginPath();
    c.ellipse(x, y, s * 1.4, s, rand() * 3, 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
  const fade = c.createRadialGradient(0, 0, 8.7 * m, 0, 0, 9.38 * m);
  fade.addColorStop(0, '#0000');
  fade.addColorStop(1, '#000');
  c.fillStyle = fade;
  c.fillRect(0, 0, size, size);
  return [c.canvas, relief.canvas];
}

// What settles in the joints, the light left in the gold, and a wash over the stone, zone by zone.
const moods = [
  { growth: 0x47661f, light: 0xffa63a, stone: 0xfff4e2 },
  { growth: 0x7d6a22, light: 0xff8f2e, stone: 0xffe6c8 },
  { growth: 0x3a6238, light: 0xc6e86a, stone: 0xd0ded2 },
  { growth: 0x2c1f22, light: 0xff5a18, stone: 0xcdb0aa },
  { growth: 0x55486f, light: 0xe79bff, stone: 0xded2f2 },
  { growth: 0xb9c9dd, light: 0x8fd4ff, stone: 0xdce6f4, winter: 1 },
];
const painters = { dais, star, court, yard };
export function plaza(scene, height) {
  const sheets = Object.fromEntries(
    Object.entries(painters).map(([kind, paint]) => [
      kind,
      paint().map((canvas, i) => {
        const t = new T.CanvasTexture(canvas);
        if (!i) t.colorSpace = T.SRGBColorSpace;
        t.anisotropy = 8;
        t.wrapS = t.wrapT = T.MirroredRepeatWrapping;
        t.flipY = false;
        return t;
      }),
    ]),
  );
  const materials = new Map();
  function materialFor(id, kind) {
    const key = kind + id;
    if (materials.has(key)) return materials.get(key);
    const { growth, light, stone, winter = 0 } = moods[id],
      [map, bumpMap] = sheets[kind];
    const material = new T.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 5,
      color: kind === 'dais' ? stone : 0xffffff,
      transparent: true,
      depthWrite: false,
      roughness: 0.8,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    material.customProgramCacheKey = () => 'floor' + (kind === 'dais');
    material.onBeforeCompile = (shader) => {
      shader.uniforms.growth = { value: new T.Color(growth) };
      shader.uniforms.light = { value: new T.Color(light) };
      shader.uniforms.winter = { value: winter };
      shader.vertexShader =
        'varying vec2 floorAt;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nfloorAt=(modelMatrix*vec4(position,1.)).xz;',
        );
      shader.fragmentShader =
        'varying vec2 floorAt; uniform vec3 growth,light; uniform float winter;\n' +
        snowGLSL +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `
        #include <color_fragment>
        vec3 relief=texture2D(bumpMap,vBumpMapUv).rgb;
        // Moss ignores the mirror, so no two quarters of the ring match.
        float drift=.5+.3*sin(floorAt.x*.83+1.9*sin(floorAt.y*.51))+.2*sin(floorAt.y*1.27-floorAt.x*.6);
        drift*=.72+.42*sin(floorAt.x*4.3+2.*sin(floorAt.y*3.1))*sin(floorAt.y*3.7+floorAt.x);
        float tufts=relief.g*3.4*smoothstep(.08,.8,drift);
        float cover=smoothstep(.13,.34,tufts)*(1.-.75*relief.b);
        // Moss is dark at its foot and catches the light on its crown.
        float nap=.5+.5*sin(floorAt.x*61.+4.*sin(floorAt.y*37.))*sin(floorAt.y*67.+3.*sin(floorAt.x*41.));
        diffuseColor.rgb=mix(diffuseColor.rgb,growth*(.1+4.6*relief.g)*(.62+.6*nap),cover*.94);
        ${kind === 'dais' ? `
        // Outwards the stones sink into the earth one by one, and in the high country under blown snow.
        float reach=length(vMapUv);
        float gust=.5+.27*sin(floorAt.x*1.9+1.6*sin(floorAt.y*1.3))+.23*sin(floorAt.y*3.1-floorAt.x*2.3);
        float bank=winter*smoothstep(.5,.66,reach*.62+gust*.38+(.42-relief.r)*.5);
        // Frost has bleached what still shows.
        diffuseColor.rgb=mix(
          diffuseColor.rgb, (.1+1.5*dot(diffuseColor.rgb,vec3(.4,.5,.1)))*vec3(.72,.86,1.1), winter*.85
        );
        diffuseColor.rgb=mix(diffuseColor.rgb,snowfall(relief.r*.35,gust),max(bank,winter*cover));
        cover=max(cover,bank);
        diffuseColor.a*=1.-smoothstep(.0,.22,reach-.8+.16*winter+(gust-.5)*.3+(.45-relief.r)*.3);` : ''}
      `,
          )
          .replace(
            '#include <emissivemap_fragment>',
            `
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=light*relief.b*(1.-cover)*.42;
      `,
          );
    };
    material.addEventListener('dispose', () => bumpMap.dispose());
    materials.set(key, material);
    return material;
  }
  // Lay a painted sheet over a shape that lies flat around (x, z). `reach` is what one quarter covers.
  const spread = (id, kind, g, x, z, reach, level) => {
    g.rotateX(-Math.PI / 2);
    const { position: p, uv } = g.attributes;
    for (let i = 0; i < p.count; i++) {
      uv.setXY(i, p.getX(i) / reach, p.getZ(i) / reach);
      p.setY(i, level ?? height(x + p.getX(i), z + p.getZ(i)));
    }
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, materialFor(id, kind));
    mesh.position.set(x, 0.02, z);
    mesh.receiveShadow = true;
    mesh.renderOrder = -1;
    scene.add(mesh);
    return mesh;
  };
  const disc = (r) => new T.RingGeometry(0, r, 48, 8);
  const floors = sites.filter((s) => s.kind === 'portal').map(
    (s) => spread(s.zone, 'dais', disc(5), s.x, s.z + 5.4, 5)
  );
  for (const { id, x, z } of zones) {
    const { floor } = towns[id];
    if (floor.kind === 'dais') floors.push(
      spread(id, 'dais', disc(radius), x + floor.x, z + floor.z, radius)
    );
    if (floor.kind === 'yard') floors.push(
      spread(id, 'yard', disc(yardReach), x + floor.x, z + floor.z, yardReach)
    );
    if (floor.kind === 'court') floors.push(
      spread(id, 'court', new T.PlaneGeometry(floor.w, floor.d, 20, 16), x + floor.x, z + floor.z, courtReach)
    );
    if (floor.kind === 'star') {
      const top = levels[id] + paving + stage.rings.length * stage.rise;
      floors.push(
        spread(id, 'star', disc(stage.rings.at(-1) - 0.06), x + floor.x, z + floor.z, starReach, top)
      );
    }
  }
  return floors;
}
