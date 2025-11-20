
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Question, Topic, CustomContent } from '../types';
import { generateQuizQuestion, generateSpeech } from '../services/geminiService';
import Button from './Button';
import { Volume2, ArrowRight, Heart, Home, Loader2, Zap, Sword, Skull, StopCircle } from 'lucide-react';

interface QuizGameProps {
  topic: Topic;
  customContent?: CustomContent;
  onBackToMenu: () => void;
}

const QuizGame: React.FC<QuizGameProps> = ({ topic, customContent, onBackToMenu }) => {
  const [loading, setLoading] = useState(true);
  const [question, setQuestion] = useState<Question | null>(null);
  const [difficulty, setDifficulty] = useState(1);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [lives, setLives] = useState(3);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [feedbackVisible, setFeedbackVisible] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  
  // Audio State
  const [activeAudioKey, setActiveAudioKey] = useState<string | null>(null);
  const [isAudioLoading, setIsAudioLoading] = useState(false);

  // Audio Refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const currentSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const speechTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentAudioId = useRef(0); // Tracks the latest audio request to cancel stale ones
  
  // Caching Refs
  const audioCache = useRef<Map<string, AudioBuffer>>(new Map());
  const activeFetchPromises = useRef<Map<string, Promise<AudioBuffer>>>(new Map());

  // Prefetching Refs
  const nextQuestionRef = useRef<Question | null>(null);
  const isPrefetching = useRef(false);

  const getAudioContext = async (): Promise<AudioContext> => {
    if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      audioContextRef.current = new AudioContextClass();
    }
    const ctx = audioContextRef.current;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    return ctx;
  };

  // Helper to clean accidental congratulations from explanation text
  const cleanExplanation = useCallback((text: string) => {
    return text.replace(/^(Correct|Yes|You got it|Great job|That's right|Exactly)!?\.?\s*/i, "");
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAudio();
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
    };
  }, []);

  const stopAudio = useCallback(() => {
    // 1. Invalidate any pending async audio fetches
    currentAudioId.current++; 

    // 2. Stop currently playing source
    if (currentSourceRef.current) {
      try { currentSourceRef.current.stop(); } catch(e) {}
      currentSourceRef.current = null;
    }

    // 3. Clear pending explanation delays
    if (speechTimeoutRef.current) {
      clearTimeout(speechTimeoutRef.current);
      speechTimeoutRef.current = null;
    }

    // 4. Reset UI state
    setActiveAudioKey(null);
    setIsAudioLoading(false);
  }, []);

  const decodeAudio = (base64: string, ctx: AudioContext): AudioBuffer => {
    const cleanBase64 = base64.replace(/[\r\n\s]/g, '');
    const binaryString = atob(cleanBase64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    const int16Data = new Int16Array(bytes.buffer);
    const buffer = ctx.createBuffer(1, int16Data.length, 24000);
    const channelData = buffer.getChannelData(0);
    for (let i = 0; i < int16Data.length; i++) {
        channelData[i] = int16Data[i] / 32768.0;
    }
    return buffer;
  };

  // Robust Audio Loader with Caching & Deduplication
  const loadAudio = useCallback(async (text: string): Promise<AudioBuffer> => {
    // Check Cache first
    if (audioCache.current.has(text)) {
      return audioCache.current.get(text)!;
    }

    // Check if already fetching
    if (activeFetchPromises.current.has(text)) {
      return activeFetchPromises.current.get(text)!;
    }

    // Fetch new
    const promise = (async () => {
      try {
        const base64 = await generateSpeech(text);
        
        let ctx = audioContextRef.current;
        if (!ctx) {
             const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
             ctx = new AudioContextClass();
             audioContextRef.current = ctx;
        }
        
        const buffer = decodeAudio(base64, ctx);
        
        // Cache Management: Limit increased to 100 to hold full context of recent questions
        if (audioCache.current.size > 100) {
            const firstKey = audioCache.current.keys().next().value;
            if (firstKey) audioCache.current.delete(firstKey);
        }
        
        audioCache.current.set(text, buffer);
        activeFetchPromises.current.delete(text);
        return buffer;
      } catch (e) {
        activeFetchPromises.current.delete(text);
        throw e;
      }
    })();

    activeFetchPromises.current.set(text, promise);
    return promise;
  }, []);

  // Helper to aggressively prefetch all audio related to a question
  const prefetchAllAudio = useCallback((q: Question) => {
    const safeExplanation = cleanExplanation(q.explanation);
    const priorityList = [
        q.questionText, // Priority 1: The question itself
        ...q.options,   // Priority 2: The options
        `Wrong answer. ${safeExplanation}`, // Priority 3: The feedback (pre-calculated with sanitized text)
        safeExplanation // Priority 4: Standalone explanation
    ];
    
    // Trigger all fetches in parallel without awaiting
    priorityList.forEach(text => {
        loadAudio(text).catch(e => console.debug("Prefetch background error", e));
    });
  }, [loadAudio, cleanExplanation]);

  const playSoundEffect = async (type: 'correct' | 'wrong' | 'click' | 'gameover') => {
    try {
        const ctx = await getAudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.connect(gain);
        gain.connect(ctx.destination);

        const now = ctx.currentTime;
        
        if (type === 'correct') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(800, now); 
            osc.frequency.exponentialRampToValueAtTime(1200, now + 0.1); 
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.linearRampToValueAtTime(0, now + 0.3);
            osc.start(now);
            osc.stop(now + 0.3);
        } else if (type === 'wrong') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(100, now);
            osc.frequency.linearRampToValueAtTime(50, now + 0.2);
            gain.gain.setValueAtTime(0.2, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
            osc.start(now);
            osc.stop(now + 0.3);
        } else if (type === 'click') {
            osc.type = 'square';
            osc.frequency.setValueAtTime(200, now);
            gain.gain.setValueAtTime(0.05, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
            osc.start(now);
            osc.stop(now + 0.05);
        } else if (type === 'gameover') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(300, now);
            osc.frequency.linearRampToValueAtTime(100, now + 1.5);
            gain.gain.setValueAtTime(0.3, now);
            gain.gain.linearRampToValueAtTime(0, now + 1.5);
            osc.start(now);
            osc.stop(now + 1.5);
        }
    } catch (e) {
        console.error("Sound effect error", e);
    }
  };

  const prefetchNextQuestion = useCallback(async (currentDiff: number) => {
    if (isPrefetching.current) return;
    isPrefetching.current = true;
    try {
      const q = await generateQuizQuestion(topic, currentDiff, customContent);
      nextQuestionRef.current = q;
      
      // Aggressively prefetch ALL audio for the next question
      prefetchAllAudio(q);

    } catch (e) {
      console.warn("Background prefetch failed", e);
    } finally {
      isPrefetching.current = false;
    }
  }, [topic, customContent, prefetchAllAudio]);

  const fetchQuestion = useCallback(async (diff: number, useCache = true) => {
    setFeedbackVisible(false);
    setSelectedOption(null);
    setIsCorrect(null);
    stopAudio(); 

    if (useCache && nextQuestionRef.current) {
      const q = nextQuestionRef.current;
      setQuestion(q);
      
      // Trigger prefetch again just to be safe (it hits cache if done)
      prefetchAllAudio(q);

      nextQuestionRef.current = null; 
      setLoading(false);
      prefetchNextQuestion(diff); 
      return;
    }

    setLoading(true);
    try {
      const q = await generateQuizQuestion(topic, diff, customContent);
      setQuestion(q);
      
      // Prefetch audio immediately for the new question
      prefetchAllAudio(q);

      prefetchNextQuestion(diff);
    } catch (error) {
      console.error("Failed to fetch question", error);
    } finally {
      setLoading(false);
    }
  }, [topic, customContent, stopAudio, prefetchNextQuestion, prefetchAllAudio]);

  useEffect(() => {
    fetchQuestion(difficulty, false);
  }, [topic, customContent]); 

  const handleSpeakText = async (text: string, key: string, e?: React.MouseEvent) => {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }
    
    // If clicking the same active key, toggle it off (stop)
    if (activeAudioKey === key) {
        stopAudio();
        return;
    }

    stopAudio(); // Stop any previous audio
    
    const myRequestId = currentAudioId.current;
    setActiveAudioKey(key);
    
    // Check if we have it in cache to decide if we show loading state
    if (!audioCache.current.has(text)) {
        setIsAudioLoading(true);
    }
    
    try {
      // Ensure context is running (needed for playback)
      const ctx = await getAudioContext();
      
      // Load (from cache or fetch)
      const buffer = await loadAudio(text);

      // If request ID changed while fetching (user clicked Next or something else), abort.
      if (currentAudioId.current !== myRequestId) return;

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      
      source.onended = () => {
          if (currentAudioId.current === myRequestId) {
              setActiveAudioKey(null);
              setIsAudioLoading(false);
          }
      };

      source.start(0);
      currentSourceRef.current = source;
      
      // Update state to "Playing"
      setIsAudioLoading(false);

    } catch (e) {
      console.error("TTS Error details:", e);
      if (currentAudioId.current === myRequestId) {
          setActiveAudioKey(null);
          setIsAudioLoading(false);
      }
    }
  };

  const handleOptionClick = async (index: number) => {
    if (selectedOption !== null || !question || gameOver) return; 
    
    setSelectedOption(index);
    const correct = index === question.correctIndex;
    setIsCorrect(correct);
    setFeedbackVisible(true);

    const safeExplanation = cleanExplanation(question.explanation);

    if (correct) {
      playSoundEffect('correct');
      setScore(s => s + (10 * difficulty) + (streak * 5));
      setStreak(s => s + 1);
    } else {
      playSoundEffect('wrong');
      setStreak(0);
      const newLives = lives - 1;
      setLives(newLives);
      
      const explanationText = `Wrong answer. ${safeExplanation}`;
      
      // This should be instant now due to prefetch
      loadAudio(explanationText).catch(() => {});

      if (newLives <= 0) {
          setTimeout(() => {
              playSoundEffect('gameover');
              setGameOver(true);
          }, 1000);
      }
      
      if (newLives > 0) {
          // Explanation audio is queued with a delay
          speechTimeoutRef.current = setTimeout(() => {
              handleSpeakText(explanationText, 'auto-explanation');
          }, 500);
      }
    }
  };

  const handleNextQuestion = () => {
    stopAudio(); // Critical: Stop all sounds instantly
    let nextDifficulty = difficulty;
    if (isCorrect) {
       if (streak > 0 && streak % 2 === 0) {
         nextDifficulty = Math.min(6, difficulty + 1);
       }
    }
    setDifficulty(nextDifficulty);
    fetchQuestion(nextDifficulty, true);
  };
  
  const restartGame = () => {
      stopAudio();
      setLives(3);
      setScore(0);
      setStreak(0);
      setDifficulty(1);
      setGameOver(false);
      nextQuestionRef.current = null; 
      fetchQuestion(1, false);
  };

  if (gameOver) {
      return (
        <div className="max-w-2xl mx-auto text-center pt-10 animate-pop font-minecraft">
            <div className="bg-mc-panel border-4 border-black p-2 shadow-2xl">
                <div className="border-4 border-[#555] p-8 bg-mc-panelDark">
                    <Skull size={80} className="text-mc-redstone mx-auto mb-6 animate-bounce-short" />
                    <h2 className="text-6xl text-mc-redstone mb-2 drop-shadow-[4px_4px_0_#000]">GAME OVER</h2>
                    <p className="text-2xl text-white mb-8">You ran out of hearts!</p>
                    
                    <div className="bg-black/50 p-6 border-2 border-[#777] mb-8 inline-block w-full max-w-md">
                        <p className="text-mc-gold font-bold uppercase text-xl mb-2">Final Score</p>
                        <p className="text-6xl text-mc-emerald">{score}</p>
                    </div>

                    <div className="flex flex-col gap-4 max-w-xs mx-auto">
                        <Button onClick={restartGame} variant="success" size="lg" className="w-full">
                            Respawn
                        </Button>
                        <Button onClick={() => { stopAudio(); onBackToMenu(); }} variant="stone" size="lg" className="w-full">
                            Title Screen
                        </Button>
                    </div>
                </div>
            </div>
        </div>
      );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 font-minecraft">
        <div className="w-20 h-20 bg-mc-stone border-4 border-black animate-spin mb-8 shadow-mc-block"></div>
        <h2 className="text-4xl text-white mb-2 drop-shadow-[2px_2px_0_#000]">
            Loading Chunk...
        </h2>
        <p className="text-mc-panel text-xl">Building Terrain for Level {difficulty}</p>
      </div>
    );
  }

  if (!question) return <div className="text-mc-redstone text-center p-8 text-3xl">World Generation Error.</div>;

  // Render Helper for Audio Icon
  const renderAudioIcon = (key: string) => {
      if (activeAudioKey === key) {
          return isAudioLoading ? <Loader2 size={24} className="animate-spin" /> : <StopCircle size={24} className="text-mc-redstone animate-pulse" />;
      }
      return <Volume2 size={24} />;
  };

  return (
    <div className="max-w-4xl mx-auto w-full pb-32 font-minecraft">
      {/* Minecraft HUD / Hotbar */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4 bg-mc-panel border-4 border-black p-2 shadow-2xl relative">
        <div className="absolute inset-0 pointer-events-none shadow-mc-panel z-0"></div>
        
        <div className="flex items-center gap-6 w-full md:w-auto justify-between md:justify-start relative z-10 px-2">
          <div className="flex items-center gap-3">
            <div className="bg-mc-panelDark p-1 border-2 border-white/20">
                <div className="bg-mc-gold border-2 border-black w-8 h-8 flex items-center justify-center text-black font-bold">
                    XP
                </div>
            </div>
            <div>
              <p className="text-xl text-[#3f3f3f] font-bold">{score}</p>
            </div>
          </div>
          
           <div className="flex items-center gap-1">
             {[...Array(3)].map((_, i) => (
                 <Heart 
                    key={i} 
                    size={28} 
                    className={`drop-shadow-[0_2px_0_rgba(0,0,0,0.5)] ${i < lives ? 'fill-mc-redstone text-black' : 'fill-[#333] text-[#111]'}`} 
                    strokeWidth={2.5}
                 />
             ))}
           </div>
        </div>
        
        <div className="flex items-center gap-6 w-full md:w-auto justify-between md:justify-end relative z-10 px-2">
            <div className="flex flex-col items-end">
               <div className="flex items-center gap-1 mb-1">
                {[...Array(6)].map((_, i) => (
                    <div 
                        key={i} 
                        className={`h-3 w-3 border border-black ${i < difficulty ? 'bg-mc-emerald' : 'bg-[#555]'}`}
                    />
                ))}
               </div>
               <p className="text-lg text-[#3f3f3f] uppercase font-bold flex items-center gap-2">
                  <Sword size={16} /> Lvl {difficulty}
               </p>
            </div>

            <button onClick={() => { stopAudio(); onBackToMenu(); }} className="bg-mc-panelDark p-2 border-2 border-[#777] hover:bg-[#555] text-white active:translate-y-1 transition-none">
              <Home size={24} />
            </button>
        </div>
      </div>

      {/* Question Data Pad */}
      <div className="bg-[#EAD4AA] border-[6px] border-[#8B5A2B] p-6 md:p-10 shadow-2xl mb-6 relative group cursor-pointer"
           onClick={(e) => handleSpeakText(question.questionText, 'question', e)}
           style={{boxShadow: 'inset 0 0 40px rgba(139,90,43,0.4), 0 10px 0 rgba(0,0,0,0.5)'}}
      >
        <div className="absolute top-4 left-4 w-3 h-3 bg-[#5c4033] rounded-full shadow-inner"></div>
        <div className="absolute top-4 right-4 w-3 h-3 bg-[#5c4033] rounded-full shadow-inner"></div>
        <div className="absolute bottom-4 left-4 w-3 h-3 bg-[#5c4033] rounded-full shadow-inner"></div>
        <div className="absolute bottom-4 right-4 w-3 h-3 bg-[#5c4033] rounded-full shadow-inner"></div>

        <div className="flex justify-between items-start mb-6">
            <div className="flex flex-wrap items-center gap-3">
                <span className="px-2 py-1 bg-[#5c4033] text-[#EAD4AA] text-xl font-bold uppercase border-2 border-[#3d2e22]">
                    {topic === Topic.CUSTOM ? 'MAP DATA' : topic}
                </span>
                {streak > 1 && (
                    <span className="px-2 py-1 bg-mc-gold text-black border-2 border-black text-xl font-bold flex items-center gap-1 animate-pulse">
                        <Zap size={16} /> {streak}X
                    </span>
                )}
            </div>
            <button 
                onClick={(e) => handleSpeakText(question.questionText, 'question', e)}
                className="p-2 bg-[#5c4033] text-[#EAD4AA] border-2 border-[#3d2e22] hover:bg-[#4a332a]"
            >
                 {renderAudioIcon('question')}
            </button>
        </div>

        <h2 className="text-3xl md:text-4xl font-bold text-[#3d2e22] leading-tight tracking-wide mb-4 font-minecraft">
          {question.questionText}
        </h2>
      </div>

      {/* Options Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        {question.options.map((opt, idx) => {
          let variant: 'stone' | 'success' | 'danger' = 'stone';
          
          if (selectedOption !== null) {
            if (idx === question.correctIndex) {
                variant = 'success';
            } else if (idx === selectedOption) {
                variant = 'danger';
            }
          }

          return (
            <div key={idx} className={`relative h-full`}>
                 <Button
                    variant={variant}
                    onClick={() => handleOptionClick(idx)}
                    disabled={selectedOption !== null}
                    className={`w-full text-left h-full min-h-[100px] flex flex-col items-start justify-center gap-2 relative !normal-case`}
                 >
                    <div className="relative z-10 flex justify-between w-full items-center">
                        <span className="text-2xl pr-4 leading-tight drop-shadow-[1px_1px_0_rgba(0,0,0,0.2)]">{opt}</span>
                    </div>
                 </Button>
                 
                 {/* Mini Speaker Icon for Options */}
                 <button 
                    onClick={(e) => handleSpeakText(opt, `option-${idx}`, e)}
                    className="absolute top-2 right-2 p-2 text-[#3f3f3f] hover:text-black opacity-50 hover:opacity-100 z-20"
                 >
                     {renderAudioIcon(`option-${idx}`)}
                 </button>
            </div>
          );
        })}
      </div>

      {/* Chat / Feedback Panel */}
      {feedbackVisible && (
        <div className={`
          fixed bottom-0 left-0 w-full bg-black/90 p-4 z-50 border-t-4
          ${isCorrect ? 'border-t-mc-emerald' : 'border-t-mc-redstone'}
          animate-in slide-in-from-bottom duration-300
        `}>
          <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex-1 text-left font-minecraft">
              <div className="flex items-center gap-3 mb-2">
                <div className={`w-3 h-3 ${isCorrect ? 'bg-mc-emerald' : 'bg-mc-redstone'}`}></div>
                <h3 className={`text-3xl font-bold ${isCorrect ? 'text-mc-emerald' : 'text-mc-redstone'}`}>
                  {isCorrect ? '<Server> Correct!' : '<Server> Error!'}
                </h3>
              </div>
              <p className="text-2xl text-white leading-relaxed">
                {cleanExplanation(question.explanation)}
              </p>
              
              <button 
                onClick={(e) => handleSpeakText(cleanExplanation(question.explanation), 'explanation', e)}
                className="mt-2 text-xl text-mc-gold hover:underline flex items-center gap-2 uppercase"
              >
                 {activeAudioKey === 'explanation' || activeAudioKey === 'auto-explanation' ? (
                    <> <StopCircle size={20} /> Stop Audio Log </>
                 ) : (
                    <> [ Play Audio Log ] </>
                 )}
              </button>
            </div>
            
            {lives > 0 && (
                <Button 
                  onClick={() => {
                      handleNextQuestion();
                      playSoundEffect('click');
                  }} 
                  variant={isCorrect ? 'success' : 'primary'}
                  size="lg"
                  className="w-full md:w-auto"
                >
                  Next Chunk <ArrowRight className="ml-2" size={24} />
                </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default QuizGame;
