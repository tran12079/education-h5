import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export interface Course {
  id: string
  title: string
  description: string | null
  cover_url: string | null
  category: string | null
  created_at?: string
}

export interface CourseInput {
  title: string
  description?: string | null
  cover_url?: string | null
  category?: string | null
}

export interface LessonContent {
  title?: string
  subtitle?: string
  content?: string
  video_url?: string
  image_url?: string
  description?: string
  steps?: string[]
  question?: string
  options?: string[]
  correct_answer?: number
}

export interface Lesson {
  id: string
  course_id: string
  page_order: number
  type: 'cover' | 'text' | 'video' | 'quiz' | 'image' | 'sop'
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
      .select('id, title, description, cover_url, category, created_at')
      .order('created_at', { ascending: true })
    if (error) throw error
    return (data ?? []) as Course[]
  },

  async getCourse(courseId: string): Promise<Course> {
    const { data, error } = await supabase
      .from('courses')
      .select('id, title, description, cover_url, category, created_at')
      .eq('id', courseId)
      .single()
    if (error) throw error
    return data as Course
  },

  async createCourse(input: CourseInput): Promise<Course> {
    const { data, error } = await supabase
      .from('courses')
      .insert({
        title: input.title,
        description: input.description ?? null,
        cover_url: input.cover_url ?? null,
        category: input.category ?? '技術培訓',
      })
      .select('id, title, description, cover_url, category, created_at')
      .single()
    if (error) throw error
    return data as Course
  },

  async updateCourse(courseId: string, input: CourseInput): Promise<Course> {
    const { data, error } = await supabase
      .from('courses')
      .update({
        title: input.title,
        description: input.description ?? null,
        cover_url: input.cover_url ?? null,
        category: input.category ?? '技術培訓',
      })
      .eq('id', courseId)
      .select('id, title, description, cover_url, category, created_at')
      .single()
    if (error) throw error
    return data as Course
  },

  async deleteCourse(courseId: string): Promise<void> {
    await supabase.from('lessons').delete().eq('course_id', courseId)
    const { error } = await supabase.from('courses').delete().eq('id', courseId)
    if (error) throw error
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

  async getLessonCount(courseId: string): Promise<number> {
    const { count, error } = await supabase
      .from('lessons')
      .select('id', { count: 'exact', head: true })
      .eq('course_id', courseId)
    if (error) throw error
    return count ?? 0
  },

  async createLesson(courseId: string, pageOrder: number, type: Lesson['type'], content: LessonContent): Promise<Lesson> {
    const { data, error } = await supabase
      .from('lessons')
      .insert({ course_id: courseId, page_order: pageOrder, type, content })
      .select('id, course_id, page_order, type, content')
      .single()
    if (error) throw error
    return data as Lesson
  },

  async updateLesson(lessonId: string, type: Lesson['type'], content: LessonContent): Promise<Lesson> {
    const { data, error } = await supabase
      .from('lessons')
      .update({ type, content })
      .eq('id', lessonId)
      .select('id, course_id, page_order, type, content')
      .single()
    if (error) throw error
    return data as Lesson
  },

  async deleteLesson(lessonId: string): Promise<void> {
    const { error } = await supabase.from('lessons').delete().eq('id', lessonId)
    if (error) throw error
  },

  async moveLesson(lessonId: string, newOrder: number): Promise<void> {
    const { error } = await supabase
      .from('lessons')
      .update({ page_order: newOrder })
      .eq('id', lessonId)
    if (error) throw error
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
