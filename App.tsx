import React, { useState } from 'react';
import MainMenu from './components/MainMenu';
import QuizGame from './components/QuizGame';
import { Topic, CustomContent } from './types';

// Minecraft Style Error Overlay
const ApiKeyOverlay = () => {
  return (
    <div className="fixed inset-0 bg-[#000000]/80 flex items-center justify-center p-4 z-50">
      <div className="bg-mc-panel border-4 border-black p-2 max-w-md w-full shadow-2xl">
        <div className="border-4 border-[#555555] p-6 text-center bg-mc-panel">
            <h2 className="text-3xl font-bold text-[#3f3f3f] mb-4 font-minecraft uppercase">Connection Lost</h2>
            <p className="text-[#3f3f3f] text-xl mb-6 font-minecraft">
              Error: <span className="text-mc-redstone">API_KEY_MISSING</span>
            </p>
            <div className="bg-black/10 p-4 border-2 border-[#777] inset-shadow">
                 Please configure the environment variable.
            </div>
        </div>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);
  const [customContent, setCustomContent] = useState<CustomContent | undefined>(undefined);
  const apiKey = import.meta.env.VITE_API_KEY;

  if (!apiKey) {
    return <ApiKeyOverlay />;
  }

  const handleSelectTopic = (topic: Topic, content?: CustomContent) => {
    setCustomContent(content);
    setSelectedTopic(topic);
  };

  const handleBackToMenu = () => {
    setSelectedTopic(null);
    setCustomContent(undefined);
  };

  return (
    <div className="min-h-screen bg-mc-bg text-white font-minecraft overflow-x-hidden">
       {/* Deepslate Texture Background */}
       <div className="fixed inset-0 bg-dirt-pattern opacity-100 pointer-events-none"></div>
       {/* Vignette */}
       <div className="fixed inset-0 pointer-events-none shadow-[inset_0_0_100px_rgba(0,0,0,0.9)]"></div>

      <div className="relative z-10 container mx-auto px-4 py-6 md:py-10">
        {selectedTopic ? (
          <QuizGame 
            topic={selectedTopic} 
            customContent={customContent}
            onBackToMenu={handleBackToMenu} 
          />
        ) : (
          <MainMenu onSelectTopic={handleSelectTopic} />
        )}
      </div>
    </div>
  );
};

export default App;