// User type for frontend use
export type User = {
  id: string;
  name: string;
  email: string;
  user_type: 'admin' | 'teacher' | 'student';
  avatar?: string;
  phone?: string;
  subject_ids?: string[];
  grade_level?: number; // For students
  teaching_grades?: number[]; // For teachers
  created_at?: string;
};

// API response types
export interface AuthResponse {
  message: string;
  user: User;
  token: string;
}

export interface ApiError {
  error: string;
}

// API functions
const API_BASE = '/api';

export async function loginUser(email: string, password: string): Promise<AuthResponse> {
  const response = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.error || 'Login failed');
  }
  
  return data;
}

export async function signupUser(
  name: string,
  email: string,
  password: string,
  user_type: 'student' | 'teacher',
  phone?: string,
  subject_ids?: string[],
  grade_level?: number,
  teaching_grades?: number[]
): Promise<AuthResponse> {
  const response = await fetch(`${API_BASE}/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ 
      name, 
      email, 
      password, 
      user_type, 
      phone, 
      subject_ids,
      grade_level,
      teaching_grades
    }),
  });
  
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.error || 'Signup failed');
  }
  
  return data;
}

export async function logoutUser(): Promise<void> {
  await fetch(`${API_BASE}/auth/logout`, { method: 'POST' });
}

export async function getCurrentUser(): Promise<User | null> {
  try {
    const response = await fetch(`${API_BASE}/auth/me`);
    
    if (!response.ok) {
      return null;
    }
    
    const data = await response.json();
    return data.user;
  } catch {
    return null;
  }
}

