import * as THREE from '../vendor/three.module.js';
import { Blocks, clamp, ease, group, shade, TAU } from './blocks.js';

const milk = 0xfff4df,
  cream = 0xefd9ba,
  honey = 0xdf943c,
  toast = 0xb9692d;
const ink = 0x332d2c,
  black = 0x211f24,
  orange = 0xe98c37,
  rose = 0xdb8276;

function skeleton(parent, unit) {
  const root = group(parent, 0, 0, 0);
  const rig = new THREE.Group();
  const blocks = new Blocks(),
    sections = [];
  function part(pivot, draw) {
    const start = blocks.matrices.length / 16;
    draw(blocks);
    sections.push({ pivot, start, end: blocks.matrices.length / 16 });
  }
  function build() {
    const mesh = blocks.build(root);
    mesh.scale.setScalar(unit);
    mesh.boundingSphere.radius += 14;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const transform = new THREE.Matrix4();
    const rest = new THREE.Matrix4();
    return () => {
      rig.updateMatrixWorld(true);
      for (const { pivot, start, end } of sections) {
        for (let i = start; i < end; i++) {
          rest.fromArray(blocks.matrices, i * 16);
          mesh.setMatrixAt(i, transform.multiplyMatrices(pivot.matrixWorld, rest));
        }
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.boundingBox = null;
    };
  }
  return { root, rig, part, build };
}

function coat(part, body, cat) {
  part(body, (b) => {
    b.add(0, 15.6, -2.6, 11.8, 10.7, 25.4, cat ? milk : honey);
    b.add(0, 20.8, -3, 9.7, 2.6, 22.1, cat ? milk : honey);
    b.add(0, 11.2, -0.8, 10.3, 3.4, 18.6, cat ? milk : cream);
    b.add(0, 16.1, -12.2, 11.2, 9.6, 8.8, cat ? milk : honey);
    b.add(0, 18.3, 7.6, 10.6, 11, 8, cat ? milk : honey);
    b.add(0, 15, 10.5, 8.2, 7.5, 3.9, milk);
    if (cat) {
      b.add(-2.3, 20.7, -9.5, 6.4, 3.3, 8.6, ink);
      b.add(-4.9, 18.8, -10.9, 2.45, 5.7, 5.9, ink);
      b.add(1.2, 21.8, -11.6, 3.9, 1.45, 3.7, ink);
      b.add(4.6, 18.8, -7.8, 3.35, 5.1, 7.8, orange);
      b.add(3, 21.6, -6.8, 4.2, 1.49, 4.6, orange);
      b.add(5.7, 16.3, -9.3, 1.05, 3.6, 4.2, orange);
      b.add(-1.6, 21.3, 0.3, 6.8, 2.36, 6.9, orange);
      b.add(-4.9, 19, -0.3, 2.52, 5.1, 4.6, orange);
      b.add(4.3, 18.8, 3.4, 3.69, 5.8, 6.8, ink);
      b.add(2.9, 21.5, 4.9, 4.2, 2.12, 5.7, ink);
      b.add(4.9, 16.2, 4.3, 2.6, 3.5, 3.4, ink);
      b.add(-5.2, 16, 5.3, 1.94, 3.7, 3.5, ink);
      b.add(-2.1, 16.2, -15.5, 5.6, 7.5, 2.8, orange);
    } else {
      b.add(0, 12.8, -15.4, 7.2, 5.1, 2.9, milk);
      b.add(0, 15.4, 10.1, 10.7, 5.2, 3.7, milk);
      b.add(0, 14.5, 12.2, 6.2, 3.8, 1.2, milk);
      b.add(0, 19.5, 7.8, 12.1, 2.1, 8.8, 0x8f3b2e);
      b.add(0, 18.2, 12.6, 1.7, 2.1, 0.71, 0xeeb867);
      for (const side of [-1, 1]) b.add(side * 5.78, 12.2, -1.5, 0.56, 2.9, 12.5, cream);
    }
  });
}

function face(part, head, cat) {
  part(head, (b) => {
    b.add(0, 0, 0, 16.2, 11.6, 13, cat ? milk : honey);
    b.add(0, 0.7, 0, 17.5, 7.6, 10.6, cat ? milk : honey);
    b.add(0, 5.4, -0.4, 13.7, 2.2, 10.8, cat ? milk : honey);
    b.add(0, -4.2, 2.6, 14.5, 4.4, 8.86, milk);
    for (const s of [-1, 1]) {
      const patch = cat ? (s < 0 ? ink : orange) : honey;
      b.add(s * 4.91, 4.18, 0, 6.48, 3.72, 13.3, patch);
      b.add(s * 5.32, 5.78, -0.4, 5.4, 1.72, 11.02, patch);
      b.add(s * 7.5, 2.1, 0, 2.72, 5.99, 11.6, patch);
      b.add(s * 7.16, -2.94, 3.3, 2.31, 3.12, 6.92, milk);
      if (cat) {
        b.add(s * 5.82, s < 0 ? 1.2 : 2.04, 6.52, 4.55, s < 0 ? 5.6 : 3.25, 0.54, patch);
        b.add(s * 4.64, -2.93, 7.07, 1.45, 0.62, 0.29, 0xf4b1a0);
        for (const sign of [-1, 1]) {
          b.add(s * 7.5, -3.42 + sign * 0.69, 7.34, 5.84, 0.239, 0.245, 0x685853, 0, 0, sign * s * 0.129);
        }
      } else {
        b.add(s * 3.89, 1.68, 6.7, 2.6, 1.32, 0.57, milk, 0, 0, s * 0.147);
        b.add(s * 6.4, -1.72, 6.49, 2.67, 2.02, 0.6, milk);
      }
    }
    if (cat) {
      b.add(-2.89, 5.7, -0.9, 4.31, 2.09, 8.57, ink);
      b.add(2.5, 5.94, 2.3, 4.07, 1.61, 6.01, orange);
      b.add(0, -2.68, 7.18, 4.8, 2.21, 1.77, milk);
      b.add(0, -2.44, 8.14, 1.38, 0.93, 0.52, rose);
      b.add(0, -3.31, 8.11, 0.36, 0.93, 0.34, ink);
      for (const s of [-1, 1]) b.add(s * 0.65, -3.76, 8.12, 1.39, 0.33, 0.31, ink, 0, 0, s * 0.22);
    } else {
      b.add(0, 1.21, 6.52, 1.56, 5.28, 0.4, milk);
      b.add(0, -2.07, 7.9, 6.22, 3.6, 3.24, milk);
      b.add(0, -3.72, 8.67, 5.62, 2.14, 3.09, cream);
      b.add(0, -1.53, 9.82, 3.19, 2.24, 1.79, black);
      b.add(0, -3.97, 10.21, 3.89, 0.58, 0.3, ink);
      b.add(0, -4.97, 10.31, 2.47, 1.82, 0.59, rose);
    }
  });
  const eyes = group(head, 0, -0.52, 6.97);
  part(eyes, (b) => {
    for (const s of [-1, 1]) {
      b.add(s * 3.94, 0, 0, 1.97, 2.53, 0.57, black);
      if (cat) b.add(s * 3.94, -0.85, 0.295, 1.57, 0.59, 0.105, 0x9ebe6e);
      b.add(s * 3.94 - 0.397, 0.598, 0.31, 0.625, 0.626, 0.106, 0xffffff);
    }
  });
  const ears = [-1, 1].map((s) => {
    const ear = group(head, s * 5.4, 5.13, -0.69);
    const outer = cat ? (s < 0 ? ink : orange) : toast;
    part(ear, (b) => {
      for (let i = 0; i < 4; i++) {
        b.add(s * 0.349 * i, i * 1.53 + 0.66, 0, 5.28 - i * 1.29, 1.81, 3.23 - i * 0.575, outer);
        if (i < 3)
          b.add(s * 0.349 * i, i * 1.53 + 0.63, 1.58 - i * 0.281, 3.12 - i, 1.49, 0.29, cat ? 0xf0a091 : 0xf3bb84);
      }
    });
    return ear;
  });
  return { eyes, ears };
}

function plume(part, body, cat) {
  const tail = group(body, 0, 18.19, -14.56);
  const tip = group(tail, 0, cat ? 7.8 : 8.1, cat ? -7.3 : -6.32);
  part(tail, (b) => {
    if (cat) {
      for (let j = 0; j < 7; j++)
        b.add(0, 0.31 + j * 1.27, -1.07 - j * 1.046, 2.61, 2.62, 2.63, j < 3 ? orange : ink);
    } else {
      b.add(0, 0.24, -2.32, 4.64, 4.38, 6.32, honey);
      b.add(0, 2.49, -5.21, 5.36, 5.42, 4.1, honey);
      b.add(0, 6.26, -6.48, 5.29, 5.45, 4.18, honey);
    }
  });
  part(tip, (b) => {
    if (cat) {
      for (let j = 0; j < 7; j++)
        b.add(0, j * 1.75, -0.89 * Math.sin(j * 0.48), 2.47, 2.49, 2.69, j < 2 ? ink : j < 5 ? orange : black);
      b.add(0, 12.04, 1.01, 2.46, 2.08, 2.789, black);
      b.add(0, 12.69, 2.86, 2.34, 2.27, 2.33, milk);
      b.add(0, 11.66, 4.54, 2.27, 2.54, 2.18, milk);
    } else {
      b.add(0, 1.4, 1.146, 5.59, 4.15, 4.46, honey);
      b.add(0, 2.73, 4.34, 5.214, 4.43, 5.2, milk);
      b.add(0, 1.36, 7.17, 4.46, 3.72, 3.41, milk);
      b.add(0, -0.55, 8.21, 3.86, 2.57, 2.66, cream);
    }
  });
  return { tail, tip };
}

function legs({ part, rig }, cat) {
  const limbs = [];
  for (const s of [-1, 1])
    for (const front of [true, false]) {
      const x = s * (front ? 3.86 : 4.38),
        z = front ? 6.18 : -10.73;
      const upper = group(rig, x, 0, z),
        lower = group(rig, x, 0, z),
        paw = group(rig, x, 0, z);
      const fur = cat ? (s < 0 ? (front ? milk : orange) : front ? orange : ink) : honey;
      part(upper, (b) => b.add(0, 0.5, 0, front ? 3.91 : 4.69, 1.27, front ? 4.34 : 5.52, fur));
      part(lower, (b) => b.add(0, 0.54, 0, 3.19, 1.17, 3.31, cat || front ? milk : cream));
      part(paw, (b) => {
        b.add(0, 1.141, 0.652, 3.64, 2.282, 4.63, milk);
        b.add(0, 2.145, -0.202, 3.37, 1.678, 3.46, milk);
      });
      limbs.push({ front, z, upper, lower, paw, offset: (s < 0 ? 0 : 0.5) + (front ? 0 : cat ? 0.259 : 0.453) });
    }
  return limbs;
}

function link(node, y, z, top, end) {
  node.position.y = y;
  node.position.z = z;
  node.scale.y = Math.hypot(top - y, end - z);
  node.rotation.x = Math.atan2(end - z, top - y);
}

function animal(parent, cat) {
  const unit = cat ? 0.0163 : 0.0255;
  const model = skeleton(parent, unit);
  const { root, rig, part, build } = model;
  const body = group(rig, 0, 0, 0);
  const neck = group(body, 0, 20.2, 7.65);
  const head = group(neck, 0, 4.92, 4.307);
  coat(part, body, cat);
  const { eyes, ears } = face(part, head, cat);
  const { tail, tip } = plume(part, body, cat);
  const paws = legs(model, cat);
  const apply = build();
  const contact = shade(root, 0, 0, -unit, unit * 22.4, unit * 42.28, 0.36);
  const pose = { rest: 0, crouch: 0, air: 0 };
  const shoulder = new THREE.Vector3();
  const stride = cat ? 20 : 21.8;
  let cycle = 0,
    moving = 0;
  function update(t, dt, pace, reduce, response) {
    const time = reduce ? 0 : t;
    const speed = reduce ? 0 : clamp(pace, 0, 1.15);
    cycle = reduce ? 0 : (cycle + (speed * dt) / (unit * stride)) % 1;
    moving = reduce ? 0 : moving + (clamp(speed / 0.17, 0, 1) - moving) * (1 - Math.exp(-dt * 19));
    const idle = 1 - moving;
    const sit = cat ? pose.rest : 0,
      lie = cat ? 0 : pose.rest;
    const { air, crouch } = pose;
    const bounce = 0.31 * moving * Math.sin(TAU * (cycle * 2 - 0.16));
    body.position.y = bounce + idle * 0.167 * Math.sin(time * 2.49) + sit * 1.18 - lie * 8.93 - crouch * 3.49;
    body.position.z = sit * 12.51;
    body.rotation.x = -0.61 * sit + 0.087 * crouch;
    body.updateMatrix();
    contact.material.opacity = 0.36 * (1 - air) ** 5;
    contact.visible = air < 0.4;
    const look = Math.sin(time * (cat ? 0.912 : 0.704));
    const sniff = Math.max(0, Math.sin(time * 0.781)) ** 10 * idle * (1 - response) * (1 - pose.rest - air);
    const settle = lie * (1 - 0.79 * response);
    neck.rotation.x = (cat ? 0.244 : 0.529) * sniff + 0.07 * moving + 1.246 * settle + 0.234 * sit;
    head.rotation.y = look * (0.08 + idle * 0.243) - sit * 0.818;
    head.rotation.x = 0.063 * look - 0.071 + sniff * 0.078 - response * 0.397 - 1.063 * settle + 0.36 * sit;
    head.rotation.z = (cat ? -1 : 1) * idle * 0.059 * Math.sin(time * 1.921) + response * (cat ? -0.319 : 0.423);
    eyes.scale.y =
      settle > 0.92 || (cat && response > 0.53) || Math.sin(time * (cat ? 2.05 : 1.62)) > 0.994 ? 0.135 : 1;
    ears[0].rotation.z = 0.09 + Math.max(0, Math.sin(time * 1.649)) ** 42 * 0.452;
    ears[1].rotation.z = -0.107 - Math.max(0, Math.sin(time * 2.102)) ** 40 * 0.31;
    tail.rotation.y = cat ? look * 0.32 : Math.sin(time * 6.1) * (0.223 + moving * 0.176);
    tail.rotation.x = 0.36 * sit - 0.513 * settle - 0.398 * air;
    tail.rotation.y += response * Math.sin(time * (cat ? 3.71 : 16.49)) * (cat ? 0.34 : 0.645);
    tail.rotation.z = Math.sin(time * (cat ? 1.51 : 4.21)) * (cat ? 0.227 : 0.129);
    tip.rotation.z = cat ? Math.sin(time * 1.87) * 0.41 : 0;
    if (cat) {
      tail.rotation.y *= 1 - 0.87 * sit;
      tail.rotation.z *= 1 - 0.79 * sit;
      tip.rotation.z *= 1 - 0.7 * sit;
    }
    for (const { front, z, offset, upper, lower, paw } of paws) {
      const p = (cycle + offset) % 1;
      const swing = clamp((p - 0.62) / 0.38, 0, 1);
      const travel = p < 0.62 ? 0.31 - p : (ease(swing) - 0.5) * 0.62;
      shoulder.set(0, 15.41, z).applyMatrix4(body.matrix);
      const lift = Math.sin(Math.PI * swing) ** 2 * moving * (cat ? 2.69 : 3.02) + air * (front ? 5.4 : 4.2);
      const ankle =
        z +
        travel * stride * moving +
        lie * (front ? 9.51 : 5.12) +
        sit * (front ? 1.82 : 8.91) +
        air * (front ? 1.442 : -2.78);
      const knee =
        (ankle + shoulder.z) * 0.5 +
        (front ? -1.18 : 2.28) -
        lie * (front ? 4.17 : 5.98) +
        crouch * (front ? -2.46 : 2.894);
      const y = (shoulder.y + 1.91 + lift) * 0.5 - lie * 1.942;
      link(upper, y, knee, shoulder.y, shoulder.z);
      link(lower, 1.91 + lift, ankle, y, knee);
      paw.position.set(paw.position.x, lift, ankle);
    }
    apply();
  }
  update(0, 0, 0, true, 0);
  return { root, update, pose };
}

export function dog(parent) {
  return animal(parent, false);
}

export function calico(parent) {
  return animal(parent, true);
}
