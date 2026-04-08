"use client";

import Link from "next/link";
import { Button } from "./ui/button";
import { Icons } from "./icons";
import { useAuth } from "@/hooks/use-auth";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "./theme-toggle";

export function Navbar() {
    const { user, logout } = useAuth();
    const pathname = usePathname();

    if (pathname.startsWith('/dashboard')) {
        return null;
    }

    return (
        <nav className="fixed top-0 left-0 right-0 z-50 flex h-16 items-center justify-between px-4 md:px-8 bg-background/80 backdrop-blur-lg border-b border-border/40">
            <Link href="/" className="flex items-center gap-2 font-bold font-headline text-lg">
                <Icons.logo className="h-10 w-10 rounded-lg" />
                <span className="gradient-text">Sahayak</span>
            </Link>
            <div className="flex items-center gap-2">
                <ThemeToggle />
                {user ? (
                    <>
                        <Button asChild variant="ghost">
                            <Link href="/dashboard">Dashboard</Link>
                        </Button>
                        <Button onClick={logout}>Logout</Button>
                    </>
                ) : (
                    <>
                        <Button asChild variant="ghost">
                            <Link href="/login">Login</Link>
                        </Button>
                        <Button asChild>
                            <Link href="/signup">Sign Up</Link>
                        </Button>
                    </>
                )}
            </div>
        </nav>
    );
}
