import React, { useMemo, useRef, useState, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CONFIG, COLORS } from '../constants';
import { TreeState } from '../types';

interface OrnamentsProps {
  state: TreeState;
}

const Ornaments: React.FC<OrnamentsProps> = ({ state }) => {
  const baubleRef = useRef<THREE.InstancedMesh>(null);
  const goldStarRef = useRef<THREE.InstancedMesh>(null);
  const pinkStarRef = useRef<THREE.InstancedMesh>(null);
  const [targetMix, setTargetMix] = useState(0);

  // Configuration
  const COUNTS = {
    baubles: 60,
    goldStars: 60,
    pinkStars: 60
  };

  // Helper to generate dual positions
  const generateInstances = (count: number, type: 'heavy' | 'light') => {
    const tempDummy = new THREE.Object3D();
    return new Array(count).fill(0).map((_, i) => {
      // Scatter Position
      const rS = 12 + Math.random() * 12; // Radius 12-24
      const thetaS = Math.random() * Math.PI * 2;
      const phiS = Math.acos(2 * Math.random() - 1);
      const posS = new THREE.Vector3(
        rS * Math.sin(phiS) * Math.cos(thetaS),
        rS * Math.sin(phiS) * Math.sin(thetaS),
        rS * Math.cos(phiS)
      );

      // Tree Position
      const hNorm = Math.random();
      // Distribute along height, slight bias to bottom
      const h = (Math.pow(hNorm, 0.9) * (CONFIG.treeHeight - 1)) - (CONFIG.treeHeight / 2) + 0.5;
      const absoluteH = h + CONFIG.treeHeight / 2;
      const radiusAtH = ((1 - absoluteH / CONFIG.treeHeight) * CONFIG.treeRadius);
      
      // Offset from surface: Baubles inside/on surface, Stars slightly hovering
      const rOffset = type === 'light' ? 0.4 : -0.2;
      const radiusFinal = Math.max(0.1, radiusAtH + rOffset);

      const angle = h * 4.0 + (i * 137.5) * (Math.PI / 180);
      const posT = new THREE.Vector3(
        Math.cos(angle) * radiusFinal,
        h,
        Math.sin(angle) * radiusFinal
      );

      // Scale
      const baseScale = type === 'heavy' ? 0.4 : 0.2;
      const scale = baseScale + Math.random() * (type === 'heavy' ? 0.3 : 0.2);

      // Physics properties
      const weight = type === 'heavy' ? 1.0 : 0.2; // 1.0 = heavy/static, 0.2 = light/floaty

      return { posS, posT, scale, phase: Math.random() * Math.PI * 2, weight };
    });
  };

  const { dummy, baubles, goldStars, pinkStars } = useMemo(() => {
    const dummy = new THREE.Object3D();
    const baubles = generateInstances(COUNTS.baubles, 'heavy');
    const goldStars = generateInstances(COUNTS.goldStars, 'light');
    const pinkStars = generateInstances(COUNTS.pinkStars, 'light');
    return { dummy, baubles, goldStars, pinkStars };
  }, []);

  useLayoutEffect(() => {
    setTargetMix(state === TreeState.TREE_SHAPE ? 1 : 0);
  }, [state]);

  const currentMix = useRef(0);

  useFrame((stateThree, delta) => {
    // Smooth mix transition
    currentMix.current = THREE.MathUtils.lerp(currentMix.current, targetMix, delta * 1.5);
    const t = stateThree.clock.elapsedTime;
    const isScattered = currentMix.current < 0.5;

    // Helper to update a mesh
    const updateMesh = (
      ref: React.RefObject<THREE.InstancedMesh>, 
      data: typeof baubles
    ) => {
      if (!ref.current) return;
      
      data.forEach((item, i) => {
        // Interpolate Position
        const x = THREE.MathUtils.lerp(item.posS.x, item.posT.x, currentMix.current);
        const y = THREE.MathUtils.lerp(item.posS.y, item.posT.y, currentMix.current);
        const z = THREE.MathUtils.lerp(item.posS.z, item.posT.z, currentMix.current);

        // Physics: Floating
        // Heavier items float less. Scattered items float more.
        const floatAmp = (isScattered ? 0.8 : 0.1) * (1.2 - item.weight); 
        const floatSpeed = (isScattered ? 0.6 : 1.5) * (1.5 - item.weight);

        const floatY = Math.sin(t * floatSpeed + item.phase) * floatAmp;

        dummy.position.set(x, y + floatY, z);
        dummy.scale.setScalar(item.scale);

        // Rotation
        // Stars spin faster
        const rotSpeed = item.weight < 0.5 ? 2.0 : 0.5;
        dummy.rotation.set(
          t * 0.2 * rotSpeed + item.phase,
          t * 0.3 * rotSpeed,
          0
        );

        dummy.updateMatrix();
        ref.current!.setMatrixAt(i, dummy.matrix);
      });
      ref.current.instanceMatrix.needsUpdate = true;
    };

    updateMesh(baubleRef, baubles);
    updateMesh(goldStarRef, goldStars);
    updateMesh(pinkStarRef, pinkStars);
  });

  return (
    <group>
      {/* 1. Silver Baubles - Heavy, Reflective, No Glow */}
      <instancedMesh
        ref={baubleRef}
        args={[undefined, undefined, COUNTS.baubles]}
        castShadow
        receiveShadow
      >
        <sphereGeometry args={[1, 32, 32]} />
        <meshPhysicalMaterial
          color={COLORS.accent} // Silver
          roughness={0.15}
          metalness={1.0}
          clearcoat={1.0}
          clearcoatRoughness={0.1}
        />
      </instancedMesh>

      {/* 2. Gold Stars - Light, Glowing */}
      <instancedMesh
        ref={goldStarRef}
        args={[undefined, undefined, COUNTS.goldStars]}
      >
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color={COLORS.gold}
          emissive={COLORS.gold}
          emissiveIntensity={2.0}
          toneMapped={false}
        />
      </instancedMesh>

      {/* 3. Pink Stars - Light, Glowing */}
      <instancedMesh
        ref={pinkStarRef}
        args={[undefined, undefined, COUNTS.pinkStars]}
      >
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color={COLORS.secondary} // Hot Pink
          emissive={COLORS.secondary}
          emissiveIntensity={3.0} // Extra glow for pink
          toneMapped={false}
        />
      </instancedMesh>
    </group>
  );
};

export default Ornaments;