
import React, { useMemo, useRef, useState, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CONFIG, COLORS } from '../constants';
import { TreeState } from '../types';

interface TreeTopperProps {
  state: TreeState;
}

const TreeTopper: React.FC<TreeTopperProps> = ({ state }) => {
  const meshRef = useRef<THREE.Group>(null);
  const [targetState, setTargetState] = useState(0); // 0 = scatter, 1 = tree

  // Generate Star Shape
  const starGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    const points = 5;
    const outerRadius = 1.2;
    const innerRadius = 0.5; // Sharper star
    
    for (let i = 0; i < points * 2; i++) {
        const angle = (i * Math.PI) / points - Math.PI / 2;
        const radius = i % 2 === 0 ? outerRadius : innerRadius;
        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;
        if (i === 0) shape.moveTo(x, y);
        else shape.lineTo(x, y);
    }
    shape.closePath();

    const extrudeSettings = {
      depth: 0.3,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.1,
      bevelThickness: 0.1
    };

    return new THREE.ExtrudeGeometry(shape, extrudeSettings);
  }, []);

  // Positions
  const positions = useMemo(() => {
    const treePos = new THREE.Vector3(0, CONFIG.treeHeight / 2 + 0.8, 0);
    const scatterPos = new THREE.Vector3(
        (Math.random() - 0.5) * 10,
        15,
        (Math.random() - 0.5) * 10
    );
    return { treePos, scatterPos };
  }, []);

  useLayoutEffect(() => {
    setTargetState(state === TreeState.TREE_SHAPE ? 1 : 0);
  }, [state]);

  const currentMix = useRef(0);

  useFrame((stateThree, delta) => {
    if (!meshRef.current) return;

    currentMix.current = THREE.MathUtils.lerp(currentMix.current, targetState, delta * 2.5);

    const pos = new THREE.Vector3().lerpVectors(
        positions.scatterPos, 
        positions.treePos, 
        currentMix.current
    );

    meshRef.current.position.copy(pos);
    meshRef.current.rotation.y += delta * 0.8;
    
    // Bobbing
    meshRef.current.position.y += Math.sin(stateThree.clock.elapsedTime * 2) * 0.05;
  });

  return (
    <group ref={meshRef}>
        {/* Main Star Body - Pale Pink Glowing */}
        <mesh geometry={starGeometry}>
            <meshStandardMaterial 
                color={COLORS.primary} // Pale Pink
                emissive={COLORS.primary} // Emit Pale Pink
                emissiveIntensity={5.0} // High glow intensity
                toneMapped={false}
                roughness={0.1}
            />
        </mesh>
        {/* Inner Star - White/Very Pale Pink Core for blinding center */}
        <mesh position={[0, 0, 0.15]} scale={0.4}>
            <octahedronGeometry args={[1, 0]} />
            <meshBasicMaterial color={COLORS.white} />
        </mesh>
        
        {/* Point Light for casting pink light onto the tree tip - Illuminates the tree */}
        <pointLight color={COLORS.primary} intensity={8} distance={10} decay={2} />
    </group>
  );
};

export default TreeTopper;
