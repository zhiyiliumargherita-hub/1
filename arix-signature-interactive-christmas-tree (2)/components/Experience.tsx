
import React, { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, PerspectiveCamera, ContactShadows, Stars } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import * as THREE from 'three';
import { Leva, useControls } from 'leva';

import Foliage from './Foliage';
import Ribbon from './Ribbon';
import TreeTopper from './TreeTopper';
import HandInteraction from './HandInteraction';
import { TreeState } from '../types';
import { COLORS } from '../constants';

interface ExperienceProps {
  state: TreeState;
  onToggleState: () => void;
}

// Scene Wrapper to access useFrame for global rotation logic
const SceneContent: React.FC<{ 
  state: TreeState; 
  handPos: React.MutableRefObject<THREE.Vector3>;
  hasHand: React.MutableRefObject<boolean>;
  isPinching: React.MutableRefObject<boolean>;
  repulsionConfig: any;
}> = ({ state, handPos, hasHand, isPinching, repulsionConfig }) => {
    const groupRef = useRef<THREE.Group>(null);
    const orbitRef = useRef<any>(null);

    useFrame((stateThree, delta) => {
        if (!groupRef.current) return;

        // --- Rotation Logic ---
        if (isPinching.current && hasHand.current) {
             // If pinching, use hand movement to rotate (simple X mapping)
             // Map hand X position (-10 to 10 approx) to rotation
             const targetY = (handPos.current.x / 5) * Math.PI;
             // Smooth lerp
             groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetY, delta * 5);
             
             // Disable auto rotate on controls when pinching
             if(orbitRef.current) orbitRef.current.autoRotate = false;
        } else {
             // Default auto-rotation behavior handled by OrbitControls or here
             if(orbitRef.current) orbitRef.current.autoRotate = state === TreeState.TREE_SHAPE;
        }
    });

    return (
        <>
            <group ref={groupRef} position={[0, -2, 0]}>
                <Suspense fallback={null}>
                  <Foliage state={state} handPos={handPos} hasHand={hasHand} repulsionConfig={repulsionConfig} />
                  <Ribbon state={state} handPos={handPos} hasHand={hasHand} repulsionConfig={repulsionConfig} />
                  <TreeTopper state={state} />
                </Suspense>
                
                <ContactShadows
                  resolution={1024}
                  scale={50}
                  blur={2}
                  opacity={0.5}
                  far={10}
                  color="#FF007F"
                />
            </group>

            <Orbit