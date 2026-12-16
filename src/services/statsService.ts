import { supabase } from '../lib/supabase'
import { StatsData, loadStatsBaseline, saveStatsBaseline } from '../domain/stats'
import { Guess, loadAllGuesses } from '../domain/guess'
import {
  calculateDailyScore,
  MAP_BONUS_POINTS,
  MUNICIPALITIES_BONUS_POINTS,
  SHIELD_BONUS_POINTS
} from '../domain/scoring'
import { DateTime } from 'luxon'
import { DEFAULT_AVATAR_COLOR, DEFAULT_AVATAR_EMOJI } from '../domain/avatar'
import { Json } from '../types/database'

export interface UserProfile {
  id: string
  username: string
  avatar_emoji: string
  avatar_color: string
  created_at: string
  updated_at: string
  avatarColumnsMissing?: boolean
}

export interface UserStats {
  id: string
  user_id: string
  current_streak: number
  max_streak: number
  played: number
  win_ratio: number
  average_best_distance: number
  guess_distribution: Record<string, number>
  created_at: string
  updated_at: string
}

export interface LeaderboardEntry {
  user_id: string
  username: string
  avatar_emoji: string
  avatar_color: string
  max_streak: number
  current_streak: number
  played: number
  win_ratio: number
  rank: number
}

export interface DailyResult {
  id: string
  user_id: string
  game_date: string
  guesses: Guess[]
  completed: boolean
  won: boolean
  tries_count: number | null
  best_distance: number | null
  shield_bonus: boolean
  map_bonus: boolean
  municipalities_bonus: boolean
  main_score: number
  bonus_score: number
  total_score: number
  created_at: string
  updated_at: string
}

export interface MonthlyLeaderboardEntry {
  user_id: string
  username: string
  avatar_emoji: string
  avatar_color: string
  total_score: number
  days_played: number
  wins: number
  bonus_score: number
  today_score: number
  today_main_score: number
  today_bonus_score: number
  rank: number
  previous_rank: number
  rank_delta: number
}

interface SupabaseErrorLike {
  code?: string
  message?: string
}

export function statsDataFromUserStats(stats: UserStats): StatsData {
  return {
    played: Number(stats.played),
    currentStreak: Number(stats.current_streak),
    maxStreak: Number(stats.max_streak),
    winRatio: Number(stats.win_ratio),
    averageBestDistance: Number(stats.average_best_distance),
    guessDistribution: Object.fromEntries(
      [1, 2, 3, 4].map(key => [key, Number(stats.guess_distribution[String(key)] ?? 0)])
    ) as StatsData['guessDistribution']
  }
}

async function getWriteAccessToken(userId: string): Promise<string | null> {
  const { data: { session }, error } = await supabase.auth.getSession()
  return !error && session?.user.id === userId ? session.access_token : null
}

function isGuess(value: unknown): value is Guess {
  if (typeof value !== 'object' || value == null) {
    return false
  }

  const maybeGuess = value as Partial<Guess>
  return (
    typeof maybeGuess.name === 'string' &&
    typeof maybeGuess.distance === 'number' &&
    typeof maybeGuess.direction === 'string'
  )
}

function normalizeDailyResult(data: unknown): DailyResult {
  const result = data as Omit<DailyResult, 'guesses'> & { guesses: unknown }
  return {
    ...result,
    municipalities_bonus: Boolean(result.municipalities_bonus),
    guesses: Array.isArray(result.guesses)
      ? result.guesses.filter(isGuess)
      : []
  }
}

function isMissingSubmitDailyResultRpc(error: SupabaseErrorLike | null): boolean {
  return Boolean(
    error &&
      error.code === 'PGRST202' &&
      error.message?.includes('submit_daily_result')
  )
}

