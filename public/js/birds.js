import { Blocks, clamp, ease, group, TAU } from './blocks.js';

const hens = [
  { back: 0xb65423, breast: 0xe79343, neck: 0xffbf63, wing: 0x964320, tips: 0x602d22, tail: 0x294141 },
  { back: 0xfff8e4, breast: 0xf4e8c9, neck: 0xfff9e6, wing: 0xe4d7ba, tips: 0xafa69a, tail: 0x827f79 },
];
const ducks = [
  { back: 0xfffdf1, bib: 0xfff8e7, wing: 0xeee8d9, tips: 0xd2c8b1, cap: 0xfffdf1 },
  { back: 0xf1be86, bib: 0xffe6bb, wing: 0xdd9d6b, tips: 0xa56547, cap: 0xcd8859 },
  { back: 0xf5e8c9, bib: 0xfffaf0, wing: 0xe0c39c, tips: 0x94745b, cap: 0x8a674f },
];

function eyes(b, x, y, z) {
  for (const side of [-1, 1]) {
    b.add(side * x, y, z, 0.014, 0.027, 0.026, 0x251f1c);
    b.add(side * (x + 0.006), y + 0.006, z + 0.005, 0.006, 0.008, 0.008, 0xfff9da);
  }
}

function henBody(parent, c) {
  const b = new Blocks();
  b.add(0, 0, -0.012, 0.209, 0.169, 0.259, c.back);
  b.add(0, -0.026, 0.027, 0.177, 0.154, 0.237, c.breast);
  b.add(0, 0.079, -0.018, 0.156, 0.062, 0.206, c.back);
  b.add(0, 0.076, 0.088, 0.148, 0.092, 0.109, c.breast, 0.19);
  for (const s of [-1, 1]) {
    b.add(0.053 * s, -0.082, -0.011, 0.064, 0.061, 0.09, c.breast);
    b.add(0.1 * s, 0.008, -0.022, 0.046, 0.116, 0.163, c.wing, -0.15);
    b.add(0.115 * s, 0.033, 0.014, 0.032, 0.067, 0.089, c.back);
    for (let i = 0; i < 3; i++) {
      b.add(
        s * 0.112,
        0.037 - i * 0.032,
        -0.084 + i * 0.017,
        0.033,
        0.032,
        0.114,
        i === 1 ? c.tips : c.wing,
        -0.15,
      );
    }
    b.add(0.051 * s, 0.089, -0.162, 0.054, 0.066, 0.161, c.tips, 0.59, -s * 0.24);
    b.add(0.029 * s, 0.114, -0.169, 0.049, 0.065, 0.197, c.tail, 0.83, -s * 0.12);
  }
  return b.build(parent);
}

function henHead(parent, c) {
  const b = new Blocks();
  b.add(0, 0.079, 0.033, 0.113, 0.168, 0.116, c.neck, 0.37);
  b.add(0, 0.107, 0.071, 0.095, 0.094, 0.077, c.breast, 0.15);
  b.add(0, 0.168, 0.059, 0.15, 0.13, 0.151, c.neck);
  b.add(0, 0.226, 0.059, 0.114, 0.039, 0.113, c.neck);
  b.add(0, 0.248, 0.051, 0.044, 0.047, 0.143, 0xb52721);
  for (let i = -1; i <= 1; i++) {
    b.add(0, 0.274 - Math.abs(i) * 0.01, 0.056 + 0.044 * i, 0.041, 0.05, 0.034, 0xe23927, -0.23);
  }
  b.add(0, 0.116, 0.137, 0.044, 0.064, 0.034, 0xc9291d, -0.14);
  b.add(0, 0.158, 0.152, 0.063, 0.034, 0.056, 0xffad2e, 0.1);
  b.add(0, 0.15, 0.175, 0.044, 0.024, 0.034, 0xe98d1a, 0.15);
  eyes(b, 0.075, 0.18, 0.104);
  return b.build(parent);
}

function foot(parent, side) {
  const b = new Blocks();
  b.add(0, 0.075, 0, 0.017, 0.142, 0.018, 0xe38e26);
  b.add(0, 0.021, 0, 0.025, 0.021, 0.035, 0xf3aa35);
  for (let i = -1; i <= 1; i++) {
    b.add(i * 0.012, 0.006, 0.021, 0.01, 0.012, i ? 0.05 : 0.064, 0xffae31, 0, i * 0.48);
  }
  const leg = b.build(parent);
  leg.position.x = side * 0.053;
  return leg;
}

