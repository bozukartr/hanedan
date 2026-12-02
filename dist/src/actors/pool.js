// One InstancedMesh per body part; every figure holds a slot in each pool it uses.
import * as THREE from '../three.js';

const tmpC = new THREE.Color(), tmpM = new THREE.Matrix4();
export const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);

export class Pool {
  constructor(scene, geometry, capacity, { shadow = true, material } = {}) {
    this.mesh = new THREE.InstancedMesh(geometry, material || new THREE.MeshLambertMaterial({ vertexColors: !!geometry.attributes.color }), capacity);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.castShadow = shadow; this.mesh.receiveShadow = false;
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    for (let i = 0; i < capacity; i++) this.mesh.setColorAt(i, tmpC.set('#ffffff'));
    this.capacity = capacity;
    scene.add(this.mesh);
    this.owners = [];
  }
  get full() { return this.owners.length >= this.capacity; }
  take(owner, key, color) {
    if (this.full) return -1;
    const i = this.owners.length;
    this.owners.push({ owner, key });
    this.mesh.count = this.owners.length;
    this.mesh.setColorAt(i, tmpC.set(color)); this.mesh.instanceColor.needsUpdate = true;
    this.mesh.setMatrixAt(i, HIDDEN);
    return i;
  }
  // Keeps the instance list packed: the last instance moves into the freed slot.
  release(i) {
    const last = this.owners.length - 1;
    if (i < 0 || i > last) return;
    if (i !== last) {
      const moved = this.owners[last];
      this.owners[i] = moved;
      this.mesh.getColorAt(last, tmpC); this.mesh.setColorAt(i, tmpC);
      this.mesh.getMatrixAt(last, tmpM); this.mesh.setMatrixAt(i, tmpM);
      moved.owner.slots[moved.key].i = i;
    }
    this.owners.pop(); this.mesh.count = this.owners.length;
    this.mesh.instanceColor.needsUpdate = true; this.mesh.instanceMatrix.needsUpdate = true;
  }
  color(i, color) { if (i < 0) return; this.mesh.setColorAt(i, tmpC.set(color)); this.mesh.instanceColor.needsUpdate = true; }
}

// Turns a Builder into a plain geometry for instancing.
export function partGeometry(B) { return B.geometry(); }
