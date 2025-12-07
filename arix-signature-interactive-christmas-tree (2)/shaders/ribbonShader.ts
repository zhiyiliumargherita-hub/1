
export const ribbonVertexShader = `
  uniform float uTime;
  uniform float uProgress;
  uniform float uPixelRatio;

  // Hand Interaction
  uniform vec3 uHandPosition;
  uniform float uRepulsionStrength;
  uniform float uRepulsionRadius;
  uniform float uHasHand;
  
  attribute vec3 aPositionScatter;
  attribute vec3 aPositionTree;
  attribute float aPhase;
  attribute float aSize;
  attribute float aColorType;
  
  varying float vPhase;
  varying float vColorType;

  float easeOutCubic(float x) {
    return 1.0 - pow(1.0 - x, 3.0);
  }

  void main() {
    vPhase = aPhase;
    vColorType = aColorType;

    float easedProgress = easeOutCubic(uProgress);
    
    vec3 mixedPos = mix(aPositionScatter, aPositionTree, easedProgress);
    
    // --- Magical Movement ---
    if (uProgress < 0.9) {
        float angle = uTime * 0.1 + aPhase;
        float radius = 1.0 * (1.0 - easedProgress);
        mixedPos.x += cos(angle) * radius;
        mixedPos.y += sin(angle * 0.5) * radius;
        mixedPos.z += sin(angle) * radius;
    }

    if (uProgress > 0.1) {
        float t = uTime * 0.8;
        float wave1 = sin(t + mixedPos.y * 0.5) * 0.3;
        float wave2 = cos(t * 2.0 + mixedPos.x * 2.0) * 0.1;
        float combinedWave = (wave1 + wave2) * easedProgress;
        mixedPos.x += combinedWave;
        mixedPos.z += combinedWave;
        mixedPos.y += sin(t * 1.2 + mixedPos.z) * 0.1 * easedProgress; 
    }

    // --- HAND REPULSION ---
    if (uHasHand > 0.5) {
      float dist = distance(mixedPos, uHandPosition);
      if (dist < uRepulsionRadius) {
        vec3 pushDir = normalize(mixedPos - uHandPosition);
        float force = (1.0 - dist / uRepulsionRadius);
        force = pow(force, 2.0) * uRepulsionStrength;
        
        // Ribbon is lighter, push it more easily
        mixedPos += pushDir * force * 1.2;
      }
    }

    vec4 mvPosition = viewMatrix * modelMatrix * vec4(mixedPos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float twinkle = 0.8 + 0.4 * sin(uTime * 3.0 + aPhase * 10.0);
    gl_PointSize = (aSize * twinkle) * (1.0 / -mvPosition.z) * uPixelRatio;
  }
`;

export const ribbonFragmentShader = `
  varying float vPhase;
  varying float vColorType;
  
  uniform float uTime;
  uniform vec3 uColorSilver;
  uniform vec3 uColorPink;
  uniform vec3 uColorGold;
  uniform vec3 uColorWhite;
  
  void main() {
    vec2 center = gl_PointCoord - vec2(0.5);
    float dist = length(center);
    if (dist > 0.5) discard;
    
    // Soft glowy edges
    float strength = 1.0 - (dist * 2.0);
    strength = pow(strength, 2.5);

    // Color Selection based on Attribute
    vec3 baseColor;
    float type = floor(vColorType + 0.5);
    
    if (type < 0.5) {
        baseColor = uColorPink; 
    } else if (type < 1.5) {
        baseColor = uColorGold;
    } else if (type < 2.5) {
        baseColor = uColorSilver;
    } else {
        baseColor = uColorWhite;
    }

    float sparkle = sin(uTime * 4.0 + vPhase * 20.0);
    float brightness = smoothstep(0.8, 1.0, sparkle);
    vec3 finalColor = mix(baseColor, vec3(1.0), brightness * 0.6);
    float alpha = 0.8 + 0.2 * sparkle;

    gl_FragColor = vec4(finalColor, strength * alpha);
  }
`;
