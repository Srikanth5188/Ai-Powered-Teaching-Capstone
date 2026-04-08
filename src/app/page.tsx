import { Button } from "@/components/ui/button";
import { Icons } from "@/components/icons";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GraduationCap, BookOpen, ClipboardList, BarChart, Brain, Users, Bot, Network, Sparkles } from "lucide-react";

export default function Home() {
  return (
    <main className="min-h-screen">
      {/* Hero Section with background image */}
      <section className="hero-gradient min-h-[90vh] flex items-center justify-center px-4 sm:px-6 lg:px-8 pt-16">
        <div className="max-w-4xl mx-auto text-center relative z-10">
          {/* Glassmorphism card for text readability */}
          <div className="hero-card px-8 py-12 sm:px-12 sm:py-16 rounded-3xl">
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-headline font-bold mb-6 tracking-tight text-white">
              Welcome to <span className="text-gradient-sahayak">Sahayak</span>
            </h1>
            <p className="mt-6 max-w-2xl mx-auto text-lg sm:text-xl text-white/90 leading-relaxed">
              Your AI-powered teaching assistant designed for multi-grade classrooms in India. 
              Create dynamic, culturally relevant educational content and transform learning experiences.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
              <Button asChild size="lg" className="text-lg px-10 py-6 bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 border-0 shadow-xl shadow-orange-500/25 text-white font-semibold">
                <Link href="/signup">Get Started Free</Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="text-lg px-10 py-6 bg-white/10 backdrop-blur-sm border-white/30 hover:bg-white/20 text-white font-semibold">
                <Link href="/login">Already have an account?</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-background to-secondary/30 dark:from-background dark:to-secondary/10">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4">
              <Sparkles className="h-4 w-4" />
              Powerful Features
            </span>
            <h2 className="text-4xl font-bold gradient-text mb-4">Everything You Need</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
              Whether you're a teacher creating content or a student learning, Sahayak has tools designed for you.
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Card className="group bg-card/80 backdrop-blur-sm border-border/50 hover:shadow-xl hover:shadow-primary/5 hover:border-primary/30 transition-all duration-300">
              <CardHeader>
                <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                  <Brain className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>AI Content Generation</CardTitle>
                <CardDescription>Generate culturally relevant content, worksheets, and visual aids using Google's Gemini AI</CardDescription>
              </CardHeader>
            </Card>
            
            <Card className="group bg-card/80 backdrop-blur-sm border-border/50 hover:shadow-xl hover:shadow-primary/5 hover:border-primary/30 transition-all duration-300">
              <CardHeader>
                <div className="h-12 w-12 rounded-xl bg-accent/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                  <ClipboardList className="h-6 w-6 text-accent" />
                </div>
                <CardTitle>Smart Assessments</CardTitle>
                <CardDescription>Create AI-powered tests with automatic grading and detailed performance analytics</CardDescription>
              </CardHeader>
            </Card>
            
            <Card className="group bg-card/80 backdrop-blur-sm border-border/50 hover:shadow-xl hover:shadow-primary/5 hover:border-primary/30 transition-all duration-300">
              <CardHeader>
                <div className="h-12 w-12 rounded-xl bg-chart-3/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                  <BarChart className="h-6 w-6 text-chart-3" />
                </div>
                <CardTitle>Progress Tracking</CardTitle>
                <CardDescription>Track student performance and get detailed analytics on learning outcomes</CardDescription>
              </CardHeader>
            </Card>
            
            <Card className="group bg-card/80 backdrop-blur-sm border-border/50 hover:shadow-xl hover:shadow-primary/5 hover:border-primary/30 transition-all duration-300">
              <CardHeader>
                <div className="h-12 w-12 rounded-xl bg-chart-4/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                  <BookOpen className="h-6 w-6 text-chart-4" />
                </div>
                <CardTitle>Multi-Language Support</CardTitle>
                <CardDescription>Content in Hindi, Tamil, Telugu, and English with text-to-speech functionality</CardDescription>
              </CardHeader>
            </Card>
            
            <Card className="group bg-card/80 backdrop-blur-sm border-border/50 hover:shadow-xl hover:shadow-primary/5 hover:border-primary/30 transition-all duration-300">
              <CardHeader>
                <div className="h-12 w-12 rounded-xl bg-chart-5/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                  <Bot className="h-6 w-6 text-chart-5" />
                </div>
                <CardTitle>Ask Ganesha AI</CardTitle>
                <CardDescription>Get instant AI-powered explanations and answers to any educational question</CardDescription>
              </CardHeader>
            </Card>
            
            <Card className="group bg-card/80 backdrop-blur-sm border-border/50 hover:shadow-xl hover:shadow-primary/5 hover:border-primary/30 transition-all duration-300">
              <CardHeader>
                <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                  <Network className="h-6 w-6 text-primary" />
                </div>
                <CardTitle>Concept Visualizer</CardTitle>
                <CardDescription>Visualize complex topics with interactive mind maps and concept diagrams</CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* User Types Section */}
      <section className="py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl font-bold text-center mb-4 gradient-text">Who is Sahayak for?</h2>
          <p className="text-center text-muted-foreground mb-16 max-w-2xl mx-auto text-lg">
            Designed for every member of the educational ecosystem
          </p>
          
          <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
            {/* Student Card */}
            <Card className="relative overflow-hidden border-2 border-border/50 hover:border-primary/50 transition-all duration-300 bg-gradient-to-br from-card to-card/80 backdrop-blur-sm group">
              <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-primary/20 to-accent/20 rounded-bl-full blur-2xl group-hover:scale-110 transition-transform"></div>
              <CardHeader>
                <CardTitle className="text-2xl flex items-center gap-3">
                  <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <GraduationCap className="h-6 w-6 text-primary" />
                  </div>
                  For Students
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-3 text-muted-foreground">
                  <li className="flex items-center gap-3">
                    <span className="h-2 w-2 rounded-full bg-gradient-to-r from-primary to-accent"></span>
                    Join classes and access shared learning materials
                  </li>
                  <li className="flex items-center gap-3">
                    <span className="h-2 w-2 rounded-full bg-gradient-to-r from-primary to-accent"></span>
                    Take AI-powered tests and track your progress
                  </li>
                  <li className="flex items-center gap-3">
                    <span className="h-2 w-2 rounded-full bg-gradient-to-r from-primary to-accent"></span>
                    Get instant help from Ask Ganesha AI assistant
                  </li>
                  <li className="flex items-center gap-3">
                    <span className="h-2 w-2 rounded-full bg-gradient-to-r from-primary to-accent"></span>
                    Visualize complex concepts with interactive maps
                  </li>
                </ul>
                <Button asChild className="w-full mt-6 py-6 bg-gradient-to-r from-primary to-accent hover:opacity-90" variant="default">
                  <Link href="/signup?type=student">Sign up as Student</Link>
                </Button>
              </CardContent>
            </Card>

            {/* Teacher Card */}
            <Card className="relative overflow-hidden border-2 border-border/50 hover:border-accent/50 transition-all duration-300 bg-gradient-to-br from-card to-card/80 backdrop-blur-sm group">
              <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-accent/20 to-chart-4/20 rounded-bl-full blur-2xl group-hover:scale-110 transition-transform"></div>
              <CardHeader>
                <CardTitle className="text-2xl flex items-center gap-3">
                  <div className="h-12 w-12 rounded-xl bg-accent/10 flex items-center justify-center">
                    <BookOpen className="h-6 w-6 text-accent" />
                  </div>
                  For Teachers
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-3 text-muted-foreground">
                  <li className="flex items-center gap-3">
                    <span className="h-2 w-2 rounded-full bg-gradient-to-r from-accent to-chart-4"></span>
                    Create and manage multiple classes effortlessly
                  </li>
                  <li className="flex items-center gap-3">
                    <span className="h-2 w-2 rounded-full bg-gradient-to-r from-accent to-chart-4"></span>
                    Generate AI-powered tests and worksheets
                  </li>
                  <li className="flex items-center gap-3">
                    <span className="h-2 w-2 rounded-full bg-gradient-to-r from-accent to-chart-4"></span>
                    Analyze content with smart RAG-powered tools
                  </li>
                  <li className="flex items-center gap-3">
                    <span className="h-2 w-2 rounded-full bg-gradient-to-r from-accent to-chart-4"></span>
                    Monitor student progress with detailed analytics
                  </li>
                </ul>
                <Button asChild className="w-full mt-6 py-6 bg-gradient-to-r from-accent to-chart-4 hover:opacity-90" variant="default">
                  <Link href="/signup?type=teacher">Sign up as Teacher</Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-4 bg-gradient-to-b from-sidebar-background to-black text-sidebar-foreground">
        <div className="max-w-7xl mx-auto text-center">
          <div className="flex justify-center items-center gap-3 mb-6">
            <Icons.logo className="h-10 w-10 rounded-lg" />
            <span className="font-headline font-bold text-2xl">Sahayak</span>
          </div>
          <p className="text-muted-foreground text-sm mb-2">
            Developed for educational purposes at Kalasalingam University
          </p>
          <p className="text-muted-foreground/60 text-xs">
            Empowering Teachers, Transforming Education 🚀
          </p>
        </div>
      </footer>
    </main>
  );
}
