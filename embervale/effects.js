import * as T from './lib/three.module.min.js';
import { clamp } from './realm.js';

function rune() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 384;
  const c = canvas.getContext('2d');
  c.translate(192, 192);
  c.strokeStyle = c.fillStyle = 'white';
  c.shadowColor = '#ffffffb0';
  c.shadowBlur = 7;
  for (const [r, width] of [
    [132, 2],
    [142, 5],
    [166, 2],
  ]) {
    c.lineWidth = width;
    c.beginPath();
    c.arc(0, 0, r, 0, 2 * Math.PI);
    c.stroke();
  }
  for (let i = 0; i < 48; i++) {
    c.rotate(Math.PI / 24);
    c.beginPath();
    if (i % 6 === 0) {
      c.moveTo(0, 119);
      c.lineTo(11, 154);
      c.lineTo(0, 184);
      c.lineTo(-11, 154);
      c.closePath();
      c.fill();
    } else {
      c.moveTo(-4, 152);
      c.lineTo(0, 159);
      c.lineTo(4, 148);
      c.stroke();
    }
  }
  return new T.CanvasTexture(canvas);
}
function targeting(scene, g) {
  const geo = new T.PlaneGeometry(2.64, 2.64, 12, 12);
  geo.rotateX(-Math.PI / 2);
  const mesh = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      map: rune(),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  scene.add(mesh);
  mesh.renderOrder = 2;
  const p = geo.attributes.position;
  let x, z;
  return (t) => {
    const target = g.routeTarget || g.focus;
    mesh.visible = !!target;
    if (!target) return;
    if (x !== target.x || z !== target.z) {
      x = target.x;
      z = target.z;
      mesh.position.set(x, g.height(x, z) + 0.071, z);
      for (let i = 0; i < p.count; i++)
        p.setY(i, g.height(x + p.getX(i), z + p.getZ(i)) - mesh.position.y + 0.071);
      p.needsUpdate = true;
    }
    const tint = target.kind === 'enemy' ? 0xff4626 : target.kind === 'npc' ? 0x97ff83 : 0xffcd40;
    mesh.material.color.setHex(tint).multiplyScalar(1.5);
    mesh.material.opacity = 0.83 + 0.14 * Math.sin(t * 4);
  };
}

// Each stroke is two edges of a swept ribbon. Reuse a single dynamic draw
// for the swing, the helix around a bolt and the smaller afterimages.
function ribbons(scene) {
  const segments = 24,
    count = 24;
  const buffer = new T.BufferGeometry();
  const points = new T.BufferAttribute(new Float32Array(6 * (segments + 1) * count), 3);
  const colors = new T.BufferAttribute(new Float32Array(points.array.length), 3);
  const index = [];
  for (let j = 0; j < count; j++)
    for (let i = 0; i < segments; i++) {
      const k = (j * (segments + 1) + i) * 2;
      index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
  buffer.setAttribute('position', points.setUsage(T.DynamicDrawUsage));
  buffer.setAttribute('color', colors.setUsage(T.DynamicDrawUsage));
  buffer.setIndex(index);
  const material = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    forceSinglePass: true,
  });
  const mesh = new T.Mesh(buffer, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  scene.add(mesh);
  let stroke = 0;
  const color = new T.Color();
  return {
    draw(tint, energy, point) {
      if (stroke >= count) return;
      let k = stroke++ * (segments + 1) * 2;
      color.setHex(tint).multiplyScalar(energy);
      for (let i = 0; i <= segments; i++) {
        const u = i / segments;
        const opacity = Math.sin(u * Math.PI) ** 0.47;
        for (let edge = 0; edge < 2; edge++) {
          point(points, k, u, edge - 0.5, opacity);
          const value = opacity * (edge ? 1 : 0.21);
          colors.setXYZ(k++, color.r * value, color.g * value, color.b * value);
        }
      }
    },
    finish() {
      mesh.visible = stroke > 0;
      if (stroke) {
        buffer.setDrawRange(0, stroke * segments * 6);
        points.needsUpdate = colors.needsUpdate = true;
      }
      stroke = 0;
    },
  };
}

// The simulation resolves immediately. Synchronize the visible strike, damage
// number and particles to contact without delaying any gameplay or sound.
function contactDelay(f, job) {
  return f.from && !f.text.startsWith('✦') ? (job === 0 ? 0.084 : 0.205) : 0;
}
export function impactProgress(f, t, job) {
  const delay = contactDelay(f, job);
  return (t - f.at - delay) / (0.78 - delay);
}

