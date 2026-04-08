"use client";

import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Loader2, 
  Send, 
  Sparkles, 
  BookOpen,
  Volume2,
  VolumeX,
  User,
  Bot,
  RefreshCcw,
  HelpCircle
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useTTS } from "@/hooks/use-tts";

interface Message {
  id: string;
  type: 'user' | 'ganesha';
  content: string;
  sources?: string[];
  timestamp: Date;
}

const LANGUAGES = [
  { value: 'English', label: 'English' },
  { value: 'Hindi', label: 'हिंदी (Hindi)' },
  { value: 'Tamil', label: 'தமிழ் (Tamil)' },
  { value: 'Telugu', label: 'తెలుగు (Telugu)' },
  { value: 'Kannada', label: 'ಕನ್ನಡ (Kannada)' },
  { value: 'Malayalam', label: 'മലയാളം (Malayalam)' },
  { value: 'Marathi', label: 'मराठी (Marathi)' },
  { value: 'Bengali', label: 'বাংলা (Bengali)' },
  { value: 'Gujarati', label: 'ગુજરાતી (Gujarati)' },
  { value: 'Punjabi', label: 'ਪੰਜਾਬੀ (Punjabi)' },
];

const GRADE_LEVELS = [
  { value: '1', label: 'Grade 1' },
  { value: '2', label: 'Grade 2' },
  { value: '3', label: 'Grade 3' },
  { value: '4', label: 'Grade 4' },
  { value: '5', label: 'Grade 5' },
  { value: '6', label: 'Grade 6' },
  { value: '7', label: 'Grade 7' },
  { value: '8', label: 'Grade 8' },
  { value: '9', label: 'Grade 9' },
  { value: '10', label: 'Grade 10' },
  { value: '11', label: 'Grade 11' },
  { value: '12', label: 'Grade 12' },
];

const SAMPLE_QUESTIONS = [
  "What is photosynthesis and how does it work?",
  "Can you explain the water cycle?",
  "How do plants make their food?",
  "What are the planets in our solar system?",
  "Tell me about the freedom struggle of India",
  "What is the difference between weather and climate?",
];

