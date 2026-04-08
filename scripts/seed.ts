/**
 * Database Seed Script for Sahayak
 * 
 * Run with: npx ts-node scripts/seed.ts
 * Or: npm run seed (after adding script to package.json)
 * 
 * This script creates:
 * - 1 Admin user
 * - 2 Teachers with assigned subjects
 * - 2 Students
 * - 5 Subjects
 * - Classes for each teacher
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/sahayak_db';

// Import models - we need to define schemas here since we're running outside Next.js
const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, trim: true, lowercase: true },
  password: { type: String, required: true },
  user_type: { type: String, enum: ['student', 'teacher', 'admin'], required: true },
  phone: { type: String, trim: true },
  subject_ids: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Subject' }],
  grade_level: { type: Number, min: 1, max: 12 }, // For students
  teaching_grades: [{ type: Number, min: 1, max: 12 }], // For teachers
  avatar: { type: String, default: '' },
  created_at: { type: Date, default: Date.now },
});

const SubjectSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, unique: true },
  description: { type: String, trim: true, default: '' },
  grade_levels: [{ type: String, trim: true }],
  image_url: { type: String, default: '' },
  created_at: { type: Date, default: Date.now },
});

const ClassSchema = new mongoose.Schema({
  teacher_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  teacher_name: { type: String, required: true, trim: true },
  subject_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  class_name: { type: String, required: true, trim: true },
  description: { type: String, trim: true, default: '' },
  grade_level: { type: Number, min: 1, max: 12, required: true }, // Grade level for the class
  students: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  created_at: { type: Date, default: Date.now },
});

// Use bcryptjs for password hashing
import bcrypt from 'bcryptjs';

async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

async function seed() {
  try {
    console.log('🌱 Starting database seed...\n');
    
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');
    
    // Get or create models
    const User = mongoose.models.User || mongoose.model('User', UserSchema);
    const Subject = mongoose.models.Subject || mongoose.model('Subject', SubjectSchema);
    const Class = mongoose.models.Class || mongoose.model('Class', ClassSchema);
    
    // Clear existing data
    console.log('🗑️  Clearing existing data...');
    await User.deleteMany({});
    await Subject.deleteMany({});
    await Class.deleteMany({});
    
    // Also clear other collections using native MongoDB driver
    const db = mongoose.connection.db!;
    const collections = ['joinrequests', 'contents', 'subjectmaterials', 'tests', 'testsubmissions', 'logs', 'progresses'];
    for (const collectionName of collections) {
      try {
        await db.collection(collectionName).deleteMany({});
        console.log(`   Cleared ${collectionName}`);
      } catch (e) {
        // Collection might not exist, that's okay
      }
    }
    console.log('✅ Cleared all existing data\n');
    
    // Create Subjects
    console.log('📚 Creating subjects...');
    const subjectsData = [
      { name: 'Mathematics', description: 'Algebra, Geometry, Trigonometry, Calculus', grade_levels: ['6', '7', '8', '9', '10'] },
      { name: 'Science', description: 'Physics, Chemistry, Biology fundamentals', grade_levels: ['6', '7', '8', '9', '10'] },
      { name: 'English', description: 'Grammar, Literature, Writing skills', grade_levels: ['6', '7', '8', '9', '10'] },
      { name: 'Hindi', description: 'Hindi language and literature', grade_levels: ['6', '7', '8', '9', '10'] },
      { name: 'Social Studies', description: 'History, Geography, Civics', grade_levels: ['6', '7', '8', '9', '10'] },
    ];
    
    const subjects = await Subject.insertMany(subjectsData);
    console.log(`✅ Created ${subjects.length} subjects\n`);
    
    // Create Admin
    console.log('👤 Creating admin user...');
    const adminPassword = await hashPassword('thisyanth1');
    const admin = await User.create({
      name: 'Admin User',
      email: 'thisyanthpolice@gmail.com',
      password: adminPassword,
      user_type: 'admin',
      phone: '9876543210',
      subject_ids: [],
    });
    console.log(`✅ Created admin: ${admin.email}\n`);
    
    // Create Teachers
    console.log('👨‍🏫 Creating teachers...');
    const teacher1Password = await hashPassword('teacher1');
    const teacher2Password = await hashPassword('teacher2');
    
    const teacher1 = await User.create({
      name: 'Priya Sharma',
      email: 'sharma@klu.ac.in',
      password: teacher1Password,
      user_type: 'teacher',
      phone: '9876543211',
      subject_ids: [subjects[0]._id, subjects[1]._id], // Math & Science
      teaching_grades: [6, 7, 8, 9, 10], // Teaches grades 6-10
    });
    
    const teacher2 = await User.create({
      name: 'Rajesh Gupta',
      email: 'gupta@klu.ac.in',
      password: teacher2Password,
      user_type: 'teacher',
      phone: '9876543212',
      subject_ids: [subjects[2]._id, subjects[3]._id], // English & Hindi
      teaching_grades: [6, 7, 8, 9, 10], // Teaches grades 6-10
    });
    console.log(`✅ Created teachers: ${teacher1.email}, ${teacher2.email}\n`);
    
    // Create Students
    console.log('👨‍🎓 Creating students...');
    const student1Password = await hashPassword('student1');
    const student2Password = await hashPassword('student2');
    const student3Password = await hashPassword('student3');
    
    const student1 = await User.create({
      name: 'Aarav Kumar',
      email: '99220040001@klu.ac.in',
      password: student1Password,
      user_type: 'student',
      phone: '9876543213',
      grade_level: 8, // Grade 8 student
    });
    
    const student2 = await User.create({
      name: 'Sneha Patel',
      email: '99220040002@klu.ac.in',
      password: student2Password,
      user_type: 'student',
      phone: '9876543214',
      grade_level: 9, // Grade 9 student
    });
    
    const student3 = await User.create({
      name: 'Rahul Singh',
      email: '99220040003@klu.ac.in',
      password: student3Password,
      user_type: 'student',
      phone: '9876543215',
      grade_level: 6, // Grade 6 student
    });
    console.log(`✅ Created students: ${student1.email} (Grade 8), ${student2.email} (Grade 9), ${student3.email} (Grade 6)\n`);
    
    // Create Classes for multiple grades
    console.log('🏫 Creating classes...');
    
    // Grade 6 Classes
    const class0a = await Class.create({
      teacher_id: teacher1._id,
      teacher_name: teacher1.name,
      subject_id: subjects[0]._id,
      class_name: 'Grade 6 - Mathematics',
      description: 'Basic mathematics for 6th grade',
      grade_level: 6,
      students: [],
    });
    
    const class0b = await Class.create({
      teacher_id: teacher1._id,
      teacher_name: teacher1.name,
      subject_id: subjects[1]._id,
      class_name: 'Grade 6 - Science',
      description: 'Introduction to Science for 6th grade',
      grade_level: 6,
      students: [],
    });
    
    const class0c = await Class.create({
      teacher_id: teacher2._id,
      teacher_name: teacher2.name,
      subject_id: subjects[2]._id,
      class_name: 'Grade 6 - English',
      description: 'English basics for 6th grade',
      grade_level: 6,
      students: [],
    });
    
    const class0d = await Class.create({
      teacher_id: teacher2._id,
      teacher_name: teacher2.name,
      subject_id: subjects[3]._id,
      class_name: 'Grade 6 - Hindi',
      description: 'Hindi basics for 6th grade',
      grade_level: 6,
      students: [],
    });
    
    // Grade 8 Classes
    const class1 = await Class.create({
      teacher_id: teacher1._id,
      teacher_name: teacher1.name,
      subject_id: subjects[0]._id,
      class_name: 'Grade 8 - Mathematics',
      description: 'Advanced mathematics covering algebra and geometry',
      grade_level: 8,
      students: [student1._id],
    });
    
    const class2 = await Class.create({
      teacher_id: teacher1._id,
      teacher_name: teacher1.name,
      subject_id: subjects[1]._id,
      class_name: 'Grade 8 - Science',
      description: 'Exploring concepts in Physics, Chemistry, and Biology',
      grade_level: 8,
      students: [student1._id],
    });
    
    const class3 = await Class.create({
      teacher_id: teacher2._id,
      teacher_name: teacher2.name,
      subject_id: subjects[2]._id,
      class_name: 'Grade 8 - English',
      description: 'English language and literature',
      grade_level: 8,
      students: [],
    });
    
    const class4 = await Class.create({
      teacher_id: teacher2._id,
      teacher_name: teacher2.name,
      subject_id: subjects[3]._id,
      class_name: 'Grade 8 - Hindi',
      description: 'Hindi language and grammar',
      grade_level: 8,
      students: [],
    });
    
    // Grade 9 Classes
    const class5 = await Class.create({
      teacher_id: teacher1._id,
      teacher_name: teacher1.name,
      subject_id: subjects[0]._id,
      class_name: 'Grade 9 - Mathematics',
      description: 'Intermediate mathematics with trigonometry',
      grade_level: 9,
      students: [student2._id],
    });
    
    const class6 = await Class.create({
      teacher_id: teacher1._id,
      teacher_name: teacher1.name,
      subject_id: subjects[1]._id,
      class_name: 'Grade 9 - Science',
      description: 'Advanced Physics, Chemistry, and Biology concepts',
      grade_level: 9,
      students: [student2._id],
    });
    
    const class7 = await Class.create({
      teacher_id: teacher2._id,
      teacher_name: teacher2.name,
      subject_id: subjects[2]._id,
      class_name: 'Grade 9 - English',
      description: 'English literature and advanced grammar',
      grade_level: 9,
      students: [],
    });
    
    const class8 = await Class.create({
      teacher_id: teacher2._id,
      teacher_name: teacher2.name,
      subject_id: subjects[3]._id,
      class_name: 'Grade 9 - Hindi',
      description: 'Hindi literature and composition',
      grade_level: 9,
      students: [],
    });
    
    // Grade 10 Classes
    const class9 = await Class.create({
      teacher_id: teacher1._id,
      teacher_name: teacher1.name,
      subject_id: subjects[0]._id,
      class_name: 'Grade 10 - Mathematics',
      description: 'Board exam preparation mathematics',
      grade_level: 10,
      students: [],
    });
    
    const class10 = await Class.create({
      teacher_id: teacher1._id,
      teacher_name: teacher1.name,
      subject_id: subjects[1]._id,
      class_name: 'Grade 10 - Science',
      description: 'Board exam preparation science',
      grade_level: 10,
      students: [],
    });
    
    console.log(`✅ Created 14 classes (Grade 6, 8, 9, and 10)\n`);
    
    console.log('='.repeat(50));
    console.log('🎉 Database seeded successfully!');
    console.log('='.repeat(50));
    console.log('\n📋 Login Credentials:');
    console.log('-'.repeat(50));
    console.log('Admin:   thisyanthpolice@gmail.com / thisyanth1');
    console.log('Teacher: sharma@klu.ac.in / teacher1 (teaches grades 6-10)');
    console.log('Teacher: gupta@klu.ac.in / teacher2 (teaches grades 6-10)');
    console.log('Student: 99220040001@klu.ac.in / student1 (Grade 8)');
    console.log('Student: 99220040002@klu.ac.in / student2 (Grade 9)');
    console.log('Student: 99220040003@klu.ac.in / student3 (Grade 6)');
    console.log('-'.repeat(50));
    
  } catch (error) {
    console.error('❌ Seed error:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('\n👋 Disconnected from MongoDB');
    process.exit(0);
  }
}

seed();
