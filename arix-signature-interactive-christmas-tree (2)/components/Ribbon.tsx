
import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ribbonVertexShader, ribbonFragmentShader } from '../shaders/ribbonShader';
import { CONFIG, RIBBON_CONFIG, COLORS } from '../constants';
import { TreeState } from '../types';

interface RibbonProps {
  state: TreeState;
  handPos: React.MutableRefObject<THREE.Vector3>;
  hasHand: React.MutableRefObject<boolean>;
  repulsionConfig: { strength: number; radius: number };
}

const Ribbon: React.FC<RibbonProps> = ({ state, handPos, hasHand, repulsionConfig }) => {
  const meshRef = useRef<THREE.Points>(null);
  const shaderRef = useRef<THREE.ShaderMaterial>(null);

  const { positionsTree, positionsScatter, phases, sizes, colorTypes } = useMemo(() => {
    const count = RIBBON_CONFIG.particleCount;
    const pTree = new Float32Array(count * 3);
    const pScatter = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const sizes = new Float32Array(count);
    const types = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // --- Scatter Position (Random Cloud) ---
      const rS = 20 + Math.random() * 15;
      const thetaS = Math.random() * Math.PI * 2;
      const phiS = Math.acos(2 * Math.random() - 1);
      pScatter[i * 3] = rS * Math.sin(phiS) * Math.cos(thetaS);
      pScatter[i * 3 + 1] = rS * Math.sin(phiS) * Math.sin(thetaS);
      pScatter[i * 3 + 2] = rS * Math.cos(phiS);

      // --- Tree Position (Spiral Ribbon) ---
      const t = i / count; // 0 to 1 linear
      
      // Calculate Spiral Base
      const hBase = t * CONFIG.treeHeight - (CONFIG.treeHeight / 2);
      const angle = t * Math.PI * 2 * RIBBON_CONFIG.loops;
      const coneRadius = (1 - t) * CONFIG.treeRadius;
      
      const widthSpread = (Math.random() - 0.5 + (Math.random() - 0.5)) * RIBBON_CONFIG.width; 
      const h = hBase + widthSpread;

      const thickness = (Math.random() - 0.5) * 1.5; 
      const r = coneRadius + RIBBON_CONFIG.radiusOffset + thickness;

      pTree[i * 3] = Math.cos(angle) * r;
      pTree[i * 3 + 1] = h;
      pTree[i * 3 + 2] = Math.sin(angle) * r;

      // --- Attributes ---
      phases[i] = Math.random() * Math.PI * 2;
      
      const sizeRand = Math.random();
      sizes[i] = (20.0 + sizeRand * 60.0) * (sizeRand > 0.9 ? 1.5 : 1.0);

      // --- Color Type Distribution ---
      const typeRand = Math.random();
      if (typeRand < 0.65) types[i] = 2.0; // 65% Silver
      else if (typeRand < 0.90) types[i] = 1.0; // 25% Gold
      else if (typeRand < 0.95) types[i] = 0.0; // 5% Pink accents
      else types[i] = 3.0; // 5% White accents
    }

    return {
      positionsTree: pTree,
      positionsScatter: pScatter,
      phases,
      sizes,
      colorTypes: types
    };
  }, []);

  useFrame((stateThree, delta) => {
    if (shaderRef.current) {
      shaderRef.current.uniforms.uTime.value = stateThree.clock.elapsedTime;
      const targetProgress = state === TreeState.TREE_SHAPE ? 1.0 : 0.0;
      shaderRef.current.uniforms.uProgress.value = THREE.MathUtils.lerp(
        shaderRef.current.uniforms.uProgress.value,
        targetProgress,
        delta * 1.0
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
    uColorSilver: { value: COLORS.accent },
    uColorPink: { value: COLORS.secondary },
    uColorGold: { value: COLORS.gold },
    uColorWhite: { value: COLORS.white },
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
          attach="attributes-aPhase"
          count={phases.length}
          array={phases}
          itemSize={1}
        />
         <bufferAttribute
          attach="attributes-aSize"
          count={sizes.length}
          array={sizes}
          itemSize={1}
        />
        <bufferAttribute
          attach="attributes-aColorType"
          count={colorTypes.length}
          array={colorTypes}
          itemSize={1}
        />
      </bufferGeometry>
      <shaderMaterial
        ref={shaderRef}
        vertexShader={ribbonVertexShader}
        fragmentShader={ribbonFragmentShader}
        uniforms={uniforms}
        transparent={true}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};

export default Ribbon;
