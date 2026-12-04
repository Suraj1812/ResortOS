import * as THREE from 'three';

export function mountImmersive(host: HTMLElement, url: string): () => void {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#10242c');
  const camera = new THREE.PerspectiveCamera(45, host.clientWidth / host.clientHeight, 0.1, 100);
  camera.position.z = 3.5;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(host.clientWidth, host.clientHeight);
  host.appendChild(renderer.domElement);
  const texture = new THREE.TextureLoader().load(url, () => renderer.render(scene, camera));
  texture.colorSpace = THREE.SRGBColorSpace;
  const geometry = new THREE.PlaneGeometry(4.5, 3);
  const material = new THREE.MeshBasicMaterial({ map: texture });
  const photo = new THREE.Mesh(geometry, material);
  scene.add(photo);
  const move = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    photo.rotation.y = ((e.clientX - r.left) / r.width - 0.5) * 0.22;
    photo.rotation.x = ((e.clientY - r.top) / r.height - 0.5) * 0.12;
    renderer.render(scene, camera);
  };
  host.addEventListener('pointermove', move);
  const resize = new ResizeObserver(() => {
    camera.aspect = host.clientWidth / host.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.render(scene, camera);
  });
  resize.observe(host);
  renderer.render(scene, camera);
  return () => {
    resize.disconnect();
    host.removeEventListener('pointermove', move);
    texture.dispose();
    geometry.dispose();
    material.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