async function syncDailyResultWithLegacyUpsert(
  userId: string,
  gameDate: string,
  guesses: Guess[],
  guessedShield: boolean,
  guessedMap: boolean,
  guessedMunicipalities: boolean,
  score: ReturnType<typeof calculateDailyScore>,
  accessToken: string
): Promise<DailyResult | null> {
  const { data: existingResult, error: existingError } = await supabase
    .from('daily_results')
    .select('guesses,completed,won,tries_count,best_distance,shield_bonus,map_bonus,municipalities_bonus,main_score')
    .eq('user_id', userId)
    .eq('game_date', gameDate)
    .setHeader('Authorization', `Bearer ${accessToken}`)
    .maybeSingle()

  if (existingError && existingError.code !== 'PGRST116') {
    console.error('Error loading existing daily result before legacy upsert:', existingError)
  }

  const preserveExistingMainResult =
    Boolean(existingResult?.completed) &&
    (Number(existingResult?.main_score) > 0 || Boolean(existingResult?.won))
  const officialWon = preserveExistingMainResult ? Boolean(existingResult?.won) : score.won
  const officialMainScore = preserveExistingMainResult
    ? Number(existingResult?.main_score ?? 0)
    : score.mainScore
  const shieldBonus = Boolean(existingResult?.shield_bonus) || (officialWon && guessedShield)
  const mapBonus = Boolean(existingResult?.map_bonus) || (officialWon && guessedMap)
  const municipalitiesBonus =
    Boolean(existingResult?.municipalities_bonus) ||
    (score.completed && guessedMunicipalities)
  const bonusScore =
    (shieldBonus ? SHIELD_BONUS_POINTS : 0) +
    (mapBonus ? MAP_BONUS_POINTS : 0) +
    (municipalitiesBonus ? MUNICIPALITIES_BONUS_POINTS : 0)

  const dailyResult = {
    user_id: userId,
    game_date: gameDate,
    guesses: (preserveExistingMainResult ? existingResult?.guesses : guesses) as unknown as Json,
    completed: preserveExistingMainResult ? Boolean(existingResult?.completed) : score.completed,
    won: officialWon,
    tries_count: preserveExistingMainResult ? existingResult?.tries_count ?? null : score.triesCount,
    best_distance: preserveExistingMainResult ? existingResult?.best_distance ?? null : score.bestDistance,
    shield_bonus: shieldBonus,
    map_bonus: mapBonus,
    municipalities_bonus: municipalitiesBonus,
    main_score: officialMainScore,
    bonus_score: bonusScore,
    total_score: officialMainScore + bonusScore,
    updated_at: new Date().toISOString()
  }

  const { data, error } = await supabase
    .from('daily_results')
    .upsert(dailyResult, { onConflict: 'user_id,game_date' })
    .setHeader('Authorization', `Bearer ${accessToken}`)
    .select()
    .single()

  if (error) {
    console.error('Error syncing daily result with legacy upsert:', error)
    return null
  }

  return normalizeDailyResult(data)
}

