import * as T from './lib/three.module.min.js';
import { makeSky } from './sky.js';
import { makeField } from './field.js';
import { buildShip } from './ship.js';
import { buildGate } from './gate.js';
import { soundscape } from './sound.js';

const sectors = [
  [
    'Acheron',
    'Supermassive black hole',
    0.161,
    'The clock',
    'A distress call circles the event horizon every 11 seconds. It carries the call sign of the survey ship Orpheus, missing for 36 years. Its onboard clock is still ticking.',
  ],
  [
    'Nereid',
    'Ringed ice giant',
    0.272,
    'The wake',
    'A narrow gap runs across the rings. The ice is still spinning in the wake of the Orpheus. Whatever passed through here did so less than a minute ago.',
  ],
  [
    'Vesper',
    'Millisecond pulsar',
    0.261,
    'The echo',
    'Every thousandth pulse carries a second voice beneath the first. The two signals are identical, except one arrives 36 years before it was sent.',
  ],
  [
    'Pyra',
    'Volcanic planet',
    0.303,
    'The reply',
    'A recorder on the nightside is broadcasting the last words of the Orpheus crew. “We can see your engine lights. Please keep them on.”',
  ],
];
const $ = (selector) => document.querySelector(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = $('#space');
const controls = $('#controls'),
  map = $('#map'),
  log = $('#log');
const throttle = $('#throttle'),
  hud = $('#hud');
const keys = new Set(),
  scanned = new Set();
const audio = soundscape();
const number = (n) => String(n + 1).padStart(2, '0');
const clamp = T.MathUtils.clamp,
  damp = T.MathUtils.damp;
const target = new T.Vector3(),
  forward = new T.Vector3();
let system = 0,
  travel = null,
  scan = 0,
  cockpit = false;
let yaw = 0,
  pitch = 0,
  roll = 0,
  turn = 0,
  lift = 0;
let speed = reduced ? 0 : 240,
  setting = speed,
  boost = false;
let drag, noteTimer, scene, camera, renderer, sky, field, ship;
let gate,
  escort,
  rescued = false,
  piloting = false;
const bearing = new T.Vector3();
let framing = 1;

function announce(message, duration = 2400) {
  clearTimeout(noteTimer);
  $('#note').textContent = message;
  noteTimer = setTimeout(() => ($('#note').textContent = ''), duration);
}
function clearKeys() {
  keys.clear();
  drag = null;
  boost = false;
}
function arrive(index, rescue = false) {
  system = index;
  yaw = pitch = roll = turn = lift = 0;
  camera.position.set(0, 0, 0);
  gate.visible = rescue;
  $('#mission').hidden = !rescue;
  if (rescue) {
    gate.position.set(12, 5, -74);
    piloting = true;
    setting = 960;
    $('#hint').hidden = true;
  }
  target.set(0, 0.122, -1).multiplyScalar(840);
  field.reset(index);
  sky.material.uniforms.system.value = index;
  $('#sector').textContent = number(index);
  $('h1').textContent = sectors[index][0];
  $('#type').textContent = sectors[index][1];
  $('#survey').innerHTML =
    '<svg><use href="#scan"/></svg>' + (scanned.has(index) ? 'Log' : 'Scan') + ' <kbd>F</kbd>';
}
function jump(index, rescue = false) {
  if (travel) return;
  if (map.open) map.close();
  clearKeys();
  log.hidden = true;
  scan = 0;
  $('#pulse').classList.remove('on');
  travel = { time: 0, index, rescue, arrived: false };
  audio.jump();
  announce(rescue ? 'Opening rescue gate' : 'Jumping to ' + sectors[index][0], reduced ? 450 : 2350);
}
function showMap() {
  if (map.open) return map.close();
  clearKeys();
  log.hidden = true;
  $('#destinations').replaceChildren(
    ...sectors.map(([name, type], i) => {
      const button = document.createElement('button');
      button.disabled = i === system;
      button.innerHTML =
        '<i class="s' +
        i +
        '"></i><span><b>' +
        name +
        '</b><em>' +
        type +
        '</em></span><small>' +
        (i === system ? 'Here' : scanned.has(i) ? 'Scanned' : 'Jump →') +
        '</small>';
      button.onclick = () => jump(i);
      return button;
    }),
  );
  $('#map .rescue').hidden = scanned.size !== 4 || rescued || gate.visible;
  $('#progress').textContent = rescued
    ? 'Orpheus recovered · 4 / 4 sectors scanned'
    : scanned.size + ' / 4 sectors scanned';
  map.showModal();
}
function scanSector() {
  if (scan) return;
  if (!log.hidden) {
    log.hidden = true;
    return;
  }
  if (scanned.has(system)) return readLog();
  scan = 1.45;
  audio.scan();
  announce('Scanning sector…', 1400);
  if (!reduced) $('#pulse').classList.add('on');
}
function readLog() {
  scanned.add(system);
  $('#pulse').classList.remove('on');
  $('#survey').innerHTML = '<svg><use href="#scan"/></svg>Log <kbd>F</kbd>';
  $('#log small').textContent = 'Signal ' + number(system) + ' / 04';
  $('#log h2').textContent = sectors[system][3];
  const ready = scanned.size === 4 && !rescued && !gate.visible;
  $('#log .rescue').hidden = !ready;
  $('#log p').textContent =
    sectors[system][4] +
    (ready
      ? '  [Link restored] The crew has a fix on your signal. Fly through the gate to lead them home.'
      : '');
  log.hidden = false;
}
function recenter() {
  const v = (gate.visible ? gate.position : target).clone().sub(camera.position).normalize();
  yaw = Math.atan2(v.x, -v.z);
  pitch = Math.asin(v.y) - (gate.visible ? 0 : 0.121);
  roll = turn = lift = 0;
}
function toggleView() {
  cockpit = !cockpit;
  $('#camera').textContent = cockpit ? 'V · Pilot' : 'V · Chase';
}
function toggleHud() {
  hud.hidden = !hud.hidden;
  $('#restore').hidden = !hud.hidden || !matchMedia('(pointer: coarse)').matches;
  if (controls.open) controls.close();
}
function help() {
  if (controls.open) return controls.close();
  clearKeys();
  log.hidden = true;
  controls.showModal();
}
function input() {
  const startFlight = () => {
    piloting = true;
    $('#hint').hidden = true;
  };
  // Pointer actions should leave Space available for the flight brake.
  hud.addEventListener('click', (e) => {
    if (e.detail > 0) e.target.closest('button')?.blur();
  });
  $('#help').onclick = help;
  $('#camera').onclick = toggleView;
  $('#hide').onclick = $('#restore').onclick = toggleHud;
  $('#home').onclick = recenter;
  $('#sound').onclick = () => {
    const active = audio.toggle();
    const label = active ? 'Mute sound' : 'Enable sound';
    $('#sound').title = label;
    $('#sound').setAttribute('aria-label', label);
    $('#sound').setAttribute('aria-pressed', active);
    $('#sound use').setAttribute('href', active ? '#audio' : '#mute');
  };
  $('#screen').hidden = !document.fullscreenEnabled;
  $('#screen').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      announce('Fullscreen unavailable');
    }
  };
  document.onfullscreenchange = () => {
    $('#screen use').setAttribute('href', document.fullscreenElement ? '#collapse' : '#expand');
    $('#screen').title = document.fullscreenElement ? 'Exit fullscreen' : 'Fullscreen';
    $('#screen').setAttribute('aria-label', $('#screen').title);
  };
  $('#drive').onclick = () => {
    if (!travel) showMap();
  };
  for (const button of document.querySelectorAll('.rescue')) button.onclick = () => jump(system, true);
  $('#survey').onclick = () => {
    if (!travel) scanSector();
  };
  $('#log .close').onclick = () => (log.hidden = true);
  for (const dialog of [map, controls]) {
    dialog.querySelector('.close').onclick = () => dialog.close();
    dialog.onclick = (e) => {
      const bounds = dialog.getBoundingClientRect();
      if (
        e.target === dialog &&
        (e.clientX < bounds.left ||
          e.clientX > bounds.right ||
          e.clientY < bounds.top ||
          e.clientY > bounds.bottom)
      )
        dialog.close();
    };
  }
  throttle.oninput = () => {
    startFlight();
    setting = +throttle.value;
  };
  $('#boost').onpointerdown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    startFlight();
    boost = true;
  };
  $('#boost').onlostpointercapture = () => (boost = false);
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || travel) return;
    const key = e.key.toLowerCase();
    if (controls.open || map.open) {
      if (!e.repeat && ((map.open && key === 'j') || (controls.open && key === '?')))
        (map.open ? map : controls).close();
      return;
    }
    if (key === 'escape') {
      if (hud.hidden) toggleHud();
      else log.hidden = true;
    }
    if (e.target === throttle && key.startsWith('arrow')) return;
    if (key === ' ' && e.target.closest('button,a')) return;
    if (key === ' ' || key.startsWith('arrow')) e.preventDefault();
    if (e.repeat) return;
    keys.add(key);
    if (key === ' ') setting = 0;
    if (key === 'r') recenter();
    if (key === 'h') toggleHud();
    if (key === 'v') toggleView();
    if (key === '?') help();
    if (key === 'j') showMap();
    if (key === 'f' && !hud.hidden) scanSector();
    if (['a', 'd', 'w', 's', 'shift', ' '].includes(key) || key.startsWith('arrow')) startFlight();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', clearKeys);
  canvas.onpointerdown = (e) => {
    if (travel) return;
    if (hud.hidden && e.pointerType === 'touch') toggleHud();
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
    startFlight();
    log.hidden = true;
  };
  canvas.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return;
    const scale = 2.4 / Math.min(innerWidth, innerHeight);
    const dx = (e.clientX - drag.x) * scale,
      dy = (drag.y - e.clientY) * scale;
    yaw += dx;
    pitch = clamp(pitch + dy, -1.5, 1.5);
    turn = clamp(turn + dx * 9, -1, 1);
    lift = clamp(lift + dy * 9, -1, 1);
    drag.x = e.clientX;
    drag.y = e.clientY;
  };
  canvas.onlostpointercapture = () => (drag = null);
  canvas.onwheel = (e) => {
    if (!e.ctrlKey) {
      startFlight();
      setting = clamp(setting - e.deltaY * 1.5, 0, 1200);
    }
  };
  document.addEventListener('visibilitychange', () => {
    clearKeys();
    audio.pause(document.hidden);
  });
}
function resize() {
  camera.aspect = innerWidth / innerHeight;
  framing = Math.min(1, camera.aspect * 1.37);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75, Math.sqrt(2650000 / (innerWidth * innerHeight))));
  renderer.setSize(innerWidth, innerHeight, false);
}
const timer = new T.Clock();
let time = 0;
const formatter = new Intl.NumberFormat('en-US');
let lastHeading, lastSpeed, lastState;
function updateInstruments(boosting) {
  const heading = ((Math.round(T.MathUtils.radToDeg(yaw)) % 360) + 360) % 360;
  if (heading !== lastHeading) {
    $('#heading b').textContent = String(heading).padStart(3, '0') + '°';
    $('#scale').style.backgroundPositionX = 'calc(50% - ' + (heading % 50) + 'px)';
    lastHeading = heading;
  }
  const state = travel
    ? 'Jumping'
    : boosting
      ? 'Boost'
      : speed < 1
        ? 'Stopped'
        : piloting
          ? 'Cruise'
          : 'Orbit';
  if (state !== lastState) {
    $('#state').textContent = state;
    lastState = state;
  }
  if (Math.round(speed) !== lastSpeed) {
    lastSpeed = Math.round(speed);
    $('#velocity').textContent = formatter.format(lastSpeed);
    throttle.style.setProperty('--level', Math.min(100, lastSpeed / 12) + '%');
  }
  if (+throttle.value !== Math.round(setting / 10) * 10) throttle.value = setting;
}
function frame() {
  const dt = Math.min(timer.getDelta(), 0.065);
  if (document.hidden || controls.open || map.open) return;
  time += dt;
  const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
  const dx = clamp(axis('d', 'a') + axis('arrowright', 'arrowleft'), -1, 1);
  const dy = axis('arrowup', 'arrowdown');
  let warp = 0;
  if (travel) {
    travel.time += dt / (reduced ? 0.45 : 2.65);
    warp = Math.sin(Math.PI * Math.min(1, travel.time)) ** 2;
    if (travel.time >= 0.5 && !travel.arrived) {
      arrive(travel.index, travel.rescue);
      travel.arrived = true;
    }
    if (travel.time >= 1) travel = null;
  } else {
    setting = clamp(setting + axis('w', 's') * dt * 550, 0, 1200);
    yaw += dx * dt * 1.13;
    pitch = clamp(pitch + dy * dt * 0.84, -1.5, 1.5);
    if (scan > 0 && (scan -= dt) <= 0) {
      scan = 0;
      readLog();
    }
  }
  const boosting = boost || keys.has('shift');
  speed = damp(speed, boosting ? 4800 : setting, 5, dt);
  turn = damp(turn, dx, 5, dt);
  lift = damp(lift, dy, 5, dt);
  roll = damp(roll, -turn * 0.38, 7, dt);
  camera.rotation.set(pitch, -yaw, roll * (reduced ? 0 : 0.19), 'YXZ');
  camera.getWorldDirection(forward);
  const velocity = speed * 0.003;
  const previousZ = camera.position.z;
  if (piloting && !travel) camera.position.addScaledVector(forward, velocity * dt);
  if (gate.visible && !travel && gate.update(time, previousZ, camera.position)) {
    rescued = true;
    gate.visible = false;
    $('#mission').hidden = true;
    jump(0);
    announce('Orpheus recovered · Flying in formation', 8000);
  }
  const distance = target.distanceTo(camera.position);
  if (distance < 300 && !travel) jump((system + 1) % 4);
  const u = sky.material.uniforms;
  sky.position.copy(camera.position);
  u.focus.value.copy(target).sub(camera.position).normalize();
  u.radius.value = sectors[system][2] * framing * Math.min(1.87, 840 / distance);
  u.clock.value = time;
  u.flare.value = warp ** 9 * (reduced ? 0.25 : 1.4);
  field.sun.copy(u.focus.value);
  field.update(camera, forward, dt, velocity, reduced ? 0 : warp);
  const power = speed / 4800;
  camera.fov = 58 + (reduced ? 0 : power * 12 + warp * 39);
  camera.updateProjectionMatrix();
  ship.visible = !cockpit;
  const shipY = innerWidth <= 730 && innerHeight < 730 && innerHeight > 550 ? -1.64 : -2.3;
  ship.position.set(-turn * 0.44, shipY - lift * 0.25 + (reduced ? 0 : Math.sin(time * 1.3) * 0.036), -12);
  ship.rotation.set(0.112 + lift * 0.12, -turn * 0.23, roll, 'YXZ');
  ship.scale.setScalar(Math.min(0.68, camera.aspect * 0.86));
  ship.engines(power + warp);
  escort.visible = rescued;
  if (rescued) {
    escort.position.set(5 * framing, -1.5 + Math.sin(time * 0.85) * 0.16, -18);
    escort.scale.setScalar(0.45 * framing);
    escort.rotation.set(0.12, -0.12, roll * 0.5 + 0.12);
    escort.engines(power + warp);
  }
  audio.update(power, system);
  const offCourse = gate.visible
    ? forward.dot(bearing.copy(gate.position).sub(camera.position).normalize()) < 0.995
    : forward.dot(u.focus.value) < 0.84;
  $('#home').hidden = !offCourse || !!travel;
  updateInstruments(boosting);
  renderer.render(scene, camera);
}
async function init() {
  renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(58, 1, 0.2, 1600);
  scene.add(camera);
  sky = await makeSky();
  field = makeField(scene, sky.material.uniforms.noiseMap.value);
  ship = buildShip();
  escort = buildShip();
  camera.add(ship, escort);
  gate = buildGate();
  scene.add(gate);
  const key = new T.DirectionalLight(0xffdec0, 3.5);
  key.position.set(-0.5, 1, -0.8);
  camera.add(key, new T.HemisphereLight(0xe1efff, 0x495675, 1.64));
  scene.add(sky);
  resize();
  arrive(0);
  input();
  window.addEventListener('resize', resize);
  renderer.setAnimationLoop(frame);
  $('#loading').hidden = true;
}
init().catch((error) => {
  console.error(error);
  $('#loading').innerHTML =
    'Flight unavailable. Check WebGL 2 and reload.<a href="../projects/">Back to Projects</a>';
});
