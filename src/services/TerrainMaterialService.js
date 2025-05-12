import * as THREE from 'three';

const vertexShader = `
varying vec3 vWorldPosition;
varying vec3 vNormal;
varying vec3 vViewPosition;
varying vec3 vDisplacedPosition;
varying float vSlope;

void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    vDisplacedPosition = worldPosition.xyz;
    vSlope = 1.0 - abs(vNormal.y);
    gl_Position = projectionMatrix * mvPosition;
}
`;

const fragmentShader = `
// Hash function for noise
float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

// Procedural texture parameters
uniform float heightScale;
uniform float rockHeight;
uniform float moistureScale;
uniform float moistureNoiseScale;
uniform float terrainBlendSharpness;

varying vec3 vWorldPosition;
varying vec3 vNormal;
varying vec3 vViewPosition;
varying vec3 vDisplacedPosition;
varying float vSlope;

// Generate procedural moisture map
float getMoisture(vec3 pos) {
    vec2 noiseCoord = pos.xz * moistureNoiseScale;
    return hash(noiseCoord) * moistureScale;
}

// Generate procedural color based on moisture and height
vec3 getProceduralColor(vec3 pos, float height, float slope) {
    float moisture = getMoisture(pos);
    float normalizedHeight = height * heightScale;
    
    // Base colors for different moisture levels
    vec3 desertColor = vec3(0.76, 0.7, 0.5);  // Sandy color
    vec3 grassColor = vec3(0.2, 0.5, 0.1);    // Green color
    vec3 rockColor = vec3(0.5, 0.5, 0.5);     // Gray color
    
    // Calculate moisture-based transition between desert and grass
    float moistureTransition = smoothstep(0.0, 0.7, moisture);
    vec3 baseColor = mix(desertColor, grassColor, moistureTransition);
    
    // Apply height-based rock formation
    float rockFactor = smoothstep(0.0, rockHeight, normalizedHeight);
    rockFactor = pow(rockFactor, terrainBlendSharpness);
    
    // Apply slope-based rock exposure
    float slopeFactor = smoothstep(0.3, 0.7, slope);
    rockFactor = max(rockFactor, slopeFactor * 0.5);
    
    // Mix base color with rock
    return mix(baseColor, rockColor, rockFactor);
}

void main() {
    vec3 normal = normalize(vNormal);
    vec3 pos = vDisplacedPosition;
    float height = pos.y;
    float slope = vSlope;
    
    // Get procedural color
    vec3 color = getProceduralColor(pos, height, slope);
    
    // Basic lighting
    vec3 viewDir = normalize(vViewPosition);
    vec3 lightDir = normalize(vec3(1.0, 1.0, 1.0));
    float NdotL = max(dot(normal, lightDir), 0.0);
    
    // Final color with lighting
    color = color * NdotL;
    gl_FragColor = vec4(color, 1.0);
}
`;

export const createTerrainMaterial = (params = {}) => {
    const {
        heightScale = 0.5,        // Reduced from 1.0 for more natural height variation
        rockHeight = 0.6,         // Increased from 0.4 for more prominent rock formations
        moistureScale = 0.8,      // Reduced from 1.0 for more balanced moisture distribution
        moistureNoiseScale = 0.05, // Reduced from 0.1 for more natural moisture patterns
        terrainBlendSharpness = 1.5 // Reduced from 2.0 for smoother transitions
    } = params;

    const material = new THREE.ShaderMaterial({
        uniforms: {
            heightScale: { value: heightScale },
            rockHeight: { value: rockHeight },
            moistureScale: { value: moistureScale },
            moistureNoiseScale: { value: moistureNoiseScale },
            terrainBlendSharpness: { value: terrainBlendSharpness }
        },
        vertexShader,
        fragmentShader,
        side: THREE.DoubleSide
    });

    return material;
};

export const createWaterPlane = (size, params = {}) => {
    const {
        waterLevel = 0.0,
        waterColor = new THREE.Color(0x0077be),
        waterOpacity = 0.8
    } = params;

    const waterGeometry = new THREE.PlaneGeometry(size, size, 32, 32);
    
    // Create a clipping plane to cull water below the terrain
    const clippingPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -waterLevel);
    
    // Create a more sophisticated water material
    const waterMaterial = new THREE.MeshPhysicalMaterial({
        color: waterColor,
        transparent: true,
        opacity: waterOpacity,
        metalness: 0.1,
        roughness: 0.1,
        transmission: 0.9,
        thickness: 0.5,
        envMapIntensity: 1.0,
        clearcoat: 1.0,
        clearcoatRoughness: 0.1,
        side: THREE.DoubleSide,
        clippingPlanes: [clippingPlane]
    });

    const waterPlane = new THREE.Mesh(waterGeometry, waterMaterial);
    waterPlane.rotation.x = -Math.PI / 2;
    waterPlane.position.y = waterLevel;

    return waterPlane;
};

export const loadTexture = async (url) => {
    const textureLoader = new THREE.TextureLoader();
    return new Promise((resolve, reject) => {
        textureLoader.load(
            url,
            (texture) => {
                texture.wrapS = THREE.RepeatWrapping;
                texture.wrapT = THREE.RepeatWrapping;
                resolve(texture);
            },
            undefined,
            reject
        );
    });
}; 