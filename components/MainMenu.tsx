import React, { useState, useEffect } from 'react';
import { Topic, CustomContent } from '../types';
import { Brain, Bot, Terminal, Laptop, Pickaxe, FileUp, Sparkles, Command } from 'lucide-react';

interface MainMenuProps {
  onSelectTopic: (topic: Topic, customContent?: CustomContent) => void;
}

const SPLASH_TEXTS = [
  "Powered by Gemini!",
  "100% Pure Logic!",
  "Don't dig straight down!",
  "Creeper? Aww man!",
  "Blocks, blocks, blocks!",
  "Hello World!",
  "Grade 1-6 Approved!",
  "Press Start!",
  "Now with AI!",
  "Mining for Knowledge!"
];

// Authentic Minecraft Block Color Palettes
const BLOCK_THEMES = {
  redstone: {
    face: '#9B110E', // Deep Red
    light: '#FF3333', // Bright Red Highlight
    dark: '#5B0000',  // Dark Red Shadow
    iconColor: 'text-white'
  },
  diamond: {
    face: '#2CBAA8', // Teal
    light: '#A2FFF0', // Icy Blue Highlight
    dark: '#1A7569',  // Dark Teal Shadow
    iconColor: 'text-white'
  },
  emerald: {
    face: '#179C44', // Strong Green
    light: '#45FF80', // Bright Green Highlight
    dark: '#0D5E28',  // Dark Green Shadow
    iconColor: 'text-white'
  },
  lapis: {
    face: '#2E4596', // Deep Blue
    light: '#6C85E0', // Periwinkle Highlight
    dark: '#1B2652',  // Navy Shadow
    iconColor: 'text-white'
  },
  gold: {
    face: '#F8D335', // Gold Yellow
    light: '#FFEE80', // Pale Yellow Highlight
    dark: '#B69208',  // Brownish Gold Shadow
    iconColor: 'text-[#3f3f3f]' // Dark text for contrast on gold
  },
  command: {
    face: '#B66940', // Orange/Brown
    light: '#E39B76', // Peach Highlight
    dark: '#754126',  // Dark Brown Shadow
    iconColor: 'text-white'
  }
};

// Minecraft-themed topic data
const topics = [
  { 
    id: Topic.ML, 
    label: "Machine Learning", 
    icon: <Brain size={48} className="drop-shadow-md" />, 
    theme: BLOCK_THEMES.redstone,
    desc: "Train the brain!" 
  },
  { 
    id: Topic.AI, 
    label: "Artificial Intel", 
    icon: <Bot size={48} className="drop-shadow-md" />, 
    theme: BLOCK_THEMES.diamond, // Upgraded to Diamond for AI
    desc: "Smart systems" 
  },
  { 
    id: Topic.SCRATCH, 
    label: "Scratch Code", 
    icon: <Command size={48} className="drop-shadow-md" />, 
    theme: BLOCK_THEMES.emerald,
    desc: "Build blocks" 
  },
  { 
    id: Topic.SCRATCHJR, 
    label: "Scratch Junior", 
    icon: <Laptop size={48} className="drop-shadow-md" />, 
    theme: BLOCK_THEMES.lapis,
    desc: "Beginner steps" 
  },
  { 
    id: Topic.ALGO, 
    label: "Algorithms", 
    icon: <Terminal size={48} className="drop-shadow-md" />, 
    theme: BLOCK_THEMES.gold,
    desc: "Logic puzzles" 
  },
];

