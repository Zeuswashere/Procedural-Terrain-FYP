import * as THREE from 'three';

const vertexShader = `
varying vec3 vWorldPosition;
varying vec3 vNormal;
varying vec3 vViewPosition;

void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
}
`;

const fragmentShader = `
uniform sampler2D albedoMap;
uniform sampler2D normalMap;
uniform sampler2D roughnessMap;
uniform sampler2D aoMap;
uniform float textureScale;
uniform float textureBlendSharpness;
uniform bool hasAlbedoMap;
uniform bool hasNormalMap;
uniform bool hasRoughnessMap;
uniform bool hasAoMap;

varying vec3 vWorldPosition;
varying vec3 vNormal;
varying vec3 vViewPosition;

// Triplanar mapping function with sharp blending
vec4 triplanarTexture(sampler2D tex, vec3 worldPos, vec3 normal, float scale, float blendSharpness) {
    vec3 blending = pow(abs(normal), vec3(blendSharpness));
    blending = max(blending, 0.00001);
    blending /= (blending.x + blending.y + blending.z);
    
    vec4 xaxis = texture2D(tex, worldPos.yz * scale);
    vec4 yaxis = texture2D(tex, worldPos.xz * scale);
    vec4 zaxis = texture2D(tex, worldPos.xy * scale);
    
    return xaxis * blending.x + yaxis * blending.y + zaxis * blending.z;
}

// Normal mapping function
vec3 perturbNormal(vec3 normal, vec3 worldPos, sampler2D normalMap, float scale, float blendSharpness) {
    if (!hasNormalMap) {
        return normal;
    }
    
    vec3 tangentNormal = triplanarTexture(normalMap, worldPos, normal, scale, blendSharpness).xyz * 2.0 - 1.0;
    
    vec3 q1 = dFdx(worldPos);
    vec3 q2 = dFdy(worldPos);
    vec2 st1 = dFdx(worldPos.yz);
    vec2 st2 = dFdy(worldPos.yz);
    
    vec3 S = normalize(q1 * st2.t - q2 * st1.t);
    vec3 T = normalize(-q1 * st2.s + q2 * st1.s);
    vec3 N = normalize(normal);
    
    mat3 TBN = mat3(S, T, N);
    return normalize(TBN * tangentNormal);
}

void main() {
    vec3 normal = normalize(vNormal);
    
    // Sample textures using triplanar mapping with fallbacks
    vec4 albedo = hasAlbedoMap ? 
        triplanarTexture(albedoMap, vWorldPosition, normal, textureScale, textureBlendSharpness) : 
        vec4(0.5, 0.5, 0.5, 1.0); // Default grey color
    
    vec3 normalMap = perturbNormal(normal, vWorldPosition, normalMap, textureScale, textureBlendSharpness);
    
    float roughness = hasRoughnessMap ? 
        triplanarTexture(roughnessMap, vWorldPosition, normal, textureScale, textureBlendSharpness).r : 
        1.0; // Default roughness is now 1.0
    
    float ao = hasAoMap ? 
        triplanarTexture(aoMap, vWorldPosition, normal, textureScale, textureBlendSharpness).r : 
        1.0; // Default no ambient occlusion
    
    // Basic PBR lighting
    vec3 viewDir = normalize(vViewPosition);
    vec3 lightDir = normalize(vec3(1.0, 1.0, 1.0));
    vec3 halfDir = normalize(lightDir + viewDir);
    
    float NdotL = max(dot(normalMap, lightDir), 0.0);
    float NdotH = max(dot(normalMap, halfDir), 0.0);
    float NdotV = max(dot(normalMap, viewDir), 0.0);
    
    // Specular term
    float specular = pow(NdotH, 32.0) * (1.0 - roughness);
    
    // Final color
    vec3 color = albedo.rgb * NdotL + vec3(specular);
    color *= ao;
    
    gl_FragColor = vec4(color, 1.0);
}
`;

export const createTerrainMaterial = (textures, params = {}) => {
    const {
        textureScale = 0.1,
        textureBlendSharpness = 1.0
    } = params;

    // Create default textures
    const defaultTexture = new THREE.Texture();
    defaultTexture.needsUpdate = true;

    const material = new THREE.ShaderMaterial({
        uniforms: {
            albedoMap: { value: textures.albedo || defaultTexture },
            normalMap: { value: textures.normal || defaultTexture },
            roughnessMap: { value: textures.roughness || defaultTexture },
            aoMap: { value: textures.ao || defaultTexture },
            textureScale: { value: textureScale },
            textureBlendSharpness: { value: textureBlendSharpness },
            hasAlbedoMap: { value: !!textures.albedo },
            hasNormalMap: { value: !!textures.normal },
            hasRoughnessMap: { value: !!textures.roughness },
            hasAoMap: { value: !!textures.ao }
        },
        vertexShader,
        fragmentShader,
        side: THREE.DoubleSide
    });

    return material;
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