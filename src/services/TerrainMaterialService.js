import * as THREE from 'three';

const vertexShader = `
varying vec3 vWorldPosition;
varying vec3 vNormal;
varying vec3 vViewPosition;
varying vec3 vDisplacedPosition;
varying float vSlope;
varying vec2 vUv;
varying vec3 vTangent;
varying vec3 vBitangent;

void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    vDisplacedPosition = worldPosition.xyz;
    vSlope = 1.0 - abs(vNormal.y);
    vUv = uv;
    vec3 tangent = normalize(vec3(modelMatrix * vec4(1.0, 0.0, 0.0, 0.0)));
    vec3 bitangent = normalize(vec3(modelMatrix * vec4(0.0, 0.0, 1.0, 0.0)));
    vTangent = tangent;
    vBitangent = bitangent;
    gl_Position = projectionMatrix * mvPosition;
}
`;

const fragmentShader = `
float hash(vec2 p) {
    p = 50.0 * fract(p * 0.3183099 + vec2(0.71, 0.113));
    return -1.0 + 2.0 * fract(p.x * p.y * (p.x + p.y));
}

float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
        mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
    );
}

float ridgedNoise(vec2 p) {
    float n = noise(p);
    return 1.0 - abs(n * 2.0 - 1.0);
}

float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    for(int i = 0; i < 6; i++) {
        value += amplitude * noise(p);
        p *= 2.0;
        amplitude *= 0.5;
    }
    return value;
}

float ridgedFbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    for(int i = 0; i < 5; i++) {
        value += amplitude * ridgedNoise(p);
        p *= 2.0;
        amplitude *= 0.5;
    }
    return value;
}

float voronoi(vec2 x) {
    vec2 p = floor(x);
    vec2 f = fract(x);
    float minDist = 1.0;
    for(int j=-1; j<=1; j++) {
        for(int i=-1; i<=1; i++) {
            vec2 b = vec2(i, j);
            vec2 r = b - f + hash(p + b);
            float d = dot(r, r);
            minDist = min(minDist, d);
        }
    }
    return sqrt(minDist);
}

uniform float heightScale;
uniform float rockHeight;
uniform float moistureScale;
uniform float moistureNoiseScale;
uniform float terrainBlendSharpness;
uniform float normalStrength;
uniform float specularIntensity;
uniform float roughness;
uniform float detailScale;
uniform float microDetailScale;
uniform float textureResolution;
uniform float gravelIntensity;
uniform float gravelScale;
uniform float sedimentCurvatureIntensity;

varying vec3 vWorldPosition;
varying vec3 vNormal;
varying vec3 vViewPosition;
varying vec3 vDisplacedPosition;
varying float vSlope;
varying vec2 vUv;
varying vec3 vTangent;
varying vec3 vBitangent;

float getMoisture(vec3 pos) {
    float baseMoisture = fbm(pos.xz * moistureNoiseScale);
    
    // Calculate drainage based on slope and height
    float slope = vSlope;
    float height = pos.y * heightScale;
    
    // Higher areas get less moisture
    float heightFactor = 1.0 - smoothstep(0.3, 0.8, height);
    
    // Steeper slopes drain faster
    float drainageFactor = 1.0 - smoothstep(0.2, 0.6, slope);
    
    // Combine factors
    float moisture = baseMoisture * heightFactor * drainageFactor;
    
    // Add seasonal variation (can be controlled via uniform)
    float seasonalVariation = sin(pos.x * 0.1 + pos.z * 0.1) * 0.1 + 0.9;
    
    return moisture * moistureScale * seasonalVariation;
}

float getProceduralHeight(vec3 pos) {
    return fbm(pos.xz * 0.08);
}

float getCurvatureLaplacian(vec3 pos) {
    float eps = 0.5;
    float h = getProceduralHeight(pos);
    float hN = getProceduralHeight(pos + vec3(0.0, 0.0, eps));
    float hS = getProceduralHeight(pos - vec3(0.0, 0.0, eps));
    float hE = getProceduralHeight(pos + vec3(eps, 0.0, 0.0));
    float hW = getProceduralHeight(pos - vec3(eps, 0.0, 0.0));
    return (4.0 * h - hN - hS - hE - hW);
}

vec3 getDetailedNormal(vec3 pos, float height) {
    float scale1 = detailScale * textureResolution;
    float h1 = ridgedFbm(pos.xz * scale1);
    float h2 = ridgedFbm((pos.xz + vec2(0.1, 0.0)) * scale1);
    float h3 = ridgedFbm((pos.xz + vec2(0.0, 0.1)) * scale1);
    float scale2 = microDetailScale * textureResolution;
    float m1 = fbm(pos.xz * scale2);
    float m2 = fbm((pos.xz + vec2(0.1, 0.0)) * scale2);
    float m3 = fbm((pos.xz + vec2(0.0, 0.1)) * scale2);
    float gravelN1 = voronoi(pos.xz * gravelScale * textureResolution);
    float gravelN2 = voronoi((pos.xz + vec2(0.1, 0.0)) * gravelScale * textureResolution);
    float gravelN3 = voronoi((pos.xz + vec2(0.0, 0.1)) * gravelScale * textureResolution);
    float gravelNormalStrength = gravelIntensity * 0.5;
    vec3 normal = vec3(
        h1 - h2 + (m1 - m2) * 0.2 + (gravelN1 - gravelN2) * gravelNormalStrength,
        normalStrength,
        h1 - h3 + (m1 - m3) * 0.2 + (gravelN1 - gravelN3) * gravelNormalStrength
    );
    return normalize(normal);
}

float getGravelMask(vec3 pos, float slope) {
    float scale = gravelScale * textureResolution;
    float v = voronoi(pos.xz * scale);
    float flatness = 1.0 - smoothstep(0.2, 0.6, slope);
    return (1.0 - v) * flatness * gravelIntensity;
}

float getDrainagePattern(vec3 pos) {
    float scale = 0.05;
    float pattern = 0.0;
    
    // Create dendritic drainage pattern
    for(int i = 0; i < 4; i++) {
        float noise = fbm(pos.xz * scale);
        pattern += noise * (1.0 / float(i + 1));
        scale *= 2.0;
    }
    
    return pattern;
}

float getErosionFactor(vec3 pos, float slope) {
    float baseErosion = fbm(pos.xz * 0.1);
    float slopeErosion = smoothstep(0.3, 0.8, slope);
    float heightErosion = smoothstep(0.4, 0.7, pos.y * heightScale);
    
    // Combine factors with drainage pattern
    float drainage = getDrainagePattern(pos);
    float erosion = (baseErosion + slopeErosion + heightErosion) * (1.0 + drainage);
    
    return clamp(erosion, 0.0, 1.0);
}

vec3 getProceduralColor(vec3 pos, float height, float slope, vec3 normal) {
    float moisture = getMoisture(pos);
    float normalizedHeight = height * heightScale;
    float erosion = getErosionFactor(pos, slope);
    
    // Base color palette
    vec3 sedimentColor = vec3(0.92, 0.87, 0.7);
    vec3 sandColor = vec3(0.85, 0.8, 0.65);
    vec3 grassColor = vec3(0.3, 0.5, 0.2);
    vec3 rockColor = vec3(0.55, 0.52, 0.48);
    vec3 snowColor = vec3(0.95, 0.95, 0.95);
    
    // Add moisture-based color variations
    grassColor = mix(grassColor, vec3(0.2, 0.4, 0.1), moisture * 0.5);
    rockColor = mix(rockColor, vec3(0.6, 0.58, 0.52), moisture * 0.3);
    
    // Enhanced detail scales
    float scaleDetail = detailScale * textureResolution;
    float scaleMicro = microDetailScale * textureResolution;
    
    // Add more complex detail patterns
    float detail = fbm(pos.xz * scaleDetail);
    float microDetail = fbm(pos.xz * scaleMicro);
    float drainageDetail = getDrainagePattern(pos);
    
    // Apply erosion to colors (reduced intensity)
    sandColor += vec3(detail * 0.08) * (1.0 - erosion * 0.3);
    grassColor += vec3(detail * 0.05) * (1.0 - erosion * 0.2);
    rockColor += vec3(detail * 0.12) * (1.0 + erosion * 0.1);
    
    // Enhanced terrain transitions (adjusted thresholds)
    float slopeRock = smoothstep(0.5, 0.8, slope);
    float sandAmount = smoothstep(0.0, 0.18, normalizedHeight) * (1.0 - moisture * 0.3);
    float grassAmount = smoothstep(0.15, 0.45, normalizedHeight) * (1.0 - erosion * 0.2);
    float rockAmount = smoothstep(0.4, 0.7, normalizedHeight) * (1.0 + erosion * 0.1);
    float snowAmount = smoothstep(0.85, 1.0, normalizedHeight) * (1.0 - moisture * 0.2);
    
    // Enhanced sediment deposition (reduced intensity)
    float sedimentAmount = (1.0 - smoothstep(0.05, 0.15, normalizedHeight)) * 
                          (1.0 - slope * 1.2) * 
                          (1.0 + drainageDetail * 0.3);
    sedimentAmount = clamp(sedimentAmount, 0.0, 1.0);
    
    // Calculate curvature for sediment
    float curvature = getCurvatureLaplacian(pos);
    float curvatureSediment = clamp(curvature * sedimentCurvatureIntensity, 0.0, 1.0);
    sedimentAmount = max(sedimentAmount, curvatureSediment);
    
    // Blend colors with enhanced transitions
    vec3 color = mix(sandColor, grassColor, grassAmount);
    color = mix(color, rockColor, max(rockAmount, slopeRock));
    color = mix(color, snowColor, snowAmount);
    
    // Add micro-detail variations (reduced intensity)
    color += vec3(microDetail * 0.04) * (1.0 - erosion * 0.2);
    
    // Apply sediment
    color = mix(color, sedimentColor, sedimentAmount);
    
    // Enhanced gravel system (reduced intensity)
    float gravelMask = getGravelMask(pos, slope);
    vec3 gravelColor = vec3(0.6, 0.58, 0.52) + 
                      vec3(hash(pos.xz * 10.0) * 0.08) * 
                      (1.0 + drainageDetail * 0.2);
    color = mix(color, gravelColor, gravelMask);
    
    return color;
}

void main() {
    vec3 normal = normalize(vNormal);
    vec3 pos = vDisplacedPosition;
    float height = pos.y;
    float slope = vSlope;
    float verticalThreshold = 0.35;
    bool isVertical = abs(normal.y) < verticalThreshold;
    vec3 sideColor = vec3(0.35, 0.28, 0.22);
    vec3 color;
    
    if (isVertical) {
        color = sideColor;
    } else {
        vec3 detailedNormal = getDetailedNormal(pos, height);
        mat3 TBN = mat3(normalize(vTangent), normalize(vBitangent), normal);
        normal = normalize(TBN * detailedNormal);
        color = getProceduralColor(pos, height, slope, normal);
    }
    
    vec3 viewDir = normalize(vViewPosition);
    vec3 lightDir = normalize(vec3(1.0, 1.0, 1.0));
    vec3 halfDir = normalize(lightDir + viewDir);
    float NdotL = max(dot(normal, lightDir), 0.0);
    float NdotH = max(dot(normal, halfDir), 0.0);
    float specular = pow(NdotH, 32.0) * specularIntensity * (1.0 - roughness);
    float ao = 1.0 - slope * 0.5;
    color = color * (NdotL + 0.2) * ao;
    color += vec3(specular);
    
    gl_FragColor = vec4(color, 1.0);
}
`;

