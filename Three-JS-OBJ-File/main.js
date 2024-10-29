import * as THREE from 'three';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader';

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(5, 5, 20);

const renderer = new THREE.WebGLRenderer();
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// Load the .obj file
const loader = new OBJLoader();
loader.load(
  'bugatti.obj', // Adjust this path to point to your .obj file
  (object) => {
    // Create a generic material
    const material = new THREE.MeshBasicMaterial({ color: 0x0077ff, wireframe: false });

    // Traverse through the model and apply the material to each mesh
    object.traverse((child) => {
      if (child.isMesh) {
        child.material = material;
      }
    });

    scene.add(object);
  },
  (xhr) => {
    console.log((xhr.loaded / xhr.total) * 100 + '% loaded');
  },
  (error) => {
    console.error('An error happened', error);
  }
);

// Add lighting to see the object
const light = new THREE.AmbientLight(0x404040, 2); // Soft white light
scene.add(light);

let velocity = 0.05; // Adjust this to control speed
let movingForward = true;

// Animation loop
function animate() {
  requestAnimationFrame(animate);

  // Move the camera forward and back
  if (movingForward) {
    camera.position.z -= velocity;
    if (camera.position.z <= -5) {
      movingForward = false;
    }
  } else {
    camera.position.z += velocity;
    if (camera.position.z >= 10) {
      movingForward = true;
    }
  }

  renderer.render(scene, camera);
}

animate();
