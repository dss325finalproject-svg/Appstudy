import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Brain, Send, Loader2, FileUp, Sparkles, HelpCircle, ChevronRight, ChevronLeft, CheckCircle2, XCircle, RotateCcw, LayoutGrid, Layers, RefreshCw } from 'lucide-react';
import { getStudyHelp, generateQuiz, generateFlashcards, QuizQuestion, Flashcard, StudyPreferences, partitionDocumentDescriptions, generateProtocolStudyMaterials, getHelpOnSelectedPart, ChunkStudyMaterials } from '../lib/gemini';
import { db, doc, updateDoc, increment, handleFirestoreError, OperationType } from '../lib/firebase';
import { toast } from 'sonner';
import AppCharacterPreview from './AppCharacterPreview';
import { motion, AnimatePresence } from 'motion/react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

interface AppAIAssistantProps {
  userData: any;
}

export default function AppAIAssistant({ userData }: AppAIAssistantProps) {
  const [topic, setTopic] = useState('');
  const [context, setContext] = useState('');
  const [loading, setLoading] = useState(false);
  const [quizLoading, setQuizLoading] = useState(false);
  const [flashcardsLoading, setFlashcardsLoading] = useState(false);
  const [response, setResponse] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [performanceHistory, setPerformanceHistory] = useState<string[]>([]);
  const [masteredCardIds, setMasteredCardIds] = useState<Set<string>>(new Set());

  // Customization States
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [quizLevel, setQuizLevel] = useState<'recall' | 'application' | 'thinking'>('recall');
  const [explanationDepth, setExplanationDepth] = useState<'simple' | 'detailed' | 'breakdown'>('simple');
  const [numQuestions, setNumQuestions] = useState<number>(5);
  const [showSettings, setShowSettings] = useState(false);

  // Sync with Firestore on load
  useEffect(() => {
    if (userData?.aiAssistantData) {
      setTopic(userData.aiAssistantData.topic || '');
      setContext(userData.aiAssistantData.context || '');
      setResponse(userData.aiAssistantData.response || null);
      if (userData.aiAssistantData.performanceHistory) {
        setPerformanceHistory(userData.aiAssistantData.performanceHistory);
      }
      if (userData.aiAssistantData.masteredCardIds) {
        setMasteredCardIds(new Set(userData.aiAssistantData.masteredCardIds));
      }
      if (userData.aiAssistantData.prefs) {
        setDifficulty(userData.aiAssistantData.prefs.difficulty || 'medium');
        setQuizLevel(userData.aiAssistantData.prefs.quizLevel || 'recall');
        setExplanationDepth(userData.aiAssistantData.prefs.explanationDepth || 'simple');
      }
    }
  }, [userData?.uid]);

  // Auto-save
  useEffect(() => {
    if (!userData) return;
    const saveProgress = async () => {
      try {
        const userRef = doc(db, 'users', userData.uid);
        await updateDoc(userRef, {
          'aiAssistantData.topic': topic,
          'aiAssistantData.context': context,
          'aiAssistantData.response': response,
          'aiAssistantData.performanceHistory': performanceHistory,
          'aiAssistantData.masteredCardIds': Array.from(masteredCardIds),
          'aiAssistantData.prefs': {
            difficulty,
            quizLevel,
            explanationDepth
          }
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${userData.uid}`);
      }
    };
    const timeout = setTimeout(saveProgress, 800); // Reduced debounce
    return () => clearTimeout(timeout);
  }, [topic, context, response]);

  const handleReset = async () => {
    setTopic('');
    setContext('');
    setResponse(null);
    setQuiz(null);
    setFlashcards(null);
    setPerformanceHistory([]);
    setMasteredCardIds(new Set());
    setDifficulty('medium');
    setQuizLevel('recall');
    setExplanationDepth('simple');
    if (!userData) return;
    try {
      const userRef = doc(db, 'users', userData.uid);
      await updateDoc(userRef, {
        'aiAssistantData.topic': '',
        'aiAssistantData.context': '',
        'aiAssistantData.response': null
      });
      toast.info("Progress reset");
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${userData.uid}`);
    }
  };

  // Quiz State
  const [quiz, setQuiz] = useState<QuizQuestion[] | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<(number | null)[]>([]);
  const [hintsUsed, setHintsUsed] = useState<boolean[]>([]);
  
  const isAnswered = selectedAnswers[currentQuestionIndex] !== undefined && selectedAnswers[currentQuestionIndex] !== null;
  const selectedAnswer = selectedAnswers[currentQuestionIndex] ?? null;
  const currentHintUsed = hintsUsed[currentQuestionIndex] ?? false;

  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [incorrectCount, setIncorrectCount] = useState(0);
  const [isQuizComplete, setIsQuizComplete] = useState(false);
  
  // Flashcards State
  const [flashcards, setFlashcards] = useState<Flashcard[] | null>(null);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const [hintsUsedCount, setHintsUsedCount] = useState(0);
  const [characterExpression, setCharacterExpression] = useState<'neutral' | 'happy' | 'focus' | 'tired' | 'excited'>('neutral');
  const [feedbackText, setFeedbackText] = useState('');

  // File Chunking and Menu Protocol States
  const [documentPartitioned, setDocumentPartitioned] = useState(false);
  const [partitionLoading, setPartitionLoading] = useState(false);
  const [docPartitionResult, setDocPartitionResult] = useState<{ part1Desc: string; part2Desc: string; part3Desc: string } | null>(null);
  const [docParts, setDocParts] = useState<{ part1: string; part2: string; part3: string } | null>(null);
  const [selectedPart, setSelectedPart] = useState<number | null>(null);
  const [selectedPartMaterials, setSelectedPartMaterials] = useState<ChunkStudyMaterials | null>(null);
  const [sessionMessages, setSessionMessages] = useState<{ sender: 'user' | 'ai'; text: string }[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [askLoading, setAskLoading] = useState(false);
  const [materialsLoading, setMaterialsLoading] = useState(false);

  // Helper utility for mechanical 3-parts splitting
  const splitTextIntoThree = (text: string): { part1: string, part2: string, part3: string } => {
    const sanitized = text.trim();
    if (sanitized.length < 300) {
      const len = sanitized.length;
      const third = Math.floor(len / 3);
      return {
        part1: sanitized.slice(0, third),
        part2: sanitized.slice(third, third * 2),
        part3: sanitized.slice(third * 2)
      };
    }
    const paragraphs = sanitized.split(/\n\s*\n+/);
    if (paragraphs.length >= 3) {
      const totalParas = paragraphs.length;
      const size = Math.floor(totalParas / 3);
      const part1 = paragraphs.slice(0, size).join('\n\n');
      const part2 = paragraphs.slice(size, size * 2).join('\n\n');
      const part3 = paragraphs.slice(size * 2).join('\n\n');
      return { part1, part2, part3 };
    } else {
      const lines = sanitized.split('\n');
      const totalLines = lines.length;
      const size = Math.floor(totalLines / 3);
      const part1 = lines.slice(0, size).join('\n');
      const part2 = lines.slice(size, size * 2).join('\n');
      const part3 = lines.slice(size * 2).join('\n');
      return { part1, part2, part3 };
    }
  };

  const getFileData = (fileToRead: File): Promise<{ mimeType: string, data: string, isText?: boolean, textContent?: string }> => {
    return new Promise((resolve, reject) => {
      const fileExt = fileToRead.name.substring(fileToRead.name.lastIndexOf('.')).toLowerCase();
      const isPdfOrPpt = ['.pdf', '.ppt', '.pptx'].includes(fileExt);

      if (isPdfOrPpt) {
        const formData = new FormData();
        formData.append("file", fileToRead);

        fetch("/api/parse-document", {
          method: "POST",
          body: formData,
        })
          .then((res) => {
            if (!res.ok) {
              return res.json().then((json) => {
                throw new Error(json.error || "Failed to extract text from PDF or PPT.");
              });
            }
            return res.json();
          })
          .then((json) => {
            if (!json.text || json.text.trim().length === 0) {
              throw new Error("No readable text could be extracted from this file.");
            }
            resolve({
              mimeType: 'text/plain',
              data: '',
              isText: true,
              textContent: json.text
            });
          })
          .catch((err) => {
            console.error("Error parsing pdf/ppt on server:", err);
            reject(err);
          });
      } else {
        const reader = new FileReader();
        if (fileToRead.type.startsWith('text/') || /\.(txt|md|json|csv|js|ts|tsx)$/i.test(fileToRead.name)) {
          reader.onload = () => {
            resolve({
              mimeType: 'text/plain',
              data: '',
              isText: true,
              textContent: reader.result as string
            });
          };
          reader.onerror = (err) => reject(err);
          reader.readAsText(fileToRead);
        } else {
          reader.onload = () => {
            const base64 = (reader.result as string).split(',')[1];
            resolve({
              mimeType: fileToRead.type || 'application/octet-stream',
              data: base64
            });
          };
          reader.onerror = (err) => reject(err);
          reader.readAsDataURL(fileToRead);
        }
      }
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => { 
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      const fileExt = selectedFile.name.substring(selectedFile.name.lastIndexOf('.')).toLowerCase();
      const isPdfOrPpt = ['.pdf', '.ppt', '.pptx'].includes(fileExt);

      const maxSizeBytes = isPdfOrPpt ? 2 * 1024 * 1024 : 15 * 1024 * 1024; // 2.0MB for PDF/PPT, 15MB for other files
      if (selectedFile.size > maxSizeBytes) {
        if (isPdfOrPpt) {
          toast.error("PDF and PPT files are limited to a maximum of 2.0 MB.");
        } else {
          toast.error("File is too large (max 15MB). Please upload a smaller file.");
        }
        return;
      }
      setFile(selectedFile); 
      toast.success(`File "${selectedFile.name}" selected (${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB).`);
    } 
  };

  const handleGenerateQuiz = async () => {
    if (!topic && !context && !file) {
      toast.error("Please provide a topic, notes, or a file for the quiz");
      return;
    }
    setQuizLoading(true);
    setResponse(null);
    try {
      let fileData;
      let contextToUse = context;
      if (file) {
        try {
          const parsed = await getFileData(file);
          if (parsed.isText) {
            contextToUse = context 
              ? `${context}\n\n[File Content: ${file.name}]\n${parsed.textContent}` 
              : parsed.textContent || '';
          } else {
            fileData = { mimeType: parsed.mimeType, data: parsed.data };
          }
        } catch (fileErr) {
          console.error("Error reading file:", fileErr);
          toast.error("Failed to read file.");
        }
      }

      const historyString = performanceHistory.slice(-10).join(". ");
      const questions = await generateQuiz(
        topic, 
        contextToUse, 
        userData?.learningStyle, 
        fileData, 
        historyString,
        { difficulty, quizLevel, explanationDepth },
        numQuestions
      );
      if (questions && questions.length > 0) {
        // Randomize questions immediately for Quizlet feel
        const shuffled = [...questions].sort(() => Math.random() - 0.5);
        setQuiz(shuffled);
        setCurrentQuestionIndex(0);
        setSelectedAnswers(new Array(shuffled.length).fill(null));
        setHintsUsed(new Array(shuffled.length).fill(false));
        setScore(0);
        setCorrectCount(0);
        setIncorrectCount(0);
        setIsQuizComplete(false);
        setHintsUsedCount(0);
        setCharacterExpression('focus');
        setFeedbackText("Ready?");
      } else {
        toast.error("Failed to generate quiz");
      }
    } catch (error) {
      console.error("Error generating quiz:", error);
      toast.error("Quiz error");
    } finally {
      setQuizLoading(false);
    }
  };

  const handleGenerateFlashcards = async () => {
    if (!topic && !context && !file) {
      toast.error("Please provide a topic, notes, or a file for flashcards");
      return;
    }
    setFlashcardsLoading(true);
    setResponse(null);
    setQuiz(null);
    try {
      let fileData;
      let contextToUse = context;
      if (file) {
        try {
          const parsed = await getFileData(file);
          if (parsed.isText) {
            contextToUse = context 
              ? `${context}\n\n[File Content: ${file.name}]\n${parsed.textContent}` 
              : parsed.textContent || '';
          } else {
            fileData = { mimeType: parsed.mimeType, data: parsed.data };
          }
        } catch (fileErr) {
          console.error("Error reading file:", fileErr);
          toast.error("Failed to read file.");
        }
      }

      const historyString = performanceHistory.slice(-10).join(". ");
      const cards = await generateFlashcards(
        topic, 
        contextToUse, 
        userData?.learningStyle, 
        fileData, 
        historyString,
        { difficulty, explanationDepth }
      );
      if (cards && cards.length > 0) {
        setFlashcards(cards);
        setCurrentCardIndex(0);
        setIsFlipped(false);
        setCharacterExpression('focus');
        setFeedbackText("Flashcards ready!");
      } else {
        toast.error("Failed to generate flashcards");
      }
    } catch (error) {
      toast.error("Flashcard Error");
    } finally {
      setFlashcardsLoading(false);
    }
  };

  const handleAnswerSelect = (index: number) => {
    if (isAnswered) return;
    
    setSelectedAnswers(prev => {
      const next = [...prev];
      next[currentQuestionIndex] = index;
      return next;
    });

    const isCorrect = index === quiz![currentQuestionIndex].correctAnswer;
    
    // Performance history
    const questionText = quiz![currentQuestionIndex].question;
    setPerformanceHistory(prev => [...prev, `${isCorrect ? 'Learned' : 'Struggled'}: ${questionText}`]);

    if (isCorrect) {
      setCorrectCount(prev => prev + 1);
      const pointsGain = currentHintUsed ? 15 : 20; 
      setScore(prev => prev + pointsGain);
      
      setCharacterExpression('excited');
      setFeedbackText(["Good.", "Correct.", "Done.", "Nice."][Math.floor(Math.random() * 4)]);
    } else {
      setIncorrectCount(prev => prev + 1);
      setCharacterExpression('tired');
      setFeedbackText(["Not correct.", "Try again later.", "Almost.", "Next one."][Math.floor(Math.random() * 4)]);
    }
  };

  const handleCardStatus = (status: 'know' | 'learning') => {
    if (!flashcards) return;
    const currentCard = flashcards[currentCardIndex];
    
    if (status === 'know') {
      setMasteredCardIds(prev => new Set(prev).add(currentCard.id));
      toast.success("You know this.");
      setPerformanceHistory(prev => [...prev, `Learned flashcard: ${currentCard.front}`]);
    } else {
      setMasteredCardIds(prev => {
        const next = new Set(prev);
        next.delete(currentCard.id);
        return next;
      });
      setPerformanceHistory(prev => [...prev, `Still learning flashcard: ${currentCard.front}`]);
    }
    
    // Auto-advance if not at the end
    if (currentCardIndex < flashcards.length - 1) {
      setTimeout(() => {
        setCurrentCardIndex(prev => prev + 1);
        setIsFlipped(false);
      }, 500);
    }
  };

  const handleHint = () => {
    if (isAnswered || currentHintUsed || !quiz) return;
    setHintsUsed(prev => {
      const next = [...prev];
      next[currentQuestionIndex] = true;
      return next;
    });
    setHintsUsedCount(prev => prev + 1);
    setFeedbackText(`Hint: ${quiz[currentQuestionIndex].hint}`);
    toast.info("A clue. It costs 5 points.");
  };

  const shuffleQuiz = () => {
    if (!quiz) return;
    const shuffled = [...quiz].sort(() => Math.random() - 0.5);
    setQuiz(shuffled);
    setCurrentQuestionIndex(0);
    setSelectedAnswers(new Array(shuffled.length).fill(null));
    setHintsUsed(new Array(shuffled.length).fill(false));
    setScore(0);
    setCorrectCount(0);
    setIncorrectCount(0);
    setIsQuizComplete(false);
    setHintsUsedCount(0);
    toast.info("Mixed up.");
  };

  const handleNextQuestion = async () => {
    if (currentQuestionIndex < quiz!.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setCharacterExpression('focus');
      setFeedbackText("");
    } else {
      // Quiz Complete
      setIsQuizComplete(true);
      setCharacterExpression('happy');
      const earnedPoints = score;
      setFeedbackText(`All finished! You got ${earnedPoints} points.`);

      // Link to Firebase points
      if (userData?.uid) {
        try {
          const userRef = doc(db, 'users', userData.uid);
          await updateDoc(userRef, {
            points: increment(earnedPoints)
          });
          
          if (earnedPoints >= 80) {
            toast.success("Good score.", { duration: 5000, icon: '👑' });
          } else if (earnedPoints >= 40) {
            toast.info("You are learning.", { duration: 4500, icon: '⭐️' });
          } else {
            toast.success(`Done. You earned ${earnedPoints} points.`);
          }
        } catch (error) {
          console.error("Error updating points:", error);
          handleFirestoreError(error, OperationType.UPDATE, `users/${userData.uid}`);
        }
      }
    }
  };

  const resetQuiz = () => {
    setQuiz(null);
    setFlashcards(null);
    setIsQuizComplete(false);
    setCharacterExpression('neutral');
    setFeedbackText("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic && !context && !file) { toast.error("What are you studying?"); return; }
    setLoading(true);
    try {
      let fileData;
      let contextToUse = context;
      if (file) {
        try {
          const parsed = await getFileData(file);
          if (parsed.isText) {
            contextToUse = context 
              ? `${context}\n\n[File Content: ${file.name}]\n${parsed.textContent}` 
              : parsed.textContent || '';
          } else {
            fileData = { mimeType: parsed.mimeType, data: parsed.data };
          }
        } catch (fileErr) {
          console.error("Error reading file:", fileErr);
          toast.error("Failed to read file.");
        }
      }
      const result = await getStudyHelp(
        topic, 
        contextToUse, 
        userData?.learningStyle, 
        fileData,
        { difficulty, explanationDepth }
      );
      setResponse(result || "No response.");
    } catch (error) { toast.error("AI Error"); } finally { setLoading(false); }
  };

  const handleStartProtocol = async () => {
    if (!file) {
      toast.error("Please select a document file first!");
      return;
    }
    setPartitionLoading(true);
    setResponse(null);
    setQuiz(null);
    setFlashcards(null);
    setSelectedPart(null);
    setSelectedPartMaterials(null);

    try {
      const parsed = await getFileData(file);
      let textContent = "";
      if (parsed.isText) {
        textContent = parsed.textContent || "";
      } else {
        toast.error("Chunking is optimized for text, markdown, json, or similar documents.");
        setPartitionLoading(false);
        return;
      }

      if (!textContent.trim()) {
        toast.error("The selected file seems to be empty.");
        setPartitionLoading(false);
        return;
      }

      // 1. Split text into 3 parts
      const parts = splitTextIntoThree(textContent);
      setDocParts(parts);

      // 2. Call Gemini to get 1-sentence descriptions
      const descriptions = await partitionDocumentDescriptions(topic || file.name, parts.part1, parts.part2, parts.part3);
      setDocPartitionResult(descriptions);
      setDocumentPartitioned(true);

      // 3. Setup initial welcome box
      const welcomeText = `📚 **DOCUMENT SUCCESSFULLY LOADED**
I have divided this document into 3 manageable sections to optimize our study session:

**[ 1 ] Part 1:** ${descriptions.part1Desc}
**[ 2 ] Part 2:** ${descriptions.part2Desc}
**[ 3 ] Part 3:** ${descriptions.part3Desc}

*Please select 1, 2, or 3 below or reply with the number to select the part you want me to analyze.*`;

      setSessionMessages([
        { sender: 'ai', text: welcomeText }
      ]);
      setCharacterExpression('excited');
      setFeedbackText("Document loaded in 3 parts!");
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message || "Failed to partition document.");
    } finally {
      setPartitionLoading(false);
    }
  };

  const handleSelectPart = async (partNum: number) => {
    if (!docParts || !docPartitionResult) return;
    
    // Reset any old active quiz/flashcards to avoid overlaps
    setQuiz(null);
    setFlashcards(null);
    setIsQuizComplete(false);

    setMaterialsLoading(true);
    setSelectedPart(partNum);
    setSelectedPartMaterials(null);

    const title = partNum === 1 ? "Beginning concepts / Introduction" : partNum === 2 ? "Core material / Middle concepts" : "Advanced material / Conclusion";
    const desc = partNum === 1 ? docPartitionResult.part1Desc : partNum === 2 ? docPartitionResult.part2Desc : docPartitionResult.part3Desc;
    const content = partNum === 1 ? docParts.part1 : partNum === 2 ? docParts.part2 : docParts.part3;

    try {
      const materials = await generateProtocolStudyMaterials(partNum, title, desc, content, userData?.learningStyle);
      setSelectedPartMaterials(materials);
      
      const welcomeBackText = `📖 **PART ${partNum} STUDY STRATEGY LOADED**

**Selected Section:** ${title}
**Overview:** ${desc}

Below you will find the generated Summary Notes. 
You can use the interactive action buttons below to test your knowledge with a custom Quiz or practice Flashcards!

*Feel free to ask me any specific questions about this section by typing in the chat.*`;

      setSessionMessages(prev => [
        ...prev,
        { sender: 'user', text: `Study Part ${partNum}: ${title}` },
        { sender: 'ai', text: welcomeBackText }
      ]);
      setCharacterExpression('happy');
    } catch (err) {
      console.error(err);
      toast.error("Failed to generate part study materials");
      setSelectedPart(null);
    } finally {
      setMaterialsLoading(false);
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const msg = chatInput.trim();
    if (!msg) return;
    setChatInput('');

    setSessionMessages(prev => [...prev, { sender: 'user', text: msg }]);

    if (!selectedPart) {
      if (msg === '1' || msg.toLowerCase().includes('part 1') || msg.toLowerCase().includes('first') || msg.toLowerCase().includes('[ 1 ]')) {
        handleSelectPart(1);
      } else if (msg === '2' || msg.toLowerCase().includes('part 2') || msg.toLowerCase().includes('second') || msg.toLowerCase().includes('[ 2 ]')) {
        handleSelectPart(2);
      } else if (msg === '3' || msg.toLowerCase().includes('part 3') || msg.toLowerCase().includes('third') || msg.toLowerCase().includes('[ 3 ]')) {
        handleSelectPart(3);
      } else {
        setSessionMessages(prev => [
          ...prev,
          { sender: 'ai', text: "Please select 1, 2, or 3 to load that part's materials." }
        ]);
      }
    } else {
      const lowered = msg.toLowerCase();
      if (lowered.includes('menu') || lowered.includes('return') || lowered.includes('back') || lowered === '0') {
        setSelectedPart(null);
        setSelectedPartMaterials(null);
        setQuiz(null);
        setFlashcards(null);

        const welcomeText = `📚 **DOCUMENT STUDY MENU**
I have divided this document into 3 manageable sections:

**[ 1 ] Part 1:** ${docPartitionResult?.part1Desc}
**[ 2 ] Part 2:** ${docPartitionResult?.part2Desc}
**[ 3 ] Part 3:** ${docPartitionResult?.part3Desc}

*Please select 1, 2, or 3 below or reply with the number to select the part you want me to analyze.*`;
        
        setSessionMessages(prev => [
          ...prev,
          { sender: 'ai', text: welcomeText }
        ]);
        setCharacterExpression('neutral');
      } else if (lowered.includes('quiz') || lowered.includes('test') || lowered.includes('take')) {
        if (selectedPartMaterials) {
          setQuiz(selectedPartMaterials.quiz);
          setCurrentQuestionIndex(0);
          setSelectedAnswers([]);
          setHintsUsed([]);
          setScore(0);
          setCorrectCount(0);
          setIncorrectCount(0);
          setIsQuizComplete(false);
          setFeedbackText("Ready to test your knowledge?");
        }
      } else if (lowered.includes('flash') || lowered.includes('card') || lowered.includes('practice')) {
        if (selectedPartMaterials) {
          setFlashcards(selectedPartMaterials.flashcards);
          setCurrentCardIndex(0);
          setIsFlipped(false);
        }
      } else {
        setAskLoading(true);
        try {
          const activeContent = selectedPart === 1 ? docParts?.part1 : selectedPart === 2 ? docParts?.part2 : docParts?.part3;
          const activeDesc = selectedPart === 1 ? docPartitionResult?.part1Desc : selectedPart === 2 ? docPartitionResult?.part2Desc : selectedPart === 3 ? docPartitionResult?.part3Desc : "";
          
          const answer = await getHelpOnSelectedPart(topic || file?.name || "Topic", activeContent || "", msg, activeDesc || "");
          setSessionMessages(prev => [
            ...prev,
            { sender: 'ai', text: answer }
          ]);
        } catch (err) {
          toast.error("Failed to answer question.");
        } finally {
          setAskLoading(false);
        }
      }
    }
  };

  const handleResetProtocol = () => {
    setDocumentPartitioned(false);
    setDocPartitionResult(null);
    setDocParts(null);
    setSelectedPart(null);
    setSelectedPartMaterials(null);
    setSessionMessages([]);
    setQuiz(null);
    setFlashcards(null);
    setFile(null);
    toast.info("Study session reset.");
  };

  const renderSimpleMarkdown = (text: string) => {
    if (!text) return null;
    return (
      <div className="markdown-body space-y-1">
        <ReactMarkdown
          components={{
            h1: ({ children }) => <h2 className="text-lg font-black text-slate-900 mt-5 mb-2">{children}</h2>,
            h2: ({ children }) => <h3 className="text-base font-black text-slate-900 mt-4 mb-2">{children}</h3>,
            h3: ({ children }) => <h4 className="text-sm font-black text-slate-900 mt-4 mb-2 uppercase tracking-wide">{children}</h4>,
            h4: ({ children }) => <h4 className="text-sm font-black text-slate-900 mt-4 mb-2 uppercase tracking-wide">{children}</h4>,
            p: ({ children }) => <p className="text-sm leading-relaxed text-slate-700 min-h-[1rem] my-1">{children}</p>,
            li: ({ children }) => <li className="ml-4 list-disc text-sm text-slate-700 my-1 leading-relaxed">{children}</li>,
            ul: ({ children }) => <ul className="list-disc my-2 pl-4 space-y-0.5">{children}</ul>,
            ol: ({ children }) => <ol className="list-decimal my-2 pl-4 space-y-0.5">{children}</ol>,
            strong: ({ children }) => <strong className="font-extrabold text-slate-950">{children}</strong>,
            blockquote: ({ children }) => (
              <div className="border-l-4 border-slate-300 bg-slate-50 pl-4 py-2 my-2 italic rounded-r-xl">
                {children}
              </div>
            ),
          }}
        >
          {text}
        </ReactMarkdown>
      </div>
    );
  };

  const isAnyLoading = loading || quizLoading || flashcardsLoading || partitionLoading || materialsLoading || askLoading;

  return (
    <div className="max-w-none xl:max-w-[1550px] mx-auto px-2 md:px-4 xl:px-6 space-y-6 w-full">
      <div className="flex items-center gap-3 mb-2"><div className="bg-primary p-2 rounded-xl text-white"><Brain className="h-6 w-6" /></div><div><h2 className="text-3xl font-bold tracking-tight">AI Assistant</h2></div></div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-4 xl:col-span-3 border-slate-200 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-lg">Input</CardTitle>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={handleReset}
              className="h-8 w-8 text-slate-400 hover:text-red-500"
              title="Reset AI Session"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent><form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2"><Label htmlFor="topic">Topic</Label><Input id="topic" placeholder="e.g. History" value={topic} onChange={(e) => setTopic(e.target.value)} disabled={isAnyLoading} /></div>
              <div className="space-y-2"><Label htmlFor="notes">Notes</Label><textarea id="context" rows={4} placeholder="Paste notes here." className="w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm disabled:opacity-50" value={context} onChange={(e) => setContext(e.target.value)} disabled={isAnyLoading} /></div>
              
              {/* Preferences Section */}
              <div className="pt-2 border-t border-slate-100">
                <Button 
                  type="button" 
                  variant="ghost" 
                  size="sm" 
                  className="w-full flex justify-between text-slate-500 hover:text-slate-700 h-8 px-2"
                  onClick={() => setShowSettings(!showSettings)}
                  disabled={isAnyLoading}
                >
                  <span className="text-xs font-bold uppercase tracking-wider">Preferences</span>
                  <ChevronRight className={`h-4 w-4 transition-transform ${showSettings ? 'rotate-90' : ''}`} />
                </Button>
                
                <AnimatePresence>
                  {showSettings && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden space-y-4 pt-4"
                    >
                      <div className="space-y-2">
                        <Label className="text-[10px] uppercase tracking-widest text-slate-400">Difficulty</Label>
                        <div className="grid grid-cols-3 gap-2">
                          {['easy', 'medium', 'hard'].map((lvl) => (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => setDifficulty(lvl as any)}
                              className={`py-1.5 rounded-lg text-xs font-bold capitalize transition-all border ${
                                difficulty === lvl 
                                  ? 'bg-slate-900 text-white border-slate-900' 
                                  : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              {lvl}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-[10px] uppercase tracking-widest text-slate-400">Quiz level</Label>
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { id: 'recall', label: 'Recall' },
                            { id: 'application', label: 'Apply' },
                            { id: 'thinking', label: 'Thinking' }
                          ].map((lvl) => (
                            <button
                              key={lvl.id}
                              type="button"
                              onClick={() => setQuizLevel(lvl.id as any)}
                              className={`py-1.5 rounded-lg text-xs font-bold capitalize transition-all border ${
                                quizLevel === lvl.id 
                                  ? 'bg-slate-900 text-white border-slate-900' 
                                  : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
                              }`}
                            >
                              {lvl.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-[10px] uppercase tracking-widest text-slate-400">Explanation</Label>
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { id: 'simple', label: 'Simple' },
                            { id: 'detailed', label: 'Full' },
                            { id: 'breakdown', label: 'Steps' }
                          ].map((lvl) => (
                            <button
                              key={lvl.id}
                              type="button"
                              onClick={() => setExplanationDepth(lvl.id as any)}
                              disabled={isAnyLoading}
                              className={`py-1.5 rounded-lg text-xs font-bold capitalize transition-all border ${
                                explanationDepth === lvl.id 
                                  ? 'bg-slate-900 text-white border-slate-900' 
                                  : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
                              } ${isAnyLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                              {lvl.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">Questions Count</Label>
                        <div className="grid grid-cols-4 gap-1.5">
                          {[5, 10, 15, 20].map((num) => (
                            <button
                              key={num}
                              type="button"
                              onClick={() => setNumQuestions(num)}
                              disabled={isAnyLoading}
                              className={`py-1.5 rounded-lg text-xs font-bold transition-all border ${
                                numQuestions === num 
                                  ? 'bg-slate-900 text-white border-slate-900' 
                                  : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
                               } ${isAnyLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                              {num} Qs
                            </button>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="space-y-2">
                <Label htmlFor="file">File</Label>
                <Input id="file" type="file" accept=".pdf,.ppt,.pptx,.txt,.md,.json,.csv" onChange={handleFileChange} className="hidden" disabled={isAnyLoading} />
                <Button 
                  type="button" 
                  variant="outline" 
                  className="w-full border-dashed border-2 font-semibold" 
                  onClick={() => document.getElementById('file')?.click()} 
                  disabled={isAnyLoading}
                >
                  <FileUp className="mr-2 h-4 w-4" />
                  {file ? file.name : 'Choose File'}
                </Button>
                
                {file && !documentPartitioned && (
                  <Button 
                    type="button" 
                    onClick={handleStartProtocol} 
                    className="w-full bg-emerald-600 hover:bg-emerald-700 transition-all text-white font-bold h-10 mt-2 rounded-xl flex items-center justify-center gap-2 shadow-md cursor-pointer shadow-emerald-650/10"
                    disabled={isAnyLoading}
                  >
                    {partitionLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin text-white" />
                    ) : (
                      <Brain className="h-4 w-4 text-white" />
                    )}
                    Run 3-Part Study Menu Protocol
                  </Button>
                )}

                {documentPartitioned && (
                  <Button 
                    type="button" 
                    onClick={handleResetProtocol} 
                    className="w-full bg-slate-100 hover:bg-red-50 hover:text-red-600 hover:border-red-200 text-slate-600 font-bold h-9 mt-1 rounded-xl flex items-center justify-center gap-2 text-xs border cursor-pointer transition-all"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset Partition & File
                  </Button>
                )}
              </div>
              
              {!documentPartitioned && (
                <div className="flex gap-2">
                  <Button 
                    type="submit" 
                    className="flex-1 bg-primary hover:bg-primary/90 font-bold" 
                    disabled={isAnyLoading}
                  >
                    {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                    Insights
                  </Button>
                  <Button 
                    type="button" 
                    variant="secondary"
                    className="flex-1 font-bold" 
                    onClick={handleGenerateQuiz}
                    disabled={isAnyLoading}
                  >
                    {quizLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <HelpCircle className="mr-2 h-4 w-4" />}
                    Quiz
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline"
                    className="flex-1 bg-slate-50 border-slate-200 font-bold" 
                    onClick={handleGenerateFlashcards}
                    disabled={isAnyLoading}
                  >
                    {flashcardsLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Layers className="mr-2 h-4 w-4" />}
                    Flashcards
                  </Button>
                </div>
              )}
            </form></CardContent></Card>
        <Card className="lg:col-span-8 xl:col-span-9 border-slate-200 shadow-sm min-h-[600px] flex flex-col">
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="text-lg flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                {quiz ? 'Active Quest' : flashcards ? 'Flashcards' : documentPartitioned ? '3-Part Study Companion' : 'Help'}
              </div>
              {(quiz || flashcards) && (
                <div className="flex gap-2">
                  {quiz && (
                    <Button variant="ghost" size="sm" onClick={shuffleQuiz} className="text-slate-400">
                      <LayoutGrid className="h-4 w-4 mr-1" /> Shuffle
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" onClick={resetQuiz} className="text-slate-400">
                    <RotateCcw className="h-4 w-4 mr-1" /> Reset
                  </Button>
                </div>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 p-0 flex flex-col overflow-hidden">
            <ScrollArea className="flex-1">
              <div className="p-6">
                <AnimatePresence mode="wait">
                  {flashcards ? (
                    <motion.div
                      key={`flashcard-${currentCardIndex}`}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="space-y-8 py-8"
                    >
                      <div className="flex flex-col items-center gap-6">
                        <div className="relative w-full max-w-sm aspect-[4/3] perspective-1000 group">
                          <motion.div
                            animate={{ rotateY: isFlipped ? 180 : 0 }}
                            transition={{ duration: 0.6, type: "spring", stiffness: 260, damping: 20 }}
                            className="w-full h-full relative preserve-3d cursor-pointer"
                            onClick={() => setIsFlipped(!isFlipped)}
                          >
                            {/* Front */}
                            <div className={`absolute inset-0 backface-hidden bg-white border-4 border-primary/20 rounded-3xl p-8 flex flex-col items-center justify-center text-center shadow-xl ${isFlipped ? 'invisible' : 'visible'}`}>
                              <span className="absolute top-4 left-6 text-xs font-bold text-slate-300 uppercase tracking-widest">Question</span>
                              <p className="text-xl font-bold text-slate-800 leading-relaxed">{flashcards[currentCardIndex].front}</p>
                              <div className="absolute bottom-6 text-slate-400 flex items-center text-xs font-medium bg-slate-50 px-3 py-1 rounded-full">
                                <RefreshCw className="h-3 w-3 mr-1" /> Click to flip
                              </div>
                            </div>
                            {/* Back */}
                            <div className={`absolute inset-0 backface-hidden bg-primary rounded-3xl p-8 flex flex-col items-center justify-center text-center shadow-xl [transform:rotateY(180deg)] ${!isFlipped ? 'invisible' : 'visible'}`}>
                              {masteredCardIds.has(flashcards[currentCardIndex].id) && (
                                <div className="absolute top-4 right-6 bg-white/20 text-white px-2 py-1 rounded-lg text-[10px] font-bold uppercase">
                                  Known
                                </div>
                              )}
                              <span className="absolute top-4 left-6 text-xs font-bold text-white/40 uppercase tracking-widest">Answer</span>
                              <p className="text-xl font-medium text-white leading-relaxed">{flashcards[currentCardIndex].back}</p>
                              {flashcards[currentCardIndex].tags && (
                                <div className="absolute bottom-6 flex gap-2">
                                  {flashcards[currentCardIndex].tags.map(tag => (
                                    <span key={tag} className="text-[10px] font-bold bg-white/20 text-white px-2 py-0.5 rounded-full uppercase">{tag}</span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </motion.div>
                        </div>

                        <div className="flex flex-col items-center gap-4 w-full max-w-sm">
                          <AnimatePresence>
                            {isFlipped && (
                              <motion.div 
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="grid grid-cols-2 gap-3 w-full"
                              >
                                <Button 
                                  variant="outline" 
                                  className="border-red-200 text-red-600 hover:bg-red-50"
                                  onClick={() => handleCardStatus('learning')}
                                >
                                  Not yet
                                </Button>
                                <Button 
                                  className="bg-emerald-500 hover:bg-emerald-600 text-white"
                                  onClick={() => handleCardStatus('know')}
                                >
                                  Know this
                                </Button>
                              </motion.div>
                            )}
                          </AnimatePresence>

                          <div className="flex items-center gap-8">
                            <Button 
                              variant="ghost" 
                              disabled={currentCardIndex === 0}
                              onClick={() => { setCurrentCardIndex(prev => prev - 1); setIsFlipped(false); }}
                              className="rounded-full h-12 w-12 border-2 border-slate-100"
                            >
                              <ChevronRight className="h-6 w-6 rotate-180" />
                            </Button>
                            <div className="text-sm font-bold text-slate-400">
                              {currentCardIndex + 1} / {flashcards.length}
                            </div>
                            <Button 
                              variant="default" 
                              disabled={currentCardIndex === flashcards.length - 1}
                              onClick={() => { setCurrentCardIndex(prev => prev + 1); setIsFlipped(false); }}
                              className="rounded-full h-12 w-12 bg-primary text-white shadow-lg shadow-primary/20"
                            >
                              <ChevronRight className="h-6 w-6" />
                            </Button>
                          </div>
                        </div>
                        
                        {currentCardIndex === flashcards.length - 1 && (isFlipped || masteredCardIds.has(flashcards[currentCardIndex].id)) && (
                          <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-center pt-4"
                          >
                            <Button onClick={resetQuiz} className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-2xl px-8">
                              Finish Set
                            </Button>
                          </motion.div>
                        )}
                      </div>
                    </motion.div>
                  ) : isQuizComplete ? (
                    <motion.div
                      key="quiz-summary"
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="space-y-8 text-center py-8"
                    >
                      <div className="space-y-2">
                        <div className="inline-flex items-center justify-center p-4 bg-emerald-100 text-emerald-600 rounded-full mb-4">
                          <CheckCircle2 className="h-10 w-10" />
                        </div>
                        <h2 className="text-3xl font-black text-slate-800">All done!</h2>
                        <p className="text-slate-500 font-medium italic">"{feedbackText}"</p>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                          <div className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1">Total Score</div>
                          <div className="text-4xl font-black text-primary">{score}</div>
                        </div>
                        <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                          <div className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-1">Accuracy</div>
                          <div className="text-4xl font-black text-emerald-500">
                            {quiz ? Math.round((correctCount / quiz.length) * 100) : 0}%
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col gap-3 max-w-xs mx-auto">
                        <div className="flex justify-between text-sm font-bold px-4 py-2 bg-emerald-50 text-emerald-700 rounded-xl">
                          <span>Correct</span>
                          <span>{correctCount}</span>
                        </div>
                        <div className="flex justify-between text-sm font-bold px-4 py-2 bg-red-50 text-red-700 rounded-xl">
                          <span>Incorrect</span>
                          <span>{incorrectCount}</span>
                        </div>
                      </div>

                      <div className="pt-4 space-y-3">
                        <Button onClick={shuffleQuiz} size="lg" className="w-full max-w-sm rounded-2xl bg-primary text-white font-bold shadow-lg shadow-primary/20">
                          <RotateCcw className="mr-2 h-5 w-5" /> Again
                        </Button>
                        <Button variant="ghost" onClick={resetQuiz} className="w-full max-w-sm text-slate-400">
                          Back
                        </Button>
                      </div>
                    </motion.div>
                  ) : quiz ? (
                    <motion.div
                      key={`question-${currentQuestionIndex}`}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="space-y-6"
                    >
                      {/* Character Reaction Area */}
                      <div className="flex flex-col items-center justify-center py-4 bg-slate-50/50 rounded-2xl border border-slate-100 relative">
                        <AppCharacterPreview 
                          character={userData?.character} 
                          expressionOverride={characterExpression}
                          size="md"
                        />
                        <AnimatePresence>
                          {feedbackText && (
                            <motion.div
                              initial={{ opacity: 0, scale: 0.8, y: 10 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.8 }}
                              className="absolute -top-2 right-4 z-50 bg-white px-4 py-2 rounded-2xl shadow-xl border-2 border-primary/20 text-sm font-bold text-primary max-w-[200px]"
                            >
                              <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-b-2 border-r-2 border-primary/20 rotate-45" />
                              {feedbackText}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                       {/* Quiz Controls */}
                       <div className="flex gap-2 justify-between items-center bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                         <div className="flex gap-2">
                           <Button 
                             type="button"
                             variant="outline" 
                             size="sm" 
                             onClick={handleHint}
                             disabled={isAnswered || currentHintUsed}
                             className="rounded-xl border-amber-200 text-amber-700 hover:bg-amber-50"
                           >
                             <Sparkles className="h-4 w-4 mr-1" /> Hint
                           </Button>
                         </div>
                         
                         <div className="flex items-center gap-2">
                           {currentQuestionIndex > 0 && (
                             <Button 
                               type="button"
                               variant="ghost" 
                               size="sm" 
                               onClick={() => {
                                 setCurrentQuestionIndex(prev => prev - 1);
                                 setCharacterExpression('focus');
                                 setFeedbackText("Reviewing.");
                               }}
                               className="rounded-xl h-8 text-slate-500 hover:text-slate-800"
                               title="Go Back to Previous Question"
                             >
                               <ChevronLeft className="h-4 w-4 mr-1" /> Back
                             </Button>
                           )}
                           <div className="px-3 py-1 bg-white border border-slate-200 shadow-sm rounded-lg text-xs font-bold text-slate-500 flex items-center">
                             {currentQuestionIndex + 1} / {quiz.length}
                           </div>
                         </div>
                       </div>

                      {/* Question */}
                      <div className="space-y-4">
                        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
                          <span>Points: {score}</span>
                          <div className="flex gap-2">
                             <span className="text-emerald-500">{correctCount} Correct</span>
                             <span className="text-red-400">{incorrectCount} Wrong</span>
                          </div>
                        </div>
                        <h3 className="text-xl font-bold text-slate-800 leading-tight">
                          {quiz[currentQuestionIndex].question}
                        </h3>
                        
                        <div className="grid grid-cols-1 gap-3">
                          {quiz[currentQuestionIndex].options.map((option, idx) => (
                            <button
                              key={idx}
                              onClick={() => handleAnswerSelect(idx)}
                              disabled={isAnswered}
                              className={`w-full text-left p-4 rounded-xl border-2 transition-all flex items-center justify-between ${
                                isAnswered
                                  ? idx === quiz[currentQuestionIndex].correctAnswer
                                    ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                                    : idx === selectedAnswer
                                      ? 'bg-red-50 border-red-500 text-red-700'
                                      : 'bg-slate-50 border-slate-100 text-slate-400 opacity-60'
                                  : 'bg-white border-slate-200 hover:border-primary hover:bg-slate-50 active:scale-[0.98] shadow-sm'
                              }`}
                            >
                              <span className="font-medium">{option}</span>
                              {isAnswered && idx === quiz[currentQuestionIndex].correctAnswer && <CheckCircle2 className="h-5 w-5" />}
                              {isAnswered && idx === selectedAnswer && idx !== quiz[currentQuestionIndex].correctAnswer && <XCircle className="h-5 w-5" />}
                            </button>
                          ))}
                        </div>

                        <AnimatePresence>
                          {isAnswered && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              className="bg-slate-100/50 p-4 rounded-xl border border-dashed border-slate-300"
                            >
                              <p className="text-sm font-medium text-slate-600 italic">
                                <span className="font-bold">Explanation: </span>
                                {quiz[currentQuestionIndex].explanation}
                              </p>
                              <Button 
                                onClick={handleNextQuestion} 
                                className="w-full mt-4 bg-primary text-white"
                               >
                                {currentQuestionIndex === quiz.length - 1 ? 'Finish' : 'Next'}
                                <ChevronRight className="ml-2 h-4 w-4" />
                              </Button>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </motion.div>
                  ) : documentPartitioned ? (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex flex-col h-full space-y-6"
                    >
                      {/* Active Status Header */}
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-2">
                        <div className="flex items-center gap-2">
                          <div className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                          <span className="text-xs font-black text-slate-500 uppercase tracking-widest">
                            3-Part Protocol Active
                          </span>
                        </div>
                        {selectedPart ? (
                          <div className="bg-emerald-50 text-emerald-800 text-[10px] font-black uppercase px-2 py-1 rounded-lg border border-emerald-200">
                            Part {selectedPart} Loaded
                          </div>
                        ) : (
                          <div className="bg-amber-50 text-amber-800 text-[10px] font-black uppercase px-2 py-1 rounded-lg border border-amber-200 animate-pulse">
                            Choose Section
                          </div>
                        )}
                      </div>

                      {/* Chat Messages Log */}
                      <div className="space-y-4 flex-1">
                        {sessionMessages.map((msg, idx) => (
                          <div 
                            key={idx} 
                            className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                          >
                            <div className={`max-w-[90%] rounded-2xl px-5 py-3.5 text-sm shadow-sm leading-relaxed ${
                              msg.sender === 'user' 
                                ? 'bg-slate-900 text-white rounded-tr-none' 
                                : 'bg-slate-50 border border-slate-100 text-slate-800 rounded-tl-none whitespace-pre-wrap'
                            }`}>
                              {msg.sender === 'ai' ? (
                                <div className="space-y-2">
                                  {renderSimpleMarkdown(msg.text)}
                                </div>
                              ) : (
                                msg.text
                              )}
                            </div>
                          </div>
                        ))}

                        {/* Interactive Buttons on the Welcome Menu */}
                        {!selectedPart && docPartitionResult && (
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-4 border-t border-slate-100 mt-4">
                            {[1, 2, 3].map((num) => {
                              const desc = num === 1 ? docPartitionResult.part1Desc : num === 2 ? docPartitionResult.part2Desc : docPartitionResult.part3Desc;
                              const title = num === 1 ? "Beginning Concepts" : num === 2 ? "Core Material" : "Advanced Material";
                              return (
                                <button
                                  type="button"
                                  key={num}
                                  onClick={() => handleSelectPart(num)}
                                  className="text-left bg-white border-2 border-slate-150 hover:border-emerald-500 hover:bg-emerald-50/10 p-4 rounded-2xl transition-all cursor-pointer shadow-sm flex flex-col justify-between min-h-[140px] group active:scale-[0.98]"
                                >
                                  <div>
                                    <div className="flex items-center justify-between mb-2">
                                      <span className="text-[10px] font-black text-slate-400 group-hover:text-emerald-600 uppercase tracking-widest">PART {num}</span>
                                      <span className="bg-slate-100 group-hover:bg-emerald-100 text-slate-700 group-hover:text-emerald-800 font-extrabold text-[10px] px-2 py-0.5 rounded-md">
                                        [{num}]
                                      </span>
                                    </div>
                                    <h4 className="text-sm font-black text-slate-900 mb-1 leading-snug">{title}</h4>
                                    <p className="text-xs text-slate-500 line-clamp-3 leading-relaxed">{desc}</p>
                                  </div>
                                  <div className="text-[10px] font-bold text-emerald-600 flex items-center mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                    Analyze Part <ChevronRight className="h-3 w-3 ml-0.5" />
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {/* Interactive Buttons Inside a Selected Part */}
                        {selectedPart && selectedPartMaterials && (
                          <div className="space-y-3 pt-5 border-t border-slate-100 mt-4">
                            <h4 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-1">
                              Section Study Quest Choices
                            </h4>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <Button
                                type="button"
                                onClick={() => {
                                  setQuiz(selectedPartMaterials.quiz);
                                  setCurrentQuestionIndex(0);
                                  setSelectedAnswers([]);
                                  setHintsUsed([]);
                                  setScore(0);
                                  setCorrectCount(0);
                                  setIncorrectCount(0);
                                  setIsQuizComplete(false);
                                  setFeedbackText("Ready to test your knowledge?");
                                }}
                                className="bg-primary hover:bg-primary/95 text-white font-bold rounded-xl shadow-md flex items-center justify-center gap-1.5 cursor-pointer text-xs py-5"
                              >
                                <HelpCircle className="h-4 w-4" />
                                Take Part Quiz (5 Qs)
                              </Button>
                              <Button
                                type="button"
                                onClick={() => {
                                  setFlashcards(selectedPartMaterials.flashcards);
                                  setCurrentCardIndex(0);
                                  setIsFlipped(false);
                                }}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md flex items-center justify-center gap-1.5 cursor-pointer text-xs py-5"
                              >
                                <Layers className="h-4 w-4" />
                                Review Flashcards
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                  setSelectedPart(null);
                                  setSelectedPartMaterials(null);
                                  setQuiz(null);
                                  setFlashcards(null);

                                  const welcomeText = `📚 **DOCUMENT STUDY MENU**
I have divided this document into 3 manageable sections:

**[ 1 ] Part 1:** ${docPartitionResult?.part1Desc}
**[ 2 ] Part 2:** ${docPartitionResult?.part2Desc}
**[ 3 ] Part 3:** ${docPartitionResult?.part3Desc}

*Please select 1, 2, or 3 below or reply with the number to select the part you want me to analyze.*`;

                                  setSessionMessages(prev => [
                                    ...prev,
                                    { sender: 'ai', text: welcomeText }
                                  ]);
                                  setCharacterExpression('neutral');
                                }}
                                className="bg-white border-slate-200 text-slate-700 hover:bg-slate-50 font-bold rounded-xl flex items-center justify-center gap-1.5 cursor-pointer text-xs py-5"
                              >
                                <ChevronLeft className="h-4 w-4" />
                                Study Menu
                              </Button>
                            </div>
                          </div>
                        )}

                        {/* Loading indicator */}
                        {(askLoading || materialsLoading || partitionLoading) && (
                          <div className="flex justify-start pt-3">
                            <div className="bg-slate-50 border rounded-2xl px-5 py-3.5 flex items-center gap-2.5 font-sans">
                              <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                              <span className="text-xs text-slate-500 font-bold animate-pulse">
                                {partitionLoading 
                                  ? "Analyzing file and creating 3-part descriptions..."
                                  : materialsLoading 
                                    ? "Preparing custom summary, quizzes, and cards for section..." 
                                    : "Typing response..."}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Conversational companion input form */}
                      <form onSubmit={handleSendMessage} className="flex gap-2 border-t pt-4 mt-6 bg-white relative">
                        <Input
                          placeholder={selectedPart ? "Ask a specific question about this section..." : "Type 1, 2, or 3 to select..."}
                          value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          disabled={isAnyLoading}
                          className="flex-1 rounded-xl h-11 text-sm pl-4"
                        />
                        <Button 
                          type="submit" 
                          size="icon" 
                          disabled={isAnyLoading || !chatInput.trim()}
                          className="rounded-xl h-11 w-11 bg-primary text-white shrink-0 shadow-lg shadow-primary/10 cursor-pointer"
                        >
                          <Send className="h-4 w-4" />
                        </Button>
                      </form>
                    </motion.div>
                  ) : response ? (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="prose prose-slate max-w-none"
                    >
                      <div className="whitespace-pre-wrap text-slate-700 leading-relaxed">
                        {response}
                      </div>
                    </motion.div>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-4 py-20">
                      <Brain className="h-16 w-16 opacity-20" />
                      <p className="text-center font-medium">Pick a topic to start.</p>
                    </div>
                  )}
                </AnimatePresence>
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
