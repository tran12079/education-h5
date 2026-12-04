import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export interface Course {
  id: string
  title: string
  description: string | null
  cover_url: string | null
  created_at?: string
}

export interface LessonContent {
  title?: string
  subtitle?: string
  content?: string
  video_url?: string
  question?: string
  options?: string[]
  correct_answer?: number
}

export interface Lesson {
  id: string
  course_id: string
  page_order: number
  type: 'cover' | 'text' | 'video' | 'quiz'
  content: LessonContent
}

export interface ProgressRow {
  id?: string
  email: string
  course_id: string
  current_page: number
  is_completed: boolean
}

export const coursesAPI = {
  async getCourses(): Promise<Course[]> {
    const { data, error } = await supabase
      .from('courses')
      .select('id, title, description, cover_url, created_at')
      .order('created_at', { ascending: true })
    if (error) throw error
    return (data ?? []) as Course[]
  },

  async getCourse(courseId: string): Promise<Course> {
    const { data, error } = await supabase
      .from('courses')
      .select('id, title, description, cover_url, created_at')
      .eq('id', courseId)
      .single()
    if (error) throw error
    return data as Course
  },
}

export const lessonsAPI = {
  async getLessons(courseId: string): Promise<Lesson[]> {
    const { data, error } = await supabase
      .from('lessons')
      .select('id, course_id, page_order, type, content')
      .eq('course_id', courseId)
      .order('page_order', { ascending: true })
    if (error) throw error
    return (data ?? []) as Lesson[]
  },
}

export const progressAPI = {
  async getProgress(email: string, courseId: string): Promise<ProgressRow | null> {
    const { data, error } = await supabase
      .from('user_progress')
      .select('id, email, course_id, current_page, is_completed')
      .eq('email', email)
      .eq('course_id', courseId)
      .maybeSingle()
    if (error) throw error
    return (data ?? null) as ProgressRow | null
  },

  async createProgress(email: string, courseId: string): Promise<ProgressRow> {
    const { data, error } = await supabase
      .from('user_progress')
      .insert({ email, course_id: courseId, current_page: 0, is_completed: false })
      .select('id, email, course_id, current_page, is_completed')
      .single()
    if (error) throw error
    return data as ProgressRow
  },

  async updateProgress(
    email: string,
    courseId: string,
    currentPage: number,
    isCompleted: boolean = false,
  ): Promise<void> {
    const { error } = await supabase
      .from('user_progress')
      .upsert(
        { email, course_id: courseId, current_page: currentPage, is_completed: isCompleted },
        { onConflict: 'email,course_id' },
      )
    if (error) throw error
  },
}
