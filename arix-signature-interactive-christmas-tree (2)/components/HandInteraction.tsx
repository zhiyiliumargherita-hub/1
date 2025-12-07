
import React, { useEffect, useRef } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';

interface HandInteractionProps {
  onToggleState: () => void;
  handPosRef: React.MutableRefObject<THREE.Vector3>;
  hasHandRef: React.MutableRefObject<boolean>;
  isPinchingRef: React.MutableRefObject<boolean>;
}

const HandInteraction: React.FC<HandInteractionProps> = ({ 
  onToggleState, 
  handPosRef, 
  hasHandRef,
  isPinchingRef
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { viewport } = useThree();
  const lastFistTrigger = useRef<number>(0);
  const COOLDOWN_MS = 1500;

  useEffect(() => {
    let handLandmarker: HandLandmarker | null = null;
    let animationFrameId: number;

    const setup = async () => {
      // 1. Initialize Vision Task
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
      );
      
      handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
          delegate: "GPU"
        },
        runningMode: "VIDEO",
        numHands: 1
      });

      // 2. Setup Webcam
      if (videoRef.current) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
              width: 320, 
              height: 240,
              facingMode: "user" 
            } 
          });
          videoRef.current.srcObject = stream;
          videoRef.current.addEventListener('loadeddata', predict);
        } catch (err) {
          console.error("Camera access denied or failed", err);
        }
      }
    };

    const predict = async () => {
      if (!handLandmarker || !videoRef.current || !canvasRef.current) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (video.videoWidth > 0 && video.videoHeight > 0) {
        // Prepare Canvas for Skeleton Drawing
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        let startTimeMs = performance.now();
        const results = handLandmarker.detectForVideo(video, startTimeMs);

        if (results.landmarks && results.landmarks.length > 0) {
          const landmarks = results.landmarks[0]; // First hand
          hasHandRef.current = true;
          
          // --- 1. Draw Skeleton ---
          drawSkeleton(ctx, landmarks, canvas.width, canvas.height);

          // --- 2. Update 3D Hand Position (Hover) ---
          // Use Index Finger Tip (8) or Palm Center (9)
          const indexTip = landmarks[8];
          
          // Map Normalized (0-1) to 3D Viewport
          // Video x is mirrored usually, let's flip x
          const x3d = -(indexTip.x - 0.5) * viewport.width; 
          const y3d = -(indexTip.y - 0.5) * viewport.height;
          // Z depth? approximate
          handPosRef.current.set(x3d, y3d, 5.0); // Z=5 is in front of tree

          // --- 3. Gesture: Pinch (Rotation Control) ---
          const thumbTip = landmarks[4];
          const distPinch = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y);
          const isPinching = distPinch < 0.05;
          isPinchingRef.current = isPinching;
          
          if (isPinching) {
             // Visual indicator for pinch
             ctx.beginPath();
             ctx.arc(thumbTip.x * canvas.width, thumbTip.y * canvas.height, 10, 0, 2 * Math.PI);
             ctx.fillStyle = "#FF007F";
             ctx.fill();
          }

          // --- 4. Gesture: Fist (Explosion/Toggle) ---
          if (isFist(landmarks) && !isPinching) {
             const now = performance.now();
             if (now - lastFistTrigger.current > COOLDOWN_MS) {
                lastFistTrigger.current = now;
                onToggleState();
                
                // Visual feedback
                ctx.fillStyle = "white";
                ctx.globalAlpha = 0.5;
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.globalAlpha = 1.0;
             }
          }

        } else {
          hasHandRef.current = false;
        }
      }

      animationFrameId = requestAnimationFrame(predict);
    };

    setup();

    return () => {
      cancelAnimationFrame(animationFrameId);
      if (handLandmarker) handLandmarker.close();
      if (videoRef.current && videoRef.current.srcObject) {
         (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
      }
    };
  }, [onToggleState, viewport]);

  return (
    <>
      {/* Hidden Video Feed */}
      <video 
        ref={videoRef} 
        autoPlay 
        playsInline
        style={{ display: 'none' }}
      />
      {/* Visible Skeleton Overlay - Bottom Right */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          bottom: '20px',
          right: '20px',
          width: '200px',
          height: '150px',
          borderRadius: '12px',
          backgroundColor: 'rgba(0,0,0,0.5)',
          zIndex: 50,
          transform: 'scaleX(-1)' // Mirror effect
        }}
      />
    </>
  );
};

// Helper: Check if hand is in a fist
function isFist(landmarks: any[]) {
    // Check if fingertips are below PIP joints (or closer to wrist)
    // Simple heuristic: Distance of fingertips (8,12,16,20) to wrist(0) is small
    const wrist = landmarks[0];
    const tips = [8, 12, 16, 20];
    let foldedCount = 0;
    
    tips.forEach(idx => {
        const tip = landmarks[idx];
        const pip = landmarks[idx - 2]; // PIP joint
        // If tip is below PIP (relative to wrist up), rough check using distance
        const distTip = Math.hypot(tip.x - wrist.x, tip.y - wrist.y);
        const distPip = Math.hypot(pip.x - wrist.x, pip.y - wrist.y);
        
        if (distTip < distPip) foldedCount++;
    });

    return foldedCount >= 3; // 3 or 4 fingers folded
}

// Helper: Draw Skeleton
function drawSkeleton(ctx: CanvasRenderingContext2D, landmarks: any[], w: number, h: number) {
    ctx.strokeStyle = '#FFD1DC';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const connections = HandLandmarker.HAND_CONNECTIONS;
    for (const connector of connections) {
        const start = landmarks[connector.start];
        const end = landmarks[connector.end];
        ctx.beginPath();
        ctx.moveTo(start.x * w, start.y * h);
        ctx.lineTo(end.x * w, end.y * h);
        ctx.stroke();
    }

    // Draw joints
    ctx.fillStyle = '#FF007F';
    for (const lm of landmarks) {
        ctx.beginPath();
        ctx.arc(lm.x * w, lm.y * h, 4, 0, 2 * Math.PI);
        ctx.fill();
    }
}

export default HandInteraction;