const waterVertexShader = `
varying vec3 vWorldPosition;
varying vec3 vNormal;
varying vec2 vUv;

void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const waterFragmentShader = `
varying vec3 vWorldPosition;
varying vec3 vNormal;
varying vec2 vUv;

uniform vec3 waterColor;
uniform float waterOpacity;

void main() {
    gl_FragColor = vec4(waterColor, waterOpacity);
}
`;

export const createTerrainMaterial = (params = {}) => {
    const {
        heightScale = 0.5,
        rockHeight = 0.6,
        moistureScale = 0.8,
        moistureNoiseScale = 0.05,
        terrainBlendSharpness = 1.5,
        normalStrength = 0.5,
        specularIntensity = 0.3,
        roughness = 0.7,
        detailScale = 0.1,
        microDetailScale = 0.5,
        textureResolution = 1.0,
        gravelIntensity = 0.5,
        gravelScale = 12.0,
        sedimentCurvatureIntensity = 0.5,
        erosionIntensity = 0.5,
        drainageIntensity = 0.7,
        seasonalVariation = 0.2,
        colorVariation = 0.3
    } = params;

    const material = new THREE.ShaderMaterial({
        uniforms: {
            heightScale: { value: heightScale },
            rockHeight: { value: rockHeight },
            moistureScale: { value: moistureScale },
            moistureNoiseScale: { value: moistureNoiseScale },
            terrainBlendSharpness: { value: terrainBlendSharpness },
            normalStrength: { value: normalStrength },
            specularIntensity: { value: specularIntensity },
            roughness: { value: roughness },
            detailScale: { value: detailScale },
            microDetailScale: { value: microDetailScale },
            textureResolution: { value: textureResolution },
            gravelIntensity: { value: gravelIntensity },
            gravelScale: { value: gravelScale },
            sedimentCurvatureIntensity: { value: sedimentCurvatureIntensity },
            erosionIntensity: { value: erosionIntensity },
            drainageIntensity: { value: drainageIntensity },
            seasonalVariation: { value: seasonalVariation },
            colorVariation: { value: colorVariation }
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
        segments = 32,
        useLOD = true,
        waterOpacity = 0.4 // Default to 40% opacity
    } = params;

    const createWaterGeometry = (segments) => new THREE.PlaneGeometry(size, size, segments, segments);
    const clippingPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -waterLevel + 0.01);
    const colorObj = (waterColor && typeof waterColor.toArray === 'function') ? waterColor : new THREE.Color(waterColor);

    const waterMaterial = new THREE.ShaderMaterial({
        uniforms: {
            waterColor: { value: colorObj.toArray() },
            waterOpacity: { value: waterOpacity }
        },
        vertexShader: waterVertexShader,
        fragmentShader: waterFragmentShader,
        transparent: true,
        side: THREE.DoubleSide,
        clippingPlanes: [clippingPlane],
        clipShadows: true,
        depthWrite: false,
        depthTest: true
    });

    let waterPlane;
    if (useLOD) {
        const lod = new THREE.LOD();
        const highDetail = new THREE.Mesh(createWaterGeometry(segments), waterMaterial);
        highDetail.rotation.x = -Math.PI / 2;
        highDetail.position.y = waterLevel;
        highDetail.renderOrder = 0;
        lod.addLevel(highDetail, 0);
        waterPlane = lod;
    } else {
        waterPlane = new THREE.Mesh(createWaterGeometry(segments), waterMaterial);
        waterPlane.rotation.x = -Math.PI / 2;
        waterPlane.position.y = waterLevel;
        waterPlane.renderOrder = 0;
    }

    return waterPlane;
};

export const loadTexture = async (url, options = {}) => {
    const {
        repeat = true,
        anisotropy = 4,
        minFilter = THREE.LinearMipMapLinearFilter,
        magFilter = THREE.LinearFilter
    } = options;
    const textureLoader = new THREE.TextureLoader();
    return new Promise((resolve, reject) => {
        textureLoader.load(
            url,
            (texture) => {
                if (repeat) {
                    texture.wrapS = THREE.RepeatWrapping;
                    texture.wrapT = THREE.RepeatWrapping;
                }
                texture.anisotropy = anisotropy;
                texture.minFilter = minFilter;
                texture.magFilter = magFilter;
                texture.needsUpdate = true;
                resolve(texture);
            },
            undefined,
            (error) => {
                console.error('Error loading texture:', error);
                reject(error);
            }
        );
    });
}; 