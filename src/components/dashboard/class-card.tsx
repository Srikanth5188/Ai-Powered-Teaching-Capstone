import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
  } from "@/components/ui/card";
  import { Button } from "@/components/ui/button";
  import type { Class } from "@/lib/data";
  import type { User } from "@/lib/auth";
  import { getUserById } from "@/lib/auth";
  import { Badge } from "../ui/badge";
  
  type ClassCardProps = {
    classData: Class;
    role: User['role'];
  };
  
  export function ClassCard({ classData, role }: ClassCardProps) {
    const teacher = getUserById(classData.teacherId);
  
    return (
      <Card className="flex flex-col">
        <CardHeader>
          <CardTitle>{classData.name}</CardTitle>
          <CardDescription>
            {teacher ? `Taught by ${teacher.name}` : "Unknown Teacher"}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex-grow">
          <Badge variant="outline">{classData.subject}</Badge>
          <p className="mt-4 text-sm text-muted-foreground">{classData.description}</p>
        </CardContent>
        <CardFooter>
          <Button className="w-full">
            {role === 'teacher' ? 'Manage Class' : 'View Details'}
          </Button>
        </CardFooter>
      </Card>
    );
  }
  