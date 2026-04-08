import { LoginForm } from "@/components/dashboard/login-form";
import { Icons } from "@/components/icons";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8 pt-20 bg-gradient-to-br from-background via-secondary/30 to-background dark:from-background dark:via-primary/5 dark:to-background">
      <div className="w-full max-w-md relative">
        {/* Decorative gradient blobs */}
        <div className="absolute -top-20 -left-20 w-40 h-40 bg-primary/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-20 -right-20 w-40 h-40 bg-accent/20 rounded-full blur-3xl"></div>
        
        <Card className="shadow-2xl border-border/50 backdrop-blur-sm bg-card/95 relative">
          <CardHeader className="items-center text-center">
             <Icons.logo className="h-20 w-20 mb-4 rounded-xl" />
            <CardTitle className="text-2xl gradient-text">Login to Sahayak</CardTitle>
            <CardDescription>Enter your credentials to access your dashboard.</CardDescription>
          </CardHeader>
          <CardContent>
            <LoginForm />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
