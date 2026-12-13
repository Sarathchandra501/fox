import * as THREE from 'three';

/**
 * Generates a soft radial alpha-gradient texture used for Three.js stardust particles.
 */
export function createOrbTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.32, 'rgba(255, 255, 255, 0.9)');
  grad.addColorStop(0.7, 'rgba(255, 255, 255, 0.25)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the clean sculpted geometric DigiFox crest: faceted metallic cranium
 * with cyber edge lines, pointed swept ears with glowing inner accents,
 * tapered snout, gold nose tip, and glowing angled fox eyes.
 * Registers all created geometries and materials for deterministic disposal.
 */
export function createSculptedFoxCore(trackGeo, trackMat) {
  const foxGroup = new THREE.Group();

  const shellMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0a2540,
      metalness: 0.78,
      roughness: 0.2,
      clearcoat: 0.95,
      clearcoatRoughness: 0.12,
      flatShading: true
    })
  );

  const cyberEdgeMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.88
    })
  );

  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe0a648,
      emissive: 0xb45309,
      emissiveIntensity: 0.55,
      metalness: 0.72,
      roughness: 0.22,
      flatShading: true
    })
  );

  const cyanGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.5,
      metalness: 0.3,
      roughness: 0.16
    })
  );

  // Clean faceted cranium
  const headGeo = trackGeo(new THREE.IcosahedronGeometry(1.12, 0));
  const headMesh = new THREE.Mesh(headGeo, shellMat);
  headMesh.scale.set(1.04, 0.94, 1.06);
  foxGroup.add(headMesh);

  const headEdges = new THREE.LineSegments(trackGeo(new THREE.EdgesGeometry(headGeo)), cyberEdgeMat);
  headEdges.scale.set(1.055, 0.955, 1.075);
  foxGroup.add(headEdges);

  // Pointed Fox Ears + Inner Glowing Cores
  const earGeo = trackGeo(new THREE.ConeGeometry(0.42, 1.08, 4));
  const leftEar = new THREE.Mesh(earGeo, shellMat);
  leftEar.position.set(-0.7, 1.02, -0.06);
  leftEar.rotation.set(0, 0.45, 0.36);
  foxGroup.add(leftEar);

  const rightEar = new THREE.Mesh(earGeo, shellMat);
  rightEar.position.set(0.7, 1.02, -0.06);
  rightEar.rotation.set(0, -0.45, -0.36);
  foxGroup.add(rightEar);

  const innerEarGeo = trackGeo(new THREE.ConeGeometry(0.21, 0.64, 4));
  const leftInnerEar = new THREE.Mesh(innerEarGeo, cyanGlowMat);
  leftInnerEar.position.set(-0.68, 0.98, 0.08);
  leftInnerEar.rotation.set(0, 0.45, 0.36);
  foxGroup.add(leftInnerEar);

  const rightInnerEar = new THREE.Mesh(innerEarGeo, cyanGlowMat);
  rightInnerEar.position.set(0.68, 0.98, 0.08);
  rightInnerEar.rotation.set(0, -0.45, -0.36);
  foxGroup.add(rightInnerEar);

  // Tapered Snout + Gold Nose Tip
  const snoutGeo = trackGeo(new THREE.ConeGeometry(0.44, 0.88, 4));
  const snout = new THREE.Mesh(snoutGeo, shellMat);
  snout.rotation.set(Math.PI / 2 + 0.16, 0, Math.PI / 4);
  snout.position.set(0, -0.2, 1.02);
  foxGroup.add(snout);

  const nose = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.13, 0)), goldMat);
  nose.position.set(0, -0.28, 1.48);
  foxGroup.add(nose);

  // Clean Angled Glowing Cyber Eyes
  const eyeGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.07, 0.12));
  const leftEye = new THREE.Mesh(eyeGeo, cyanGlowMat);
  leftEye.position.set(-0.4, 0.14, 0.94);
  leftEye.rotation.set(0, -0.3, -0.2);
  foxGroup.add(leftEye);

  const rightEye = new THREE.Mesh(eyeGeo, cyanGlowMat);
  rightEye.position.set(0.4, 0.14, 0.94);
  rightEye.rotation.set(0, 0.3, 0.2);
  foxGroup.add(rightEye);

  return {
    foxGroup,
    shellMat,
    cyberEdgeMat,
    goldMat,
    cyanGlowMat
  };
}