export const statsService = {
  async createUserProfile(userId: string, username: string): Promise<UserProfile | null> {
    const insert = (name: string) => supabase
      .from('user_profiles')
      .insert([
        {
          id: userId,
          username: name,
          avatar_emoji: DEFAULT_AVATAR_EMOJI,
          avatar_color: DEFAULT_AVATAR_COLOR
        }
      ])
      .select()
      .single()

    const initialName = username.slice(0, 50)
    let { data, error } = await insert(initialName)
    if (error?.code === '23505') {
      // Another tab may already have created this account's profile.
      const current = await statsService.getUserProfile(userId)
      if (current) return current

      // Different email addresses can share the same local part.
      const retry = await insert(`user_${crypto.randomUUID().slice(0, 8)}`)
      data = retry.data
      error = retry.error
    }

    if (error) {
      if (error.code === 'PGRST204' && error.message.includes('avatar_')) {
        const { data: usernameData, error: usernameError } = await supabase
          .from('user_profiles')
          .insert([
            {
              id: userId,
              username: initialName
            }
          ])
          .select()
          .single()

        if (usernameError) {
          console.error('Error creating user profile:', usernameError)
          return null
        }

        return {
          ...usernameData,
          avatar_emoji: DEFAULT_AVATAR_EMOJI,
          avatar_color: DEFAULT_AVATAR_COLOR,
          avatarColumnsMissing: true
        } as UserProfile
      }

      console.error('Error creating user profile:', error)
      return null
    }

    return data
  },

  async getUserProfile(userId: string): Promise<UserProfile | null> {
    const { data, error } = await supabase
      .from('user_profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()

    if (error) {
      console.error('Error fetching user profile:', error)
      return null
    }

    return data
  },

  async updateUsername(userId: string, newUsername: string): Promise<UserProfile | null> {
    const existingProfile = await statsService.getUserProfile(userId)
    return statsService.updateUserProfile(userId, {
      username: newUsername,
      avatar_emoji: existingProfile?.avatar_emoji ?? DEFAULT_AVATAR_EMOJI,
      avatar_color: existingProfile?.avatar_color ?? DEFAULT_AVATAR_COLOR
    })
  },

  async updateUserProfile(
    userId: string,
    updates: Pick<UserProfile, 'username' | 'avatar_emoji' | 'avatar_color'>
  ): Promise<UserProfile | null> {
    const updatedAt = new Date().toISOString()
    const { data, error } = await supabase
      .from('user_profiles')
      .update({ 
        ...updates,
        updated_at: updatedAt
      })
      .eq('id', userId)
      .select()
      .single()

    if (error) {
      if (error.code === 'PGRST204' && error.message.includes('avatar_')) {
        const { data: usernameData, error: usernameError } = await supabase
          .from('user_profiles')
          .update({
            username: updates.username,
            updated_at: updatedAt
          })
          .eq('id', userId)
          .select()
          .single()

        if (usernameError) {
          console.error('Error updating username:', usernameError)
          return null
        }

        return {
          ...usernameData,
          avatar_emoji: DEFAULT_AVATAR_EMOJI,
          avatar_color: DEFAULT_AVATAR_COLOR,
          avatarColumnsMissing: true
        } as UserProfile
      }

      console.error('Error updating username:', error)
      return null
    }

    return data
  },

  async syncStatsToSupabase(userId: string, stats: StatsData): Promise<UserStats | null> {
    // Do not overwrite existing history if account hydration has failed.
    const baseline = loadStatsBaseline(userId)
    if (!baseline) return null
    const guessesSnapshot = loadAllGuesses(userId)
    const accessToken = await getWriteAccessToken(userId)
    if (!accessToken) return null
    // First check if user already has stats
    const { data: existing, error: fetchError } = await supabase
      .from('user_stats')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .limit(1)
      .setHeader('Authorization', `Bearer ${accessToken}`)

    if (fetchError && fetchError.code !== 'PGRST116') {
      console.error('Error checking existing stats:', fetchError)
      return null
    }

    const latestStats = existing?.[0]
    const snapshotMatches = (latestStats?.updated_at ?? '') === baseline.updatedAt
    const initialZeroStats = !baseline.updatedAt && baseline.stats.played === 0 && latestStats?.played === 0
    // A server repair or another device may have changed these statistics.
    // The old local snapshot must not overwrite the newer server version.
    if (!snapshotMatches && !initialZeroStats) return null

    const statsRecord = {
      user_id: userId,
      current_streak: stats.currentStreak,
      max_streak: stats.maxStreak,
      played: stats.played,
      win_ratio: stats.winRatio,
      average_best_distance: stats.averageBestDistance,
      guess_distribution: stats.guessDistribution,
      updated_at: new Date().toISOString()
    }

    let result;
    if (existing && existing.length > 0) {
      // Update existing record
      const { data, error } = await supabase
        .from('user_stats')
        .update(statsRecord)
        .eq('id', existing[0].id)
        .eq('updated_at', existing[0].updated_at)
        .setHeader('Authorization', `Bearer ${accessToken}`)
        .select()
        .single()

      if (error) {
        console.error('Error updating stats:', error)
        return null
      }
      result = data
    } else {
      // Create new record
      const { data, error } = await supabase
        .from('user_stats')
        .insert([statsRecord])
        .setHeader('Authorization', `Bearer ${accessToken}`)
        .select()
        .single()

      if (error) {
        console.error('Error creating stats:', error)
        return null
      }
      result = data
    }

    saveStatsBaseline(userId, {
      stats,
      guesses: guessesSnapshot,
      updatedAt: result.updated_at
    })
    return result
  },

  async loadStatsFromSupabase(userId: string): Promise<UserStats | null> {
    const { data, error } = await supabase
      .from('user_stats')
      .select('*')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (error) {
      console.error('Error loading stats from Supabase:', error)
      return null
    }

    return data
  },

  async loadAccountHistory(userId: string): Promise<{
    guesses: Record<string, Guess[]>,
    stats: UserStats | null
  }> {
    const statsPromise = supabase.from('user_stats').select('*')
      .eq('user_id', userId).order('updated_at', { ascending: false })
      .limit(1).maybeSingle()
    const guesses: Record<string, Guess[]> = {}
    const pageSize = 500
    for (let offset = 0; ; offset += pageSize) {
      const { data, error } = await supabase.from('daily_results').select('game_date,guesses')
        .eq('user_id', userId).order('game_date').range(offset, offset + pageSize - 1)
      if (error) throw error
      for (const result of data ?? []) {
        guesses[result.game_date] = Array.isArray(result.guesses) ? result.guesses.filter(isGuess) : []
      }
      if (!data || data.length < pageSize) break
    }
    const { data: stats, error } = await statsPromise
    if (error) throw error
    return { guesses, stats }
  },

  async syncDailyResultToSupabase(
    userId: string,
    gameDate: string,
    guesses: Guess[],
    guessedShield: boolean,
    guessedMap: boolean,
    guessedMunicipalities = false
  ): Promise<DailyResult | null> {
    const score = calculateDailyScore(
      guesses,
      guessedShield,
      guessedMap,
      guessedMunicipalities
    )

    if (!score.completed) {
      return null
    }

    const accessToken = await getWriteAccessToken(userId)
    if (!accessToken) return null

    const { data, error } = await supabase.rpc('submit_daily_result', {
      target_game_date: gameDate,
      submitted_guesses: guesses as unknown as Json,
      submitted_shield_bonus: score.won && guessedShield,
      submitted_map_bonus: score.won && guessedMap,
      submitted_municipalities_bonus:
        score.completed && guessedMunicipalities
    }).setHeader('Authorization', `Bearer ${accessToken}`)

    if (error) {
      if (isMissingSubmitDailyResultRpc(error)) {
        return syncDailyResultWithLegacyUpsert(
          userId,
          gameDate,
          guesses,
          guessedShield,
          guessedMap,
          guessedMunicipalities,
          score,
          accessToken
        )
      }

      console.error('Error syncing daily result:', error)
      return null
    }

    return normalizeDailyResult(data)
  },

  async getDailyResultFromSupabase(userId: string, gameDate: string): Promise<DailyResult | null> {
    const { data, error } = await supabase
      .from('daily_results')
      .select('*')
      .eq('user_id', userId)
      .eq('game_date', gameDate)
      .maybeSingle()

    if (error) {
      console.error('Error loading daily result from Supabase:', error)
      return null
    }

    return data ? normalizeDailyResult(data) : null
  },

  async getMonthlyLeaderboardForMonth(
    monthStartDayString: string,
    targetDayString: string,
    limit = 100
  ): Promise<MonthlyLeaderboardEntry[]> {
    const monthStart = DateTime.fromFormat(monthStartDayString, 'yyyy-MM-dd')
      .startOf('month')
      .toFormat('yyyy-MM-dd')

    const { data, error } = await supabase.rpc('get_monthly_leaderboard', {
      target_month_start: monthStart,
      target_today: targetDayString
    })

    if (error) {
      console.error('Error fetching monthly leaderboard:', error)
      return []
    }

    const rows = (data ?? []) as MonthlyLeaderboardEntry[]

    return rows.slice(0, limit).map((entry: MonthlyLeaderboardEntry) => ({
      user_id: entry.user_id,
      username: entry.username,
      avatar_emoji: entry.avatar_emoji ?? DEFAULT_AVATAR_EMOJI,
      avatar_color: entry.avatar_color ?? DEFAULT_AVATAR_COLOR,
      total_score: Number(entry.total_score),
      days_played: Number(entry.days_played),
      wins: Number(entry.wins),
      bonus_score: Number(entry.bonus_score),
      today_score: Number(entry.today_score),
      today_main_score: Number(entry.today_main_score),
      today_bonus_score: Number(entry.today_bonus_score),
      rank: Number(entry.rank),
      previous_rank: Number(entry.previous_rank),
      rank_delta: Number(entry.rank_delta)
    }))
  },

  async getMonthlyLeaderboard(dayString: string, limit = 100): Promise<MonthlyLeaderboardEntry[]> {
    return statsService.getMonthlyLeaderboardForMonth(dayString, dayString, limit)
  },

  async getPreviousMonthlyLeaderboard(
    dayString: string,
    limit = Number.POSITIVE_INFINITY
  ): Promise<MonthlyLeaderboardEntry[]> {
    const currentDate = DateTime.fromFormat(dayString, 'yyyy-MM-dd')
    const previousMonth = currentDate.minus({ months: 1 })
    const previousMonthStart = previousMonth.startOf('month').toFormat('yyyy-MM-dd')
    const previousMonthEnd = previousMonth.endOf('month').toFormat('yyyy-MM-dd')

    return statsService.getMonthlyLeaderboardForMonth(
      previousMonthStart,
      previousMonthEnd,
      limit
    )
  },

  async getLeaderboard(limit = 100): Promise<LeaderboardEntry[]> {
    try {
      // First, get all user stats with the latest record for each user
      const { data: statsData, error: statsError } = await supabase
        .from('user_stats')
        .select('*')
        .order('updated_at', { ascending: false })

      if (statsError) {
        console.error('statsService: Stats query error:', statsError)
        throw statsError
      }

      if (!statsData || statsData.length === 0) {
        return []
      }

      // Get unique user stats (latest record per user)
      const userStatsMap = new Map()
      statsData.forEach(stat => {
        if (!userStatsMap.has(stat.user_id) || 
            new Date(stat.updated_at) > new Date(userStatsMap.get(stat.user_id).updated_at)) {
          userStatsMap.set(stat.user_id, stat)
        }
      })

      const uniqueStats = Array.from(userStatsMap.values())

      // Get user profiles
      const { data: profilesData, error: profilesError } = await supabase
        .from('user_profiles')
        .select('*')

      if (profilesError) {
        console.error('statsService: Profiles query error:', profilesError)
        throw profilesError
      }

      if (!profilesData || profilesData.length === 0) {
        return []
      }

      // Create profiles map for quick lookup
      const profilesMap = new Map()
      profilesData.forEach(profile => {
        profilesMap.set(profile.id, profile)
      })

      // Join data and create leaderboard
      const leaderboard = uniqueStats
        .map(stat => {
          const profile = profilesMap.get(stat.user_id)
          if (!profile) {
            return null
          }
          
          return {
            user_id: stat.user_id,
            username: profile.username,
            avatar_emoji: profile.avatar_emoji ?? DEFAULT_AVATAR_EMOJI,
            avatar_color: profile.avatar_color ?? DEFAULT_AVATAR_COLOR,
            max_streak: stat.max_streak,
            current_streak: stat.current_streak,
            played: stat.played,
            win_ratio: parseFloat(stat.win_ratio),
            rank: 0 // Will be set after sorting
          }
        })
        .filter((entry): entry is LeaderboardEntry => entry !== null)
        .sort((a, b) => {
          // Sort by max_streak desc, then current_streak desc, then win_ratio desc, then played desc
          if (a.max_streak !== b.max_streak) return b.max_streak - a.max_streak
          if (a.current_streak !== b.current_streak) return b.current_streak - a.current_streak
          if (a.win_ratio !== b.win_ratio) return b.win_ratio - a.win_ratio
          return b.played - a.played
        })
        .slice(0, limit)
        .map((entry, index) => ({
          ...entry,
          rank: index + 1
        }))

      return leaderboard
      
    } catch (error) {
      console.error('statsService: getLeaderboard failed:', error)
      return []
    }
  },

  async getUserRank(userId: string): Promise<number | null> {
    const { data, error } = await supabase
      .rpc('get_user_rank', { user_id: userId })

    if (error) {
      console.error('Error fetching user rank:', error)
      return null
    }

    return data
  }
}
