import React, { useState, useEffect, useCallback } from 'react';
import { 
  BookOpen, 
  Award, 
  Brain, 
  CheckCircle, 
  XCircle, 
  ChevronRight, 
  RotateCcw, 
  LogOut,
  Map,
  Lock,
  Unlock,
  PlayCircle
} from 'lucide-react';

import { ViewState, LevelId, LevelStage, UserProgress, Question, LearningMaterial, GeneratedContent } from './types';
import { LEVEL_CONFIGS, PASSING_SCORE, DIAGNOSTIC_THRESHOLD_L1, DIAGNOSTIC_THRESHOLD_L2 } from './constants';
import { generateQuestions, generateMaterial } from './services/geminiService';
import { Button } from './components/Button';
import { AudioPlayer } from './components/AudioPlayer';

// --- SUB-COMPONENTS (Defined locally for single-file constraints where possible) ---

// 1. HEADER
const Header: React.FC<{ user: string; onLogout: () => void }> = ({ user, onLogout }) => (
  <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200 shadow-sm">
    <div className="max-w-4xl mx-auto px-4 py-3 flex justify-between items-center">
      <div className="flex items-center gap-2 text-indigo-700">
        <Brain size={28} strokeWidth={2.5} />
        <h1 className="text-xl font-bold tracking-tight">Lis X</h1>
      </div>
      <div className="flex items-center gap-4">
        <span className="text-sm font-medium text-slate-600 hidden sm:block">Hi, {user}</span>
        <button onClick={onLogout} className="text-slate-400 hover:text-red-500 transition-colors">
          <LogOut size={20} />
        </button>
      </div>
    </div>
  </header>
);