const MainMenu: React.FC<MainMenuProps> = ({ onSelectTopic }) => {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [splash, setSplash] = useState("");

  useEffect(() => {
    setSplash(SPLASH_TEXTS[Math.floor(Math.random() * SPLASH_TEXTS.length)]);
  }, []);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      if (base64) {
        onSelectTopic(Topic.CUSTOM, {
          data: base64,
          mimeType: file.type
        });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] font-minecraft relative">
      
      {/* Main Title Section */}
      <div className="relative mb-16 text-center z-20">
         <div className="relative inline-block">
            <h1 className="text-6xl md:text-8xl font-bold text-[#b6b6b6] drop-shadow-[6px_6px_0_#3f3f3f] tracking-tighter transform -skew-x-6">
              AInfinite
            </h1>
            <h1 className="text-5xl md:text-7xl font-bold text-[#b6b6b6] drop-shadow-[6px_6px_0_#3f3f3f] tracking-tighter transform -skew-x-6 -mt-4 md:-mt-8 ml-12">
              Blocky Portal
            </h1>
            
            {/* Yellow Splash Text */}
            <div className="absolute -top-4 -right-16 md:-right-32 rotate-[-20deg] animate-bounce-short z-30 pointer-events-none w-64">
                <span className="text-mc-gold text-2xl md:text-4xl font-bold drop-shadow-[2px_2px_0_#3f3f3f] whitespace-nowrap">
                  {splash}
                </span>
            </div>
         </div>
      </div>

      {/* "Select World" Container */}
      <div className="w-full max-w-5xl bg-black/60 border-[4px] border-[#a0a0a0] p-1 relative backdrop-blur-sm shadow-2xl">
         {/* Inner Border */}
         <div className="border-[4px] border-[#505050] bg-[#101010]/80 p-6 md:p-8">
            
            <div className="flex justify-between items-end mb-6 border-b-4 border-[#555] pb-2">
                <h2 className="text-3xl text-[#e0e0e0] drop-shadow-md">Select World</h2>
                <span className="text-[#aaaaaa] text-xl">Game Mode: Survival</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {topics.map((t) => (
                <button
                  key={t.id}
                  onClick={() => onSelectTopic(t.id)}
                  className="group relative h-48 w-full transition-all duration-100 active:scale-[0.98] active:translate-y-1"
                >
                  {/* CSS 3D Block Effect - Hardcoded Colors for Authenticity */}
                  <div 
                    className="w-full h-full flex flex-col items-center justify-center relative shadow-mc-block"
                    style={{
                        backgroundColor: t.theme.face,
                        borderTop: `8px solid ${t.theme.light}`,
                        borderLeft: `8px solid ${t.theme.light}`,
                        borderBottom: `8px solid ${t.theme.dark}`,
                        borderRight: `8px solid ${t.theme.dark}`,
                    }}
                  >
                      {/* Hover Effect Border */}
                      <div className="absolute inset-0 border-4 border-white opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-75"></div>

                      <div className={`transform group-hover:scale-110 transition-transform duration-200 ${t.theme.iconColor}`}>
                        {t.icon}
                      </div>
                      
                      <div className="mt-3 bg-black/30 px-3 py-1 backdrop-blur-sm border-2 border-black/10">
                        <span className={`text-2xl font-bold drop-shadow-md tracking-wide ${t.theme.iconColor}`}>
                            {t.label}
                        </span>
                      </div>
                  </div>
                  
                  {/* Description Tooltip styling */}
                  <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-[#101010] border-2 border-white px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-10 whitespace-nowrap shadow-xl">
                      <span className="text-mc-gold text-lg">{t.desc}</span>
                  </div>
                </button>
              ))}

              {/* Custom Upload "Command Block" */}
              <button
                  onClick={() => fileInputRef.current?.click()}
                  className="group relative h-48 w-full transition-all duration-100 active:scale-[0.98] active:translate-y-1"
              >
                  <input 
                      type="file" 
                      ref={fileInputRef}
                      onChange={handleFileUpload}
                      accept="image/*,application/pdf"
                      className="hidden"
                  />
                  
                  <div 
                    className="w-full h-full flex flex-col items-center justify-center relative shadow-mc-block"
                    style={{
                        backgroundColor: BLOCK_THEMES.command.face,
                        borderTop: `8px solid ${BLOCK_THEMES.command.light}`,
                        borderLeft: `8px solid ${BLOCK_THEMES.command.light}`,
                        borderBottom: `8px solid ${BLOCK_THEMES.command.dark}`,
                        borderRight: `8px solid ${BLOCK_THEMES.command.dark}`,
                    }}
                  >
                      {/* Hover Effect Border */}
                      <div className="absolute inset-0 border-4 border-white opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-75"></div>

                      <div className="transform group-hover:scale-110 transition-transform duration-200 animate-pulse-fast text-white">
                        <FileUp size={48} className="drop-shadow-md" />
                      </div>
                      
                      <div className="mt-3 bg-black/30 px-3 py-1 backdrop-blur-sm border-2 border-black/10">
                        <span className="text-2xl text-white font-bold drop-shadow-md tracking-wide">CUSTOM MAP</span>
                      </div>
                  </div>
                  
                  <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-[#101010] border-2 border-white px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-10 whitespace-nowrap shadow-xl">
                      <span className="text-[#bfa093] text-lg">Import File...</span>
                  </div>
              </button>
            </div>
         </div>
      </div>

      {/* Footer Version Text */}
      <div className="absolute bottom-2 right-4 text-[#aaaaaa] text-xl drop-shadow-md z-0 hidden md:block">
        Minecraft Education Edition v1.21
      </div>
      <div className="absolute bottom-2 left-4 text-[#aaaaaa] text-xl drop-shadow-md z-0 hidden md:block">
        Copyright Mojang AB (Fan Made)
      </div>

    </div>
  );
};

export default MainMenu;