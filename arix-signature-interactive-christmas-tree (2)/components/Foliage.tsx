
import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { foliageVertexShader, foliageFragmentShader } from '../shaders/foliageShader';
import { CONFIG, COLORS } from '../constants';
import { TreeState } from '../types';

interface FoliageProps {
  state: TreeState;
  handPos: React.MutableRefObject<THREE.Vector3>;
  hasHand: React.MutableRefObject<boolean>;
  repulsionConfig: { strength: number; radius: number };
}

const Foliage: React.FC<FoliageProps> = ({ state, handPos, hasHand, repulsionConfig }) => {
  const meshRef = useRef<THREE.Points>(null);
  const shaderRef = useRef<THREE.ShaderMaterial>(null);
  const { viewport } = useThree();

  // Generate Geometry Data
  const { positionsTree, positionsScatter, randoms, colorVariants } = useMemo(() => {
    const count = CONFIG.particleCount;
    const pTree = new Float32Array(count * 3);
    const pScatter = new Float32Array(count * 3);
    const rands = new Float32Array(count);
    const variants = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // 1. Scatter Positions (Random Sphere Distribution)
      const r = 15 + Math.random() * 15;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      
      const xS = r * Math.sin(phi) * Math.cos(theta);
      const yS = r * Math.sin(phi) * Math.sin(theta);
      const zS = r * Math.cos(phi);
      
      pScatter[i * 3] = xS;
      pScatter[i * 3 + 1] = yS;
      pScatter[i * 3 + 2] = zS;

      // 2. Tree Positions (Spiral Cone)
      const hNorm = Math.random(); 
      const h = Math.pow(hNorm, 0.8) * CONFIG.treeHeight; 
      const currentRadius = (1 - h / CONFIG.treeHeight) * CONFIG.treeRadius;
      
      const spin = h * 3.0 + Math.random() * Math.PI * 2;
      const volumeR = currentRadius * Math.sqrt(Math.random()); 

      const xT = Math.cos(spin) * volumeR;
      const yT = h - CONFIG.treeHeight / 2; // Center vertically
      const zT = Math.sin(spin) * volumeR;

      pTree[i * 3] = xT;
      pTree[i * 3 + 1] = yT;
      pTree[i * 3 + 2] = zT;

      rands[i] = Math.random();

      // 4. Color Variant (0 = Standard, 1 = Hot Pink, 2 = White)
      const variantRand = Math.random();
      if (variantRand < 0.45) {
        variants[i] = 1.0; // Hot Pink (45%)
      } else if (variantRand < 0.55) {
        variants[i] = 2.0; // White (10%)
      } else {
        variants[i] = 0.0; // Standard Mix / Light Pink (45%)
      }
    }

    return {
      positionsTree: pTree,
      positionsScatter: pScatter,
      randoms: rands,
      colorVariants: variants
    };
  }, []);

  // Animation Loop
  useFrame((stateThree, delta) => {
    if (shaderRef.current) {
      shaderRef.current.uniforms.uTime.value = stateThree.clock.elapsedTime;
      
      const targetProgress = state === TreeState.TREE_SHAPE ? 1.0 : 0.0;
      shaderRef.current.uniforms.uProgress.value = THREE.MathUtils.lerp(
        shaderRef.current.uniforms.uProgress.value,
        targetProgress,
        delta * 2.0 
      );

      // Hand Interaction
      shaderRef.current.uniforms.uHandPosition.value.copy(handPos.current);
      shaderRef.current.uniforms.uHasHand.value = hasHand.current ? 1.0 : 0.0;
      shaderRef.current.uniforms.uRepulsionStrength.value = repulsionConfig.strength;
      shaderRef.current.uniforms.uRepulsionRadius.value = repulsionConfig.radius;
    }
  });

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uProgress: { value: 0 },
    uColor1: { value: COLORS.primary },   // Pink
    uColor2: { value: COLORS.secondary }, // Magenta
    uColor3: { value: COLORS.white },     // White
    uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    // Interaction Uniforms
    uHandPosition: { value: new THREE.Vector3() },
    uRepulsionStrength: { value: 0 },
    uRepulsionRadius: { value: 0 },
    uHasHand: { value: 0.0 }
  }), []);

  return (
    <points ref={meshRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position" 
          count={positionsTree.length / 3}
          array={positionsTree}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aPositionTree"
          count={positionsTree.length / 3}
          array={positionsTree}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aPositionScatter"
          count={positionsScatter.length / 3}
          array={positionsScatter}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-aRandom"
          count={randoms.length}
          array={randoms}
          itemSize={1}
        />
        <bufferAttribute
          attach="attributes-aColorVariant"
          count={colorVariants.length}
          array={colorVariants}
          itemSize={1}
        />
      </bufferGeometry>
      <shaderMaterial
        ref={shaderRef}
        vertexShader={foliageVertexShader}
        fragmentShader={foliageFragmentShader}
        uniforms={uniforms}
        transparent={true}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};

export default Foliage;
