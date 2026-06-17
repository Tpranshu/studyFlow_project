import { supabase } from '../lib/supabase'

// Notes Service
export const notesService = {
  async getAll(userId) {
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) throw error
    return data
  },

  async getById(id) {
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .eq('id', id)
      .single()

    if (error) throw error
    return data
  },

  async create(note) {
    const { data, error } = await supabase
      .from('notes')
      .insert([note])
      .select()
      .single()

    if (error) throw error
    return data
  },

  async update(id, updates) {
    const { data, error } = await supabase
      .from('notes')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  async delete(id) {
    const { error } = await supabase
      .from('notes')
      .delete()
      .eq('id', id)

    if (error) throw error
  },

  async search(userId, query) {
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .eq('user_id', userId)
      .or(`title.ilike.%${query}%,description.ilike.%${query}%`)
      .order('created_at', { ascending: false })

    if (error) throw error
    return data
  },

  async uploadFile(file, userId) {
    const bucketName = 'notes'
    const fileExt = file.name.split('.').pop()
    const fileName = `${userId}/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${fileExt}`

    const { error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(fileName, file)

    if (uploadError) throw uploadError

    const { data: { publicUrl } } = supabase.storage
      .from(bucketName)
      .getPublicUrl(fileName)

    return { path: fileName, url: publicUrl }
  },

  async deleteFile(path) {
    const { error } = await supabase.storage
      .from('notes')
      .remove([path])

    if (error) throw error
  }
}

// Quizzes Service
export const quizzesService = {
  async getAll(userId) {
    const { data, error } = await supabase
      .from('quizzes')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) throw error
    return data
  },

  async getById(id) {
    const { data, error } = await supabase
      .from('quizzes')
      .select('*')
      .eq('id', id)
      .single()

    if (error) throw error
    return data
  },

  async create(quiz) {
    const { data, error } = await supabase
      .from('quizzes')
      .insert([quiz])
      .select()
      .single()

    if (error) throw error
    return data
  },

  async update(id, updates) {
    const { data, error } = await supabase
      .from('quizzes')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  async delete(id) {
    const { error } = await supabase
      .from('quizzes')
      .delete()
      .eq('id', id)

    if (error) throw error
  },

  async saveAttempt(attempt) {
    const { data, error } = await supabase
      .from('quiz_attempts')
      .insert([attempt])
      .select()
      .single()

    if (error) throw error
    return data
  },

  async getAttempts(userId, quizId) {
    const { data, error } = await supabase
      .from('quiz_attempts')
      .select('*')
      .eq('user_id', userId)
      .eq('quiz_id', quizId)
      .order('created_at', { ascending: false })

    if (error) throw error
    return data
  }
}

// Tasks Service
export const tasksService = {
  async getAll(userId) {
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) throw error
    return data
  },

  async getPending(userId) {
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', userId)
      .neq('status', 'completed')
      .order('due_date', { ascending: true })

    if (error) throw error
    return data
  },

  async getToday(userId) {
    const today = new Date().toISOString().split('T')[0]
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', userId)
      .eq('due_date', today)
      .order('created_at', { ascending: false })

    if (error) throw error
    return data
  },

  async create(task) {
    const { data, error } = await supabase
      .from('tasks')
      .insert([task])
      .select()
      .single()

    if (error) throw error
    return data
  },

  async update(id, updates) {
    const { data, error } = await supabase
      .from('tasks')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  async delete(id) {
    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', id)

    if (error) throw error
  },

  async markComplete(id) {
    const { data, error } = await supabase
      .from('tasks')
      .update({ status: 'completed', completed_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  }
}

// Chat History Service
export const chatService = {
  async getAll(userId) {
    const { data, error } = await supabase
      .from('chat_history')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) throw error
    return data
  },

  async getById(id) {
    const { data, error } = await supabase
      .from('chat_history')
      .select('*')
      .eq('id', id)
      .single()

    if (error) throw error
    return data
  },

  async create(chat) {
    const { data, error } = await supabase
      .from('chat_history')
      .insert([chat])
      .select()
      .single()

    if (error) throw error
    return data
  },

  async update(id, updates) {
    const { data, error } = await supabase
      .from('chat_history')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  async delete(id) {
    const { error } = await supabase
      .from('chat_history')
      .delete()
      .eq('id', id)

    if (error) throw error
  }
}

// Performance Stats Service
export const statsService = {
  async get(userId, days = 30) {
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)

    const { data, error } = await supabase
      .from('performance_stats')
      .select('*')
      .eq('user_id', userId)
      .gte('date', startDate.toISOString().split('T')[0])
      .order('date', { ascending: true })

    if (error) throw error
    return data
  },

  async getToday(userId) {
    const today = new Date().toISOString().split('T')[0]
    const { data, error } = await supabase
      .from('performance_stats')
      .select('*')
      .eq('user_id', userId)
      .eq('date', today)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return data
  },

  async upsert(userId, updates) {
    const today = new Date().toISOString().split('T')[0]

    const { data: existing } = await supabase
      .from('performance_stats')
      .select('*')
      .eq('user_id', userId)
      .eq('date', today)
      .single()

    if (existing) {
      const { data, error } = await supabase
        .from('performance_stats')
        .update(updates)
        .eq('id', existing.id)
        .select()
        .single()

      if (error) throw error
      return data
    } else {
      const { data, error } = await supabase
        .from('performance_stats')
        .insert([{ user_id: userId, date: today, ...updates }])
        .select()
        .single()

      if (error) throw error
      return data
    }
  },

  async incrementNotes(userId) {
    const today = await this.getToday(userId)
    return this.upsert(userId, {
      notes_uploaded: (today?.notes_uploaded || 0) + 1
    })
  },

  async incrementQuiz(userId, score) {
    const today = await this.getToday(userId)
    const scores = today?.quiz_scores || []
    scores.push(score)

    return this.upsert(userId, {
      quizzes_taken: (today?.quizzes_taken || 0) + 1,
      quiz_scores: scores
    })
  },

  async incrementTasks(userId) {
    const today = await this.getToday(userId)
    return this.upsert(userId, {
      tasks_completed: (today?.tasks_completed || 0) + 1
    })
  },

  async addStudyMinutes(userId, minutes) {
    const today = await this.getToday(userId)
    return this.upsert(userId, {
      study_minutes: (today?.study_minutes || 0) + minutes
    })
  }
}

// Achievements Service
export const achievementsService = {
  async getAll(userId) {
    const { data, error } = await supabase
      .from('achievements')
      .select('*')
      .eq('user_id', userId)
      .order('earned_at', { ascending: false })

    if (error) throw error
    return data
  },

  async earn(userId, achievement) {
    const { data, error } = await supabase
      .from('achievements')
      .upsert([{
        user_id: userId,
        ...achievement
      }], { onConflict: 'user_id,type' })
      .select()
      .single()

    if (error) throw error
    return data
  },

  async check(userId, stats) {
    const achievements = []

    // Define achievement rules
    const rules = [
      { type: 'first_note', title: 'First Steps', description: 'Uploaded your first note', condition: stats.notesCount >= 1, icon: '📝' },
      { type: 'notes_10', title: 'Note Taker', description: 'Uploaded 10 notes', condition: stats.notesCount >= 10, icon: '📚' },
      { type: 'notes_50', title: 'Knowledge Collector', description: 'Uploaded 50 notes', condition: stats.notesCount >= 50, icon: '🎓' },
      { type: 'first_quiz', title: 'Quiz Starter', description: 'Completed your first quiz', condition: stats.quizCount >= 1, icon: '✅' },
      { type: 'quiz_10', title: 'Quiz Master', description: 'Completed 10 quizzes', condition: stats.quizCount >= 10, icon: '🏆' },
      { type: 'streak_7', title: 'Week Warrior', description: '7-day study streak', condition: stats.streak >= 7, icon: '🔥' },
      { type: 'streak_30', title: 'Monthly Marathon', description: '30-day study streak', condition: stats.streak >= 30, icon: '⭐' },
      { type: 'score_100', title: 'Perfect Score', description: 'Got 100% on a quiz', condition: stats.perfectScore, icon: '💯' },
      { type: 'tasks_10', title: 'Task Champion', description: 'Completed 10 tasks', condition: stats.tasksCount >= 10, icon: ' ✓' },
    ]

    for (const rule of rules) {
      if (rule.condition) {
        try {
          await this.earn(userId, {
            type: rule.type,
            title: rule.title,
            description: rule.description,
            icon: rule.icon
          })
          achievements.push(rule)
        } catch (e) {
          // Achievement already earned
        }
      }
    }

    return achievements
  }
}

// Notifications Service
export const notificationsService = {
  async getAll(userId) {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50)

    if (error) throw error
    return data
  },

  async create(notification) {
    const { data, error } = await supabase
      .from('notifications')
      .insert([notification])
      .select()
      .single()

    if (error) throw error
    return data
  },

  async markRead(id) {
    const { data, error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  async markAllRead(userId) {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false)

    if (error) throw error
  },

  async delete(id) {
    const { error } = await supabase
      .from('notifications')
      .delete()
      .eq('id', id)

    if (error) throw error
  }
}
