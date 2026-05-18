import type { GameResult, Difficulty, GameMode, MapVersion } from '../types'
import { DEFAULT_MAP_VERSION } from '../data/province-datasets'

const PREFIX = 'blind-map-challenge:'

interface UserSettings {
    soundEnabled: boolean
    defaultDifficulty: Difficulty
    defaultMode: GameMode
    defaultMapVersion: MapVersion
}

const defaultSettings: UserSettings = {
    soundEnabled: true,
    defaultDifficulty: 'easy',
    defaultMode: 'classic',
    defaultMapVersion: DEFAULT_MAP_VERSION,
}

function normalizeResult(result: GameResult): GameResult {
    return {
        ...result,
        mapVersion: result.mapVersion ?? 'v63',
    }
}

function getItem<T>(key: string, fallback: T): T {
    try {
        const raw = localStorage.getItem(PREFIX + key)
        if (raw === null) return fallback
        return JSON.parse(raw) as T
    } catch {
        return fallback
    }
}

function setItem<T>(key: string, value: T): void {
    try {
        localStorage.setItem(PREFIX + key, JSON.stringify(value))
    } catch {
        // localStorage full or unavailable
    }
}

export function useLocalStorage() {
    function getHistory(): GameResult[] {
        return getItem<GameResult[]>('history', []).map(normalizeResult)
    }

    function addHistory(result: GameResult): void {
        const history = getHistory()
        history.unshift(result)
        // Keep max 20 records
        if (history.length > 20) history.length = 20
        setItem('history', history)
    }

    function getSettings(): UserSettings {
        return { ...defaultSettings, ...getItem<Partial<UserSettings>>('settings', {}) }
    }

    function saveSettings(settings: Partial<UserSettings>): void {
        const current = getSettings()
        setItem('settings', { ...current, ...settings })
    }

    function getDailyResult(mapVersion: MapVersion = DEFAULT_MAP_VERSION): { date: string; result: GameResult } | null {
        const daily = getItem<{ date: string; result: GameResult } | null>(`daily:${mapVersion}`, null)
        if (daily) return { ...daily, result: normalizeResult(daily.result) }

        if (mapVersion === 'v63') {
            const legacyDaily = getItem<{ date: string; result: GameResult } | null>('daily', null)
            return legacyDaily ? { ...legacyDaily, result: normalizeResult(legacyDaily.result) } : null
        }

        return null
    }

    function saveDailyResult(result: GameResult): void {
        const today = new Date().toISOString().slice(0, 10)
        setItem(`daily:${result.mapVersion}`, { date: today, result })
    }

    function hasPlayedToday(mapVersion: MapVersion = DEFAULT_MAP_VERSION): boolean {
        const daily = getDailyResult(mapVersion)
        if (!daily) return false
        const today = new Date().toISOString().slice(0, 10)
        return daily.date === today
    }

    function getBestScore(mode: GameMode, difficulty: Difficulty, mapVersion: MapVersion = DEFAULT_MAP_VERSION): number {
        const history = getHistory()
        const matching = history.filter(r =>
            r.mode === mode &&
            r.difficulty === difficulty &&
            r.mapVersion === mapVersion
        )
        if (matching.length === 0) return 0
        return Math.max(...matching.map(r => r.score))
    }

    return {
        getHistory,
        addHistory,
        getSettings,
        saveSettings,
        getDailyResult,
        saveDailyResult,
        hasPlayedToday,
        getBestScore,
    }
}
