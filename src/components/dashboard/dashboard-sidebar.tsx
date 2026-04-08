"use client";

import {
  Sidebar,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
} from "@/components/ui/sidebar";
import {
  Users,
  School,
  FlaskConical,
  BarChart,
  LayoutDashboard,
  LogOut,
  FileText,
  BookOpen,
  ScrollText,
  Download,
  ClipboardList,
  Bot,
  Network,
  FolderOpen,
  Moon,
  Sun,
} from "lucide-react";
import { Icons } from "@/components/icons";
import { useAuth } from "@/hooks/use-auth";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useTheme } from "@/components/theme-provider";

const adminNav = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Overview" },
  { href: "/dashboard/users", icon: Users, label: "User Management" },
  { href: "/dashboard/subjects", icon: BookOpen, label: "Subject Management" },
  { href: "/dashboard/materials", icon: FolderOpen, label: "Subject Materials" },
  { href: "/dashboard/logs", icon: ScrollText, label: "System Logs" },
  { href: "/dashboard/export", icon: Download, label: "Data Export" },
];

// teachers dashboard: content analyzer, test generator and students analysis and manager
const teacherNav = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Overview" },
  { href: "/dashboard/classes", icon: School, label: "Student Manager" },
  { href: "/dashboard/materials", icon: FolderOpen, label: "Subject Materials" },
  { href: "/dashboard/content", icon: FlaskConical, label: "Content Analyzer" },
  { href: "/dashboard/worksheets", icon: FileText, label: "Test Generator" },
  { href: "/dashboard/progress", icon: BarChart, label: "Student Analysis" },
];

// student dashboard: tests, ask ganesha, concept visualizer, progress
const studentNav = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Overview" },
  { href: "/dashboard/classes", icon: School, label: "My Classes" },
  { href: "/dashboard/tests", icon: ClipboardList, label: "Tests" },
  { href: "/dashboard/ask-ganesha", icon: Bot, label: "Ask Ganesha" },
  { href: "/dashboard/concept-visualizer", icon: Network, label: "Concept Map" },
  { href: "/dashboard/progress", icon: BarChart, label: "My Progress" },
];

const navItemsByUserType = {
  admin: adminNav,
  teacher: teacherNav,
  student: studentNav,
};

export function DashboardSidebar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const navItems = user ? navItemsByUserType[user.user_type] : [];

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <Sidebar variant="sidebar" collapsible="icon" className="group-data-[variant=sidebar]:bg-sidebar group-data-[variant=sidebar]:text-sidebar-foreground">
      <SidebarHeader className="h-16 flex items-center justify-center p-2">
        <Link href="/dashboard" className="flex items-center gap-2">
            <Icons.logo className="w-10 h-10 rounded-lg" />
            <h1 className="text-xl font-headline font-semibold ml-2 text-sidebar-primary-foreground group-data-[collapsible=icon]:hidden">
              Sahayak
            </h1>
        </Link>
      </SidebarHeader>

      <SidebarMenu className="flex-1 p-2">
        {navItems.map((item) => (
          <SidebarMenuItem key={item.href}>
            <SidebarMenuButton
              asChild
              isActive={pathname.startsWith(item.href) && (item.href === '/dashboard' ? pathname === item.href : true)}
              tooltip={item.label}
            >
              <Link href={item.href}>
                <item.icon />
                <span>{item.label}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>

      <SidebarFooter className="p-2">
        <SidebarMenuItem>
          <SidebarMenuButton onClick={toggleTheme} tooltip={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}>
            {theme === 'dark' ? <Sun /> : <Moon />}
            <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
        <SidebarMenuItem>
            <SidebarMenuButton onClick={logout} tooltip="Logout">
              <LogOut />
              <span>Logout</span>
            </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarFooter>
    </Sidebar>
  );
}