export function combat(scene, g, emit) {
  const target = targeting(scene, g),
    trails = ribbons(scene);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const flash = new T.PointLight(0xffbd67, 0, 5, 1.8);
  scene.add(flash);
  let impulse = 0,
    impact = -1;
  function stroke(f, t) {
    const dx = f.x - f.from.x,
      dz = f.z - f.from.z;
    const length = Math.max(0.01, Math.hypot(dx, dz)),
      fx = dx / length,
      fz = dz / length;
    const x = f.from.x,
      z = f.from.z,
      y = g.height(x, z);
    const end = g.height(f.x, f.z) + 1.02;
    const elapsed = t - f.at;
    const pet = f.text.startsWith('✦');
    const melee = pet || g.p.job === 0;
    const tint = f.color;
    if (melee) {
      const extent = Math.min(2.54, length + 0.42);
      const speed = clamp(elapsed / 0.29, 0, 1);
      for (let j = 0; j < 2; j++)
        trails.draw(j ? tint : 0xfff4c7, (1 - speed) * (j ? 1.47 : 3.1), (v, k, u, edge, fade) => {
          const a = -1.6 + speed * 1.39 + u * 1.81 - 0.17 * j;
          const radius = extent + fade * edge * (j ? 0.301 : 0.062) - j * 0.134;
          const along = radius * Math.cos(a),
            across = radius * Math.sin(a);
          v.setXYZ(
            k,
            x + fx * along + fz * across,
            y + (pet ? 0.84 : 1.25) - 0.33 * across + 0.16 * j,
            z + fz * along - fx * across,
          );
        });
    } else {
      const head = Math.min(1, elapsed / 0.205);
      const tail = Math.max(0, Math.min(1, elapsed / 0.235 - 0.32));
      const sy = y + 1.48;
      const arc = g.p.job === 1 ? 0.59 : 1.23;
      for (let j = 0; j < 3; j++)
        trails.draw(tint, (1 - tail) * (j ? 2.2 : 4.8), (v, k, u, edge, fade) => {
          const a = tail + (head - tail) * u,
            angle = 15 * a - 19 * elapsed + Math.PI * j;
          const wobble = j ? Math.sin(a * Math.PI) * 0.164 : 0;
          const across = Math.cos(angle) * wobble;
          v.setXYZ(
            k,
            x + a * dx + fz * across,
            sy +
              (end - sy) * a +
              arc * Math.sin(Math.PI * a) +
              Math.sin(angle) * wobble +
              edge * fade * (j ? 0.051 : 0.186),
            z + a * dz - fx * across,
          );
        });
      if (g.p.job >= 2)
        emit(
          x + head * dx,
          sy + (end - sy) * head + arc * Math.sin(Math.PI * head),
          z + head * dz,
          1.41,
          tint,
          1.45 * (1 - tail),
        );
    }
  }
  return {
    update(t) {
      target(t);
      flash.intensity = 0;
      for (const f of g.effects) {
        const elapsed = t - f.at;
        const hit = f.text.includes('−');
        const pet = f.text.startsWith('✦');
        const at = f.at + contactDelay(f, g.p.job);
        if (f.from && elapsed < 0.315) stroke(f, t);
        if (at > t) continue;
        if (!pet && hit && at > impact) {
          impact = at;
          impulse = f.from ? (g.p.job === 0 ? 0.051 : 0.023) : 0.043;
        }
        const energy = 1 - (t - at) / 0.32;
        const magic = f.from ? (pet ? g.p.pet >= 2 : g.p.job >= 2) : !hit && !pet;
        if (energy <= 0 || !magic) continue;
        const y = g.height(f.x, f.z) + 1.17;
        emit(f.x, y, f.z, 1.69, f.color, energy * 0.98);
        if (energy * 9 > flash.intensity) {
          flash.position.set(f.x, y, f.z);
          flash.color.setHex(f.color);
          flash.intensity = energy * 9;
        }
      }
      trails.finish();
      // Hold only poses, not simulation time, input, cooldowns or quest state.
      return reduced.matches ? t : t - Math.max(0, Math.min(t - impact, 0.046, 0.19 - (t - impact)));
    },
    shake(camera, t) {
      if (reduced.matches) return;
      const age = t - impact;
      const fade = Math.max(0, 1 - age / 0.164) ** 2 * impulse;
      camera.translateX(fade * Math.sin(age * 149));
      camera.translateY(fade * Math.cos(age * 103));
    },
  };
}
