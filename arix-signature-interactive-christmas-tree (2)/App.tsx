
import React, { useState } from 'react';
import Experience from './components/Experience';
import UI from './components/UI';
import { TreeState } from './types';

const App: React.FC = () => {
  const [treeState, setTreeState] = useState<TreeState>(TreeState.TREE_SHAPE);

  const toggleState = () => {
    setTreeState((prev) => 
      prev === TreeState.TREE_SHAPE ? TreeState.SCATTERED : TreeState.TREE_SHAPE
    );
  };

  return (
    <div className="relative w-full h-screen bg-gradient-to-b from-[#590D2E] to-[#2E0514] overflow-hidden">
      <UI state={treeState} onToggle={toggleState} />
      <div className="absolute inset-0 z-0">
        <Experience state={treeState} />
      </div>
    </div>
  );
};

export default App;