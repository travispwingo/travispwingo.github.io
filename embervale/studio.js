// A small second stage for faces and for the hero in the character window. It borrows the world's sculptures,
// so a portrait always matches what the player meets outside.
import * as T from './lib/three.module.min.js';
import { person, animate, disposeModelTexture } from './models.js';
import { animal } from './creatures.js';
import { species } from './bestiary.js';
import { painting } from './gallery.js';
import { buildOf } from './builds.js';
import { bones } from './attire.js';

const FACE = 168;
export function studio() {
  let renderer;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(26, 1, 0.1, 80),
    faces = new Map(),
    queue = [];
  let busy = false,
    doll;
  const key = new T.DirectionalLight(0xffe2b0, 3.4),
    rim = new T.DirectionalLight(0x7fa8ff, 3.2);
  key.position.set(-2.4, 3.4, 4);
  rim.position.set(3.4, 2.4, -3.2);
  scene.add(new T.HemisphereLight(0xc8d4ff, 0x6a4a5a, 1.7), key, rim);
  function setStage(w, h) {
    if (!renderer) {
      renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
    }
    const size = renderer.getSize(new T.Vector2());
    if (size.x !== w || size.y !== h) renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  function frameFace(body) {
    const { rig, race, woman } = body.userData;
    if (rig) {
      // People are met eye to eye, wherever they carry their heads.
      const { crown, joints, girth } = buildOf(race, woman),
        tall = girth.head[1];
      const face = rig[bones.head].getWorldPosition(new T.Vector3());
      face.y += crown - joints.head[1] - 0.225 * tall;
      camera.position.set(0.45, 0.07, 1.3).multiplyScalar(tall).add(face);
      camera.lookAt(face);
      return;
    }
    // Creatures: come close to the head and shoulders, whatever their size. Beasts carry theirs in front.
    const box = new T.Box3().setFromObject(body),
      size = box.getSize(new T.Vector3()),
      long = size.z > size.y * 1.2;
    const aim = new T.Vector3(
      (box.min.x + box.max.x) / 2,
      box.min.y + size.y * (long ? 0.58 : 0.68),
      box.min.z + size.z * (long ? 0.8 : 0.5),
    );
    const span = Math.max(size.y * (long ? 0.42 : 0.36), Math.min(size.x, size.z) * (long ? 0.44 : 0.36));
    const far = span / Math.tan((camera.fov * Math.PI) / 360);
    camera.position.copy(aim).add(new T.Vector3(0.52, 0.16, 0.83).multiplyScalar(far + size.z * 0.18));
    camera.lookAt(aim);
  }
  function paint({ build, mood, done }) {
    setStage(FACE, FACE);
    const body = build();
    // The hero in the character window steps aside while someone else sits for a portrait.
    if (doll) doll.visible = false;
    scene.add(body);
    animate(body, 0.4, false);
    body.updateMatrixWorld(true);
    frameFace(body);
    renderer.render(scene, camera);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = FACE;
    const c = canvas.getContext('2d'),
      sky = painting(mood === 'dark' ? 'moonrise' : 'horizon');
    c.drawImage(sky, sky.naturalWidth * 0.55, sky.naturalHeight * 0.12, 420, 420, 0, 0, FACE, FACE);
    c.fillStyle = mood === 'dark' ? '#0c0826a0' : '#1a124a70';
    c.fillRect(0, 0, FACE, FACE);
    c.drawImage(renderer.domElement, 0, 0, FACE, FACE);
    body.removeFromParent();
    if (doll) doll.visible = true;
    done(canvas.toDataURL('image/webp', 0.9));
  }
  // Paint one face at a time between frames, so meeting a crowd never stalls the world.
  function work() {
    const job = queue.shift();
    busy = !!job;
    if (!job) return;
    setTimeout(() => {
      paint(job);
      work();
    }, 60);
  }
  function face(id, job) {
    if (!faces.has(id)) {
      faces.set(id, '');
      queue.push({ ...job, done: (url) => faces.set(id, url) });
      if (!busy) work();
    }
    return faces.get(id);
  }
  const creature = (key) => {
    const s = species[key];
    if (s.model === 'person')
      return face('look' + key, {
        build: () => person(s.race, s.job, [1, 1, null, null], false, s.look, s.woman),
        mood: 'dark',
      });
    return face('beast' + key, { build: () => animal(s.model, s.tint), mood: 'dark' });
  };
  return {
    creature,
    beast: (name) => face('pet' + name, { build: () => animal(name) }),
    // A picture for anyone who can be selected or spoken to. Empty until it has been painted.
    portrait(e) {
      if (e.species) return creature(e.species);
      if (e.race === undefined) return '';
      // A villager's trade is also a costume, exactly as it is outside.
      const role = e.kind === 'npc' ? e.role : '';
      return face(['folk', e.race, e.job, e.woman, role, JSON.stringify(e.worn)].join(), {
        build: () => person(e.race, e.job, e.worn, false, role, e.woman),
      });
    },
    // Fill an element with a portrait as soon as there is one.
    hang(el, get) {
      const url = get();
      if (url) el.style.backgroundImage = 'url(' + url + ')';
      else
        setTimeout(() => {
          if (el.isConnected) this.hang(el, get);
        }, 80);
    },
    // The hero on a turntable. Returns a function that ends the show.
    present(canvas, p) {
      let worn,
        frame,
        turn = 0.35,
        grip = null;
      const c = canvas.getContext('2d'),
        start = performance.now();
      canvas.onpointerdown = (e) => {
        grip = e.clientX;
        canvas.setPointerCapture(e.pointerId);
      };
      canvas.onpointermove = (e) => {
        if (grip === null) return;
        turn += (e.clientX - grip) * 0.012;
        grip = e.clientX;
      };
      canvas.onpointerup = canvas.onpointercancel = () => (grip = null);
      function draw(now) {
        frame = requestAnimationFrame(draw);
        const t = (now - start) / 1000;
        if (worn !== JSON.stringify(p.worn)) {
          worn = JSON.stringify(p.worn);
          doll?.removeFromParent();
          doll = person(p.race, p.job, p.worn, false, '', p.woman);
          scene.add(doll);
        }
        setStage(canvas.width, canvas.height);
        doll.rotation.y = turn;
        doll.position.y = 0.01 * Math.sin(t * 3);
        animate(doll, t, false);
        const tall = buildOf(p.race, doll.userData.woman).crown + 0.16;
        camera.position.set(0, tall * 0.6, 7.4);
        camera.lookAt(0, tall * 0.47, 0);
        renderer.render(scene, camera);
        c.clearRect(0, 0, canvas.width, canvas.height);
        c.drawImage(renderer.domElement, 0, 0);
      }
      frame = requestAnimationFrame(draw);
      return () => {
        cancelAnimationFrame(frame);
        doll?.removeFromParent();
        doll = null;
      };
    },
    dispose() {
      queue.length = 0;
      if (!renderer) return;
      disposeModelTexture(renderer);
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