export default function AskGaneshaPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { speak, cancel, isSpeaking } = useTTS();
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState('');
  const [language, setLanguage] = useState('English');
  const [gradeLevel, setGradeLevel] = useState('5');
  const [loading, setLoading] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Scroll to bottom when new messages arrive
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleAsk = async (questionText?: string) => {
    const q = questionText || question;
    if (!q.trim()) return;
    
    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: q,
      timestamp: new Date(),
    };
    
    setMessages(prev => [...prev, userMessage]);
    setQuestion('');
    setLoading(true);
    
    try {
      const response = await fetch('/api/ask-ganesha', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          language,
          grade_level: gradeLevel,
        }),
      });
      
      const data = await response.json();
      
      if (data.error) {
        toast({ title: "Error", description: data.error, variant: "destructive" });
        return;
      }
      
      const ganeshaMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'ganesha',
        content: data.answer,
        sources: data.sources,
        timestamp: new Date(),
      };
      
      setMessages(prev => [...prev, ganeshaMessage]);
      
    } catch (error) {
      toast({ 
        title: "Error", 
        description: "Failed to get response. Please try again.", 
        variant: "destructive" 
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSpeak = (message: Message) => {
    if (speakingMessageId === message.id && isSpeaking) {
      cancel();
      setSpeakingMessageId(null);
    } else {
      speak(message.content);
      setSpeakingMessageId(message.id);
    }
  };

  const clearChat = () => {
    setMessages([]);
    cancel();
    setSpeakingMessageId(null);
  };

  if (!user) return null;

  return (
    <div className="h-[calc(100vh-120px)] flex flex-col">
      {/* Header */}
      <div className="mb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center text-white text-2xl">
            🙏
          </div>
          <div>
            <h1 className="text-3xl font-bold font-headline">Ask Ganesha</h1>
            <p className="text-muted-foreground">
              Your wise mentor for curriculum-aligned learning
            </p>
          </div>
        </div>
      </div>

      {/* Settings Row */}
      <div className="flex flex-wrap gap-4 mb-4 p-4 bg-muted/50 rounded-lg">
        <div className="flex items-center gap-2">
          <Label htmlFor="language" className="text-sm whitespace-nowrap">Language:</Label>
          <Select value={language} onValueChange={setLanguage}>
            <SelectTrigger id="language" className="w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGES.map(lang => (
                <SelectItem key={lang.value} value={lang.value}>
                  {lang.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <Label htmlFor="grade" className="text-sm whitespace-nowrap">Grade Level:</Label>
          <Select value={gradeLevel} onValueChange={setGradeLevel}>
            <SelectTrigger id="grade" className="w-[120px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {GRADE_LEVELS.map(grade => (
                <SelectItem key={grade.value} value={grade.value}>
                  {grade.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {messages.length > 0 && (
          <Button variant="ghost" size="sm" onClick={clearChat} className="ml-auto gap-2">
            <RefreshCcw className="h-4 w-4" />
            Clear Chat
          </Button>
        )}
      </div>

      {/* Chat Area */}
      <Card className="flex-1 flex flex-col min-h-0">
        <ScrollArea className="flex-1 p-4" ref={scrollRef}>
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center text-white text-5xl mb-6 shadow-lg">
                🙏
              </div>
              <h2 className="text-2xl font-semibold mb-2">Namaste, dear child! 🙏</h2>
              <p className="text-muted-foreground max-w-md mb-8">
                I am Ganesha, the remover of obstacles. Ask me any question about your studies, 
                and I will guide you with wisdom from your curriculum. Together, we shall overcome 
                any learning challenges!
              </p>
              
              <div className="w-full max-w-2xl">
                <h3 className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                  <HelpCircle className="h-4 w-4" />
                  Try asking about:
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {SAMPLE_QUESTIONS.map((q, idx) => (
                    <Button
                      key={idx}
                      variant="outline"
                      className="h-auto py-3 px-4 text-left justify-start text-sm"
                      onClick={() => handleAsk(q)}
                    >
                      <Sparkles className="h-4 w-4 mr-2 text-orange-500 flex-shrink-0" />
                      <span className="line-clamp-2">{q}</span>
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex gap-3 ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {message.type === 'ganesha' && (
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center text-white text-lg flex-shrink-0">
                      🙏
                    </div>
                  )}
                  
                  <div className={`max-w-[80%] ${message.type === 'user' ? 'order-first' : ''}`}>
                    <Card className={message.type === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'}>
                      <CardContent className="p-4">
                        <p className="whitespace-pre-wrap">{message.content}</p>
                        
                        {message.sources && message.sources.length > 0 && (
                          <div className="mt-3 pt-3 border-t border-muted-foreground/20">
                            <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                              <BookOpen className="h-3 w-3" />
                              Sources:
                            </p>
                            <div className="flex flex-wrap gap-1">
                              {message.sources.map((source, idx) => (
                                <Badge key={idx} variant="secondary" className="text-xs">
                                  {source}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </CardContent>
                      
                      {message.type === 'ganesha' && (
                        <CardFooter className="p-2 pt-0">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleSpeak(message)}
                            className="gap-2 text-xs"
                          >
                            {speakingMessageId === message.id && isSpeaking ? (
                              <>
                                <VolumeX className="h-4 w-4" />
                                Stop
                              </>
                            ) : (
                              <>
                                <Volume2 className="h-4 w-4" />
                                Listen
                              </>
                            )}
                          </Button>
                        </CardFooter>
                      )}
                    </Card>
                    <p className="text-xs text-muted-foreground mt-1 px-2">
                      {message.timestamp.toLocaleTimeString()}
                    </p>
                  </div>
                  
                  {message.type === 'user' && (
                    <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground flex-shrink-0">
                      <User className="h-5 w-5" />
                    </div>
                  )}
                </div>
              ))}
              
              {loading && (
                <div className="flex gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center text-white text-lg flex-shrink-0">
                    🙏
                  </div>
                  <Card className="bg-muted">
                    <CardContent className="p-4 flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span className="text-muted-foreground">Ganesha is thinking...</span>
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>
          )}
        </ScrollArea>

        {/* Input Area */}
        <div className="p-4 border-t">
          <form 
            onSubmit={(e) => { e.preventDefault(); handleAsk(); }}
            className="flex gap-2"
          >
            <Input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask your question..."
              disabled={loading}
              className="flex-1"
            />
            <Button type="submit" disabled={loading || !question.trim()} className="gap-2">
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Ask
            </Button>
          </form>
          <p className="text-xs text-muted-foreground mt-2 text-center">
            Answers are based on your curriculum materials. Ask about any topic from your classes!
          </p>
        </div>
      </Card>
    </div>
  );
}