export function chicken(parent, variant) {
  const root = group(parent, 0, 0, 0);
  const c = hens[variant];
  const trunk = henBody(root, c);
  const neck = henHead(root, c);
  const feet = [foot(root, -1), foot(root, 1)];
  let stride = 0;
  function update(t, dt, pace, reduce, response) {
    const time = reduce ? 0 : t + variant * 2.21;
    const speed = reduce ? 0 : clamp(pace, 0, 0.86);
    const walk = ease(clamp(speed / 0.19, 0, 1));
    stride = (stride + (dt * speed * TAU) / 0.23) % TAU;
    const period = variant ? 5.18 : 5.81;
    const phase = time % period;
    const beat = Math.floor(time / period);
    const dip = ease(clamp((0.31 - Math.abs(phase - 1.1)) / 0.245, 0, 1));
    const delay = 1.826 + 0.123 * Math.sin(beat * 2.42 + variant);
    const second = ease(clamp((0.26 - Math.abs(phase - delay)) / 0.213, 0, 1));
    const third = beat % 3 === variant ? ease(clamp((0.23 - Math.abs(phase - 2.673)) / 0.204, 0, 1)) : 0;
    const peck = (1 - walk) * Math.max(dip, second, third, response);
    const bounce = walk * 0.009 * Math.sin(stride) ** 2;
    feet.forEach((leg, i) => {
      const step = stride + Math.PI * i;
      leg.position.z = -0.011 - 0.044 * walk * Math.cos(step);
      leg.position.y = 0.041 * walk * Math.max(0, Math.sin(step));
    });
    trunk.position.y = 0.236 + bounce - 0.014 * peck;
    trunk.rotation.x = 0.163 * peck + 0.034 * walk * Math.cos(2 * stride);
    trunk.rotation.z = 0.046 * walk * Math.cos(stride);
    neck.position.set(0, 0.218 + bounce - 0.009 * peck, 0.082 + walk * 0.013 * Math.sin(2 * stride));
    neck.rotation.set(
      1.636 * peck + 0.047 * walk * Math.cos(2 * stride),
      (1 - peck) * 0.23 * Math.sin(time * 1.96) + peck * 0.247 * Math.sin(beat * 4.3 + phase * 3.4),
      0,
      'YXZ',
    );
  }
  update(0, 0, 0, true, 0);
  return { root, update };
}

function duckBody(parent, c, spotted) {
  const b = new Blocks();
  b.add(0, 0.061, -0.027, 0.246, 0.188, 0.371, c.back);
  b.add(0, 0.018, -0.012, 0.216, 0.13, 0.324, c.bib);
  b.add(0, 0.093, 0.104, 0.203, 0.151, 0.174, c.bib);
  b.add(0, 0.141, -0.028, 0.191, 0.077, 0.283, c.back);
  b.add(0, 0.096, -0.216, 0.173, 0.08, 0.145, c.back, 0.268);
  b.add(0, 0.137, -0.259, 0.094, 0.042, 0.121, c.tips, 0.466);
  for (const s of [-1, 1]) {
    b.add(s * 0.116, 0.089, -0.046, 0.052, 0.103, 0.21, c.wing, 0.08);
    b.add(s * 0.13, 0.106, -0.023, 0.039, 0.067, 0.131, c.back);
    b.add(s * 0.108, 0.101, -0.169, 0.051, 0.078, 0.154, c.tips, 0.132, -s * 0.168);
    b.add(s * 0.117, 0.137, -0.154, 0.042, 0.043, 0.152, c.wing, 0.152, -s * 0.14);
    if (spotted) {
      b.add(s * 0.146, 0.118, -0.052, 0.012, 0.044, 0.053, c.tips, 0.09);
      b.add(s * 0.084, 0.164, -0.098, 0.048, 0.036, 0.059, c.cap);
    }
  }
  return b.build(parent);
}

function duckHead(parent, c) {
  const b = new Blocks();
  b.add(0, 0.062, 0.032, 0.126, 0.181, 0.134, c.bib, 0.303);
  b.add(0, 0.143, 0.049, 0.131, 0.127, 0.133, c.back, 0.138);
  b.add(0, 0.203, 0.072, 0.171, 0.145, 0.169, c.bib);
  b.add(0, 0.263, 0.069, 0.146, 0.064, 0.15, c.cap);
  b.add(0, 0.21, 0.012, 0.153, 0.096, 0.063, c.cap);
  b.add(0, 0.172, 0.197, 0.116, 0.034, 0.135, 0xffa82d, 0.046);
  b.add(0, 0.151, 0.19, 0.098, 0.017, 0.117, 0xde701f, 0.047);
  b.add(0, 0.167, 0.256, 0.093, 0.026, 0.03, 0xffb43b);
  for (const s of [-1, 1]) b.add(s * 0.029, 0.191, 0.182, 0.009, 0.005, 0.021, 0x934b23);
  eyes(b, 0.086, 0.212, 0.116);
  return b.build(parent);
}

export function duck(parent, variant) {
  const root = group(parent, 0, 0, 0);
  const c = ducks[variant];
  const body = duckBody(root, c, variant === 2);
  const head = duckHead(root, c);
  let paddle = 0;
  function update(t, dt, pace, reduce, response) {
    const time = reduce ? 0 : t + variant * 1.79;
    const speed = reduce ? 0 : clamp(pace, 0, 0.86);
    const swim = speed / 0.86;
    paddle = (paddle + (dt * speed * TAU) / 0.47) % TAU;
    const bob = Math.sin(time * 2.34) * 0.005 + swim * Math.sin(paddle * 2) * 0.003;
    const roll = Math.sin(time * 1.9) * 0.019 + swim * Math.sin(paddle) * 0.046;
    body.position.y = bob;
    body.rotation.set(swim * Math.sin(paddle * 2) * 0.032, 0, roll);
    head.position.set(-0.142 * roll, 0.15 + bob, 0.083 + swim * Math.sin(paddle * 2) * 0.009);
    head.rotation.set(
      response * (swim > 0 ? 1.153 : -0.409) + 0.036 * Math.sin(time * 1.87) + swim * Math.sin(paddle * 2) * 0.055,
      Math.sin(time * 1.18) * (0.32 - swim * 0.226),
      roll * 0.34,
      'YXZ',
    );
  }
  update(0, 0, 0, true, 0);
  return { root, update };
}
