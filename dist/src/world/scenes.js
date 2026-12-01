// The director: walks the sultan to a place, stages the scene for an activity and clears it.
import * as THREE from 'three';
import { places } from './layout.js';
import { LOOKS } from './people.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
export class Director {
  constructor(world) {
    this.world = world; this.court = world.court; this.people = world.court.people; this.rig = world.engine.rig;
    this.skipping = false;
  }
  focus(placeId, instant = false) {
    const p = places[placeId], g = this.world.ground(p.look[0], p.look[1]);
    this.rig.follow = null;
    this.rig.set(new THREE.Vector3(p.look[0], g, p.look[1]), p.dist, this.rig.goal.yaw, 0.55, instant);
  }
  followSultan(dist = 70) {
    const s = this.court.sultan;
    this.rig.follow = () => new THREE.Vector3(s.x, this.world.ground(s.x, s.z), s.z);
    this.rig.set(new THREE.Vector3(s.x, this.world.ground(s.x, s.z), s.z), dist, this.rig.goal.yaw, 0.6);
  }
  skip() { this.skipping = true; }
  // Returns when the scene has played. `anim` comes from the activity definition.
  async perform(placeId, anim = {}) {
    this.cleanup();
    const s = this.court.sultan, P = this.people;
    this.skipping = false;
    if (anim.ride) P.mount(s, '#f2efe8');
    if (anim.disguise) { this.saved = { ...s.look }; P.setLook(s, { robe: '#7a6248', torso: '#b8a27a', arm: '#7a6248', hat: 'cap', capColor: '#e9e1cf' }); for (const r of this.court.retinue) P.hide(r, true); }
    if (anim.ride) for (const r of this.court.retinue) r.speed = 8;
    s.speed = anim.ride ? 9 : 5.2;
    this.followSultan(anim.ride ? 90 : 70);
    await new Promise(res => {
      this.court.walk(placeId, () => res());
      const check = setInterval(() => { if (this.skipping) { clearInterval(check); this.court.teleport(placeId); s.state = 'idle'; s.path = []; res(); } if (s.state !== 'walk') clearInterval(check); }, 100);
    });
    s.yaw = Math.atan2(places[placeId].look[0] - s.x, places[placeId].look[1] - s.z);
    this.focus(placeId);
    await this.stage(placeId, anim);
    await wait(this.skipping ? 300 : 2600);
  }
  async stage(placeId, anim) {
    const s = this.court.sultan, P = this.people;
    const [x, z] = places[placeId].at, f = [Math.sin(s.yaw), Math.cos(s.yaw)], side = [f[1], -f[0]];
    (anim.extras || []).forEach(([role, pose], i) => {
      const k = i - (anim.extras.length - 1) / 2;
      const ex = x + f[0] * 4.5 + side[0] * k * 2.6, ez = z + f[1] * 4.5 + side[1] * k * 2.6;
      const c = this.court.extra(role, ex, ez, { yaw: Math.atan2(x - ex, z - ez), pose, look: role === 'lady' ? { robe: ['#2f6f8a', '#8a2f5e', '#6b8f4a'][i % 3] } : undefined });
      c.pose = pose;
    });
    if (anim.ride && placeId === 'atmeydani') {
      // A gallop around the Hippodrome with two sipahis.
      const loop = [[-170, 80], [-300, 80], [-300, 112], [-170, 112], [-170, 84]];
      for (let i = 0; i < 2; i++) { const c = this.court.extra('sipahi', -175 - i * 5, 84 + i * 3, { horse: i ? '#3a2a22' : '#8a5a3a', speed: 10 }); P.goTo(c, loop.slice(i)); }
      P.goTo(s, loop); s.speed = 11;
      this.rig.follow = () => new THREE.Vector3(s.x, this.world.ground(s.x, s.z), s.z);
      await wait(this.skipping ? 100 : 4200);
    }
    if (anim.ride && placeId !== 'atmeydani') P.dismount(s);
    if (anim.pose === 'hidden') { P.hide(s, true); this.world.effects?.steamAtHamam(true); }
    else if (anim.pose === 'stroll') { P.goTo(s, [[x + 6, z - 6], [x + 10, z], [x + 4, z + 4], [x, z]]); s.speed = 1.8; }
    else s.pose = anim.pose || 'stand';
    if (anim.prop) P.setProp(s, anim.prop);
    if (anim.crowd) for (const c of this.court.walkers) if (Math.hypot(c.x - x, c.z - z) < 40) { c.pose = 'bow'; c.react = 4; c.yaw = Math.atan2(x - c.x, z - c.z); }
    if (placeId === 'meydan' && anim.pose === 'archer') this.world.effects?.sparkle(x - 18, this.world.ground(x, z) + 4, z - 12, '#f6e3a0', 20);
  }
  cleanup() {
    const s = this.court.sultan, P = this.people;
    this.court.clearExtras();
    if (s.hidden) P.hide(s, false);
    if (s.mounted) P.dismount(s);
    if (this.saved) { P.setLook(s, { ...LOOKS.sultan, hat: 'bigturban' }); this.saved = null; for (const r of this.court.retinue) P.hide(r, false); }
    if (s.prop) P.setProp(s, null);
    s.pose = 'stand'; s.speed = 5.2;
    for (const r of this.court.retinue) r.speed = 5.2;
  }
}
