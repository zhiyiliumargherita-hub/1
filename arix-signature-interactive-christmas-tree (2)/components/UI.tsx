
import React from 'react';
import { TreeState } from '../types';

interface UIProps {
  state: TreeState;
  onToggle: () => void;
}

const UI: React.FC<UIProps> = ({ state, onToggle }) => {
  const isTree = state === TreeState.TREE_SHAPE;

  return (
    <main className="absolute inset-0 pointer-events-none flex flex-col justify-end p-8 z-10">
      {/* Bottom Controls */}
      <div className="flex flex-col items-center justify-end pb-8">
        <div className="pointer-events-auto group relative">
          <div className="absolute -inset-1 bg-gradient-to-r from-pink-600 to-purple-600 rounded-full blur opacity-40 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>
          <button
            onClick={onToggle}
            className="relative px-8 py-4 bg-pink-900/40 backdrop-blur-md border border-pink-500/30 rounded-full text-white font-serif tracking-widest uppercase transition-all duration-500 hover:bg-pink-800/60 hover:scale-105 active:scale-95"
          >
            <span className="relative z-10 drop-shadow-md">
              {isTree ? 'Scatter Magic' : 'Assemble Tree'}
            </span>
          </button>
        </div>
        
        <p className="font-sans text-[10px] text-pink-300/40 mt-6 tracking-wider">
          INTERACTIVE 3D EXPERIENCE • EST 2024
        </p>
      </div>
      
      {/* Decorative Borders */}
      <div className="absolute top-8 right-8 w-32 h-32 border-t border-r border-pink-500/20 rounded-tr-3xl pointer-events-none" />
      <div className="absolute bottom-8 left-8 w-32 h-32 border-b border-l border-pink-500/20 rounded-bl-3xl pointer-events-none" />
    </main>
  );
};

export default UI;
