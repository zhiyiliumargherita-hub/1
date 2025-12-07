
export const foliageVertexShader = `
  uniform float uTime;
  uniform float uProgress; // 0.0 = scattered, 1.0 = tree
  uniform float uPixelRatio;
  
  // Hand Interaction
  uniform vec3 uHandPosition;
  uniform float uRepulsionStrength;
  uniform float uRepulsionRadius;
  uniform float uHasHand;
  
  attribute vec3 aPositionScatter;
  attribute vec3 aPositionTree;
  attribute float aRandom;
  attribute float aColorVariant; // 0.0 = Standard, 1.0 = Hot Pink, 2.0 = White
  
  varying float vAlpha;
  varying float vColorVariant;
  
  // Cubic ease out function for smoother transition
  float easeOutCubic(float x) {
    return 1.0 - pow(1.0 - x, 3.0);
  }

  void main() {
    vColorVariant = aColorVariant;
    float easedProgress = easeOutCubic(uProgress);
    
    // Mix positions
    vec3 mixedPos = mix(aPositionScatter, aPositionTree, easedProgress);
    
    // Add "Breathing" and "Floating" effect
    float noiseFreq = 0.5;
    float noiseAmp = 0.15;
    vec3 offset = vec3(
      sin(uTime * noiseFreq + aRandom * 10.0),
      cos(uTime * noiseFreq * 0.8 + aRandom * 20.0),
      sin(uTime * noiseFreq * 0.5 + aRandom * 30.0)
    ) * noiseAmp;
    
    float treeStateInfluence = smoothstep(0.0, 1.0, uProgress);
    mixedPos += offset * (0.5 + 0.5 * treeStateInfluence);

    // --- HAND REPULSION ---
    if (uHasHand > 0.5) {
      float dist = distance(mixedPos, uHandPosition);
      if (dist < uRepulsionRadius) {
        vec3 pushDir = normalize(mixedPos - uHandPosition);
        float force = (1.0 - dist / uRepulsionRadius);
        force = pow(force, 2.0) * uRepulsionStrength;
        
        // Push particles away
        mixedPos += pushDir * force;
      }
    }

    vec4 mvPosition = viewMatrix * modelMatrix * vec4(mixedPos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    // Size attenuation
    float sizeMod = (aColorVariant > 1.5) ? 0.4 : 0.7;
    
    // Reduced base size from 60.0 to 45.0 for smaller, finer particles
    gl_PointSize = (45.0 * aRandom + 10.0) * sizeMod * (1.0 / -mvPosition.z) * uPixelRatio;
    
    vAlpha = 0.6 + 0.4 * treeStateInfluence;
  }
`;

export const foliageFragmentShader = `
  varying float vAlpha;
  varying float vColorVariant;
  
  uniform vec3 uColor1; // Pink (Body)
  uniform vec3 uColor2; // Magenta (Core)
  uniform vec3 uColor3; // White (Edge)
  
  void main() {
    // Circular particle
    vec2 center = gl_PointCoord - vec2(0.5);
    float dist = length(center);
    if (dist > 0.5) discard;

    // Map distance: 0.0 (center) to 1.0 (edge)
    float d = dist * 2.0;
    
    // Determine Color Palette based on Variant
    vec3 c1, c2, c3;
    
    if (vColorVariant > 1.5) {
       // TYPE 2: White Sparkles
       c1 = uColor3; // White
       c2 = uColor3; // White
       c3 = uColor3; // White
    } else if (vColorVariant > 0.5) {
       // TYPE 1: Hot Magenta
       c1 = uColor2; // Body: Magenta
       c2 = uColor2 * 0.8; // Core: Darker Magenta
       c3 = uColor1; // Edge: Pink
    } else {
       // TYPE 0: Standard Mix (Magenta Core -> Pink Body -> White Edge)
       c1 = uColor1;
       c2 = uColor2;
       c3 = uColor3;
    }
    
    vec3 finalColor;
    float midPoint = 0.55;
    
    if (d < midPoint) {
       // Core to Mid
       float t = d / midPoint;
       finalColor = mix(c2, c1, t);
    } else {
       // Mid to Edge
       float t = (d - midPoint) / (1.0 - midPoint);
       finalColor = mix(c1, c3, t * t);
    }

    // Glow effect (soft falloff)
    float strength = 1.0 - d;
    strength = pow(strength, 1.5);

    // Boost brightness at center
    // Boost white particles extra hard for bloom
    float boost = (vColorVariant > 1.5) ? 2.0 : 1.0;
    vec3 outputColor = finalColor * (1.0 + (1.0 - d) * 0.5) * boost;

    gl_FragColor = vec4(outputColor, strength * vAlpha);
    
    if (gl_FragColor.a < 0.01) discard;
  }
`;