// 2. DIAGNOSTIC VIEW
const DiagnosticView: React.FC<{ onComplete: (score: number) => void }> = ({ onComplete }) => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  useEffect(() => {
    generateQuestions('diagnostic', 10).then(qs => {
      setQuestions(qs);
      setLoading(false);
    });
  }, []);

  const handleAnswer = () => {
    if (selectedOption === null) return;
    const isCorrect = selectedOption === questions[currentIdx].correctAnswer;
    if (isCorrect) setScore(s => s + 1);
    
    setTimeout(() => {
      if (currentIdx < questions.length - 1) {
        setCurrentIdx(p => p + 1);
        setSelectedOption(null);
      } else {
        const finalScore = ((score + (isCorrect ? 1 : 0)) / questions.length) * 100;
        onComplete(finalScore);
      }
    }, 500);
  };

  if (loading) return <div className="p-12 text-center text-slate-500 animate-pulse">Generating Diagnostic Test...</div>;

  const q = questions[currentIdx];

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="mb-6 flex justify-between items-center">
        <h2 className="text-xl font-bold text-slate-800">Diagnostic Test</h2>
        <span className="text-sm bg-slate-100 px-3 py-1 rounded-full text-slate-600">Q {currentIdx + 1}/{questions.length}</span>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-lg border border-slate-100 mb-6">
        <div className="mb-6 flex justify-center">
          <AudioPlayer text={q.audioScript} autoPlay />
        </div>
        <p className="text-lg font-medium text-slate-800 mb-4">{q.questionText}</p>
        <div className="space-y-3">
          {q.options?.map((opt, idx) => (
            <button
              key={idx}
              onClick={() => setSelectedOption(idx)}
              className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                selectedOption === idx 
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700' 
                  : 'border-slate-100 hover:border-indigo-200 hover:bg-slate-50'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>
      <Button 
        onClick={handleAnswer} 
        disabled={selectedOption === null} 
        className="w-full"
      >
        {currentIdx === questions.length - 1 ? "Finish Test" : "Next Question"}
      </Button>
    </div>
  );
};

// 3. MAIN DASHBOARD
const Dashboard: React.FC<{ progress: UserProgress; onSelectLevel: (lvl: LevelId) => void }> = ({ progress, onSelectLevel }) => {
  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="mb-8 text-center">
        <h2 className="text-3xl font-bold text-slate-900 mb-2">My Learning Path</h2>
        <p className="text-slate-500">Master listening step by step.</p>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {[1, 2, 3].map((id) => {
          const levelId = id as LevelId;
          const config = LEVEL_CONFIGS[levelId];
          const isUnlocked = progress.unlockedLevels.includes(levelId);
          const score = progress.scores[`level${levelId}` as keyof typeof progress.scores];

          return (
            <div 
              key={id} 
              className={`relative overflow-hidden rounded-2xl border-2 transition-all ${
                isUnlocked 
                  ? 'border-slate-200 bg-white shadow-lg hover:shadow-xl hover:-translate-y-1' 
                  : 'border-slate-100 bg-slate-50 opacity-75 grayscale'
              }`}
            >
              {isUnlocked && <div className="absolute top-0 inset-x-0 h-2 bg-indigo-500" />}
              
              <div className="p-6 h-full flex flex-col">
                <div className="flex justify-between items-start mb-4">
                  <div className="bg-indigo-50 p-3 rounded-lg text-indigo-600">
                    {id === 1 ? <BookOpen size={24}/> : id === 2 ? <Map size={24}/> : <Award size={24}/>}
                  </div>
                  {isUnlocked ? <Unlock size={18} className="text-green-500"/> : <Lock size={18} className="text-slate-400"/>}
                </div>
                
                <h3 className="text-lg font-bold text-slate-800 mb-1">Level {id}: {config.name}</h3>
                <p className="text-sm font-medium text-indigo-600 mb-3">{config.subTitle}</p>
                <p className="text-sm text-slate-500 mb-6 flex-grow">{config.description}</p>
                
                {score > 0 && (
                  <div className="mb-4">
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span>Best Score</span>
                      <span className={score >= PASSING_SCORE ? 'text-green-600' : 'text-amber-600'}>{score.toFixed(0)}%</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full ${score >= PASSING_SCORE ? 'bg-green-500' : 'bg-amber-400'}`} 
                        style={{ width: `${score}%` }}
                      />
                    </div>
                  </div>
                )}

                <Button 
                  onClick={() => onSelectLevel(levelId)} 
                  disabled={!isUnlocked}
                  variant={isUnlocked ? 'primary' : 'outline'}
                  className="w-full mt-auto"
                >
                  {isUnlocked ? "Enter Level" : "Locked"}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// 4. ACTIVE LEVEL CONTROLLER
const LevelController: React.FC<{ 
  levelId: LevelId; 
  onBack: () => void;
  onUpdateScore: (score: number) => void;
  onUnlockNext: () => void;
}> = ({ levelId, onBack, onUpdateScore, onUnlockNext }) => {
  const [stage, setStage] = useState<LevelStage>('material');
  const [content, setContent] = useState<GeneratedContent | null>(null);
  const [loading, setLoading] = useState(false);
  
  // State for Quiz
  const [qIndex, setQIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<number[]>([]);
  const [quizScore, setQuizScore] = useState<number | null>(null);

  const config = LEVEL_CONFIGS[levelId];

  // Load Content based on Stage
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setContent(null);
      setQIndex(0);
      setUserAnswers([]);
      setQuizScore(null);

      if (stage === 'material') {
        const mat = await generateMaterial(levelId, config.focus);
        setContent({ questions: [], materials: mat });
      } else if (stage === 'practice') {
        const qs = await generateQuestions(levelId, 5, `Practice mode for ${config.focus}`);
        setContent({ questions: qs });
      } else if (stage === 'simulation') {
        const qs = await generateQuestions(levelId, 10, `TKA Simulation for ${config.focus}`);
        setContent({ questions: qs });
      } else if (stage === 'remedial') {
        const mat = await generateMaterial(levelId, `Remedial review: ${config.focus}. Make it simpler.`);
        setContent({ questions: [], materials: mat });
      }
      setLoading(false);
    };
    load();
  }, [stage, levelId, config.focus]);

  const handleQuizSubmit = (optionIdx: number) => {
    const newAnswers = [...userAnswers, optionIdx];
    setUserAnswers(newAnswers);
    
    // Immediate feedback only in practice mode
    if (stage === 'practice') {
        // Just delay
    }

    if (newAnswers.length === content?.questions.length) {
      // Calc score
      let correct = 0;
      content.questions.forEach((q, i) => {
        if (q.correctAnswer === newAnswers[i]) correct++;
      });
      const finalScore = (correct / content.questions.length) * 100;
      setQuizScore(finalScore);
      
      if (stage === 'simulation') {
        onUpdateScore(finalScore);
        if (finalScore >= PASSING_SCORE) {
          onUnlockNext();
        }
      }
    } else {
      setTimeout(() => setQIndex(i => i + 1), 500);
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center min-h-[50vh]">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mb-4"></div>
      <p className="text-slate-500 animate-pulse">AI is preparing your content...</p>
    </div>
  );

  if (!content) return <div>Error loading content.</div>;

  // --- RENDER MATERIAL ---
  if ((stage === 'material' || stage === 'remedial') && content.materials) {
    const { materials } = content;
    return (
      <div className="max-w-3xl mx-auto p-6 pb-24">
        <Button variant="outline" size="sm" onClick={onBack} className="mb-4">← Back to Dashboard</Button>
        <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 mb-6">
            <span className="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide">
              {stage === 'remedial' ? 'Remedial Zone' : 'Study Phase'}
            </span>
            <h2 className="text-2xl font-bold text-slate-900">{materials.title}</h2>
          </div>

          <div className="prose prose-indigo text-slate-600 mb-8">
            <p>{materials.content}</p>
          </div>
          
          {materials.audioScript && (
             <div className="bg-slate-50 p-4 rounded-xl mb-8 flex items-center justify-between">
                <span className="text-sm font-medium text-slate-700">Listen to the explanation</span>
                <AudioPlayer text={materials.audioScript} rate={stage === 'remedial' ? 0.75 : 0.9} />
             </div>
          )}

          <div className="space-y-6">
            <h3 className="font-bold text-slate-800 border-b pb-2">Examples</h3>
            {materials.examples.map((ex, i) => (
              <div key={i} className="flex flex-col sm:flex-row sm:items-center justify-between bg-indigo-50/50 p-4 rounded-xl gap-4">
                <p className="text-slate-700 font-medium italic">"{ex.text}"</p>
                <AudioPlayer text={ex.audio} />
              </div>
            ))}
          </div>
        </div>

        <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t flex justify-center z-10">
          <Button size="lg" onClick={() => setStage('practice')}>
            Go to Practice <ChevronRight className="ml-2" size={20}/>
          </Button>
        </div>
      </div>
    );
  }

  // --- RENDER QUIZ (Practice & Simulation) ---
  if (quizScore === null) {
    const q = content.questions[qIndex];
    if (!q) return null;

    return (
      <div className="max-w-2xl mx-auto p-6">
        <div className="flex justify-between items-center mb-6">
          <Button variant="outline" size="sm" onClick={onBack}>Cancel</Button>
          <span className="font-mono text-slate-500 text-sm">
            {stage === 'simulation' ? 'TKA SIMULATION' : 'PRACTICE'} {qIndex + 1}/{content.questions.length}
          </span>
        </div>

        <div className="bg-white p-8 rounded-3xl shadow-xl shadow-indigo-100/50 border border-indigo-50 mb-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-slate-100">
            <div 
              className="h-full bg-indigo-500 transition-all duration-300" 
              style={{ width: `${((qIndex)/content.questions.length)*100}%` }}
            />
          </div>

          <div className="flex justify-center mb-8 mt-4">
            <AudioPlayer text={q.audioScript} autoPlay={true} rate={0.9} />
          </div>

          <h3 className="text-lg font-semibold text-slate-800 mb-6 text-center">{q.questionText}</h3>

          <div className="grid gap-3">
            {q.options?.map((opt, i) => (
              <button
                key={i}
                onClick={() => handleQuizSubmit(i)}
                className="group relative flex items-center p-4 rounded-xl border-2 border-slate-100 hover:border-indigo-500 hover:bg-indigo-50 transition-all text-left"
              >
                <span className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center text-sm font-bold mr-4 group-hover:bg-indigo-500 group-hover:text-white transition-colors">
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="text-slate-700 font-medium">{opt}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // --- RESULT VIEW ---
  const passed = quizScore >= PASSING_SCORE;

  return (
    <div className="max-w-md mx-auto p-6 text-center pt-12">
      <div className={`inline-flex p-4 rounded-full mb-6 ${passed ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
        {passed ? <Award size={48} /> : <RotateCcw size={48} />}
      </div>
      
      <h2 className="text-3xl font-bold text-slate-900 mb-2">
        {passed ? "Excellent Work!" : "Keep Trying!"}
      </h2>
      <p className="text-slate-500 mb-8">
        You scored <span className="font-bold text-slate-900">{quizScore.toFixed(0)}%</span> in {stage}.
      </p>

      <div className="space-y-3">
        {stage === 'practice' && (
          <Button onClick={() => setStage('simulation')} className="w-full">
            Start TKA Simulation
          </Button>
        )}

        {stage === 'simulation' && passed && (
          <Button onClick={() => { onBack(); }} className="w-full">
            Return to Dashboard (Level Unlocked)
          </Button>
        )}

        {stage === 'simulation' && !passed && (
           <Button onClick={() => setStage('remedial')} variant="secondary" className="w-full">
             Enter Remedial Mode
           </Button>
        )}

        {(stage === 'remedial') && (
           <Button onClick={() => setStage('material')} variant="outline" className="w-full">
             Review Materials Again
           </Button>
        )}

        <Button variant="outline" onClick={onBack} className="w-full">Back to Dashboard</Button>
      </div>
    </div>
  );
};

// --- MAIN APP COMPONENT ---

const App: React.FC = () => {
  const [view, setView] = useState<ViewState>('login');
  const [user, setUser] = useState('');
  const [progress, setProgress] = useState<UserProgress>({
    unlockedLevels: [],
    scores: { diagnostic: 0, level1: 0, level2: 0, level3: 0 },
    name: ''
  });
  const [selectedLevel, setSelectedLevel] = useState<LevelId | null>(null);

  // Login Handler
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user.trim()) return;
    setProgress(p => ({ ...p, name: user }));
    // If returning user logic existed, we'd check here. For now, treat as new.
    setView('onboarding');
  };

  // Diagnostic Result Handler
  const handleDiagnosticComplete = (score: number) => {
    let initialLevels: LevelId[] = [1];
    
    // Placement Logic
    if (score >= DIAGNOSTIC_THRESHOLD_L2) {
        initialLevels = [1, 2, 3]; // Unlock all
    } else if (score >= DIAGNOSTIC_THRESHOLD_L1) {
        initialLevels = [1, 2]; // Unlock 1 and 2
    }

    setProgress(p => ({
        ...p,
        scores: { ...p.scores, diagnostic: score },
        unlockedLevels: initialLevels
    }));
    setView('dashboard');
  };

  const handleLevelUnlockNext = () => {
     if (selectedLevel === 1) {
         setProgress(p => ({...p, unlockedLevels: Array.from(new Set([...p.unlockedLevels, 2 as LevelId]))}));
     } else if (selectedLevel === 2) {
         setProgress(p => ({...p, unlockedLevels: Array.from(new Set([...p.unlockedLevels, 3 as LevelId]))}));
     }
  };

  const updateLevelScore = (score: number) => {
      if (!selectedLevel) return;
      const key = `level${selectedLevel}` as keyof typeof progress.scores;
      setProgress(p => ({
          ...p,
          scores: { ...p.scores, [key]: Math.max(p.scores[key], score) }
      }));
  };

  // --- VIEW SWITCHING ---

  if (view === 'login') {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4">
        <div className="bg-white p-8 rounded-3xl shadow-xl w-full max-w-md border border-slate-100">
          <div className="flex justify-center mb-6 text-indigo-600">
            <Brain size={64} />
          </div>
          <h1 className="text-3xl font-bold text-center text-slate-900 mb-2">Lis X</h1>
          <p className="text-center text-slate-500 mb-8">Master listening skills through AI-adaptive learning.</p>
          
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Student Name</label>
              <input 
                type="text" 
                value={user}
                onChange={(e) => setUser(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 transition-all outline-none"
                placeholder="Enter your name"
                required
              />
            </div>
            <Button type="submit" className="w-full" size="lg">Start Learning</Button>
          </form>
        </div>
      </div>
    );
  }

  if (view === 'onboarding') {
    return <DiagnosticView onComplete={handleDiagnosticComplete} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <Header user={user} onLogout={() => setView('login')} />
      
      {view === 'dashboard' && (
        <Dashboard 
          progress={progress} 
          onSelectLevel={(id) => { setSelectedLevel(id); setView('level'); }} 
        />
      )}

      {view === 'level' && selectedLevel && (
        <LevelController 
          levelId={selectedLevel} 
          onBack={() => setView('dashboard')}
          onUpdateScore={updateLevelScore}
          onUnlockNext={handleLevelUnlockNext}
        />
      )}
    </div>
  );
};

export default App;
