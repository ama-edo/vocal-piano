import { create } from 'zustand'
import {
  parseNumberNotation,
  type NotationParseResult,
} from '../engines/notation/NotationEngine'
import {
  clamp01,
  clampTempoBpm,
  createSong as buildSong,
  isValidTimeSignature,
} from '../engines/song/SongEngine'
import { sanitizeMusicKeyConfig } from '../services/settingsStorage'
import { loadSongs, saveSongs } from '../services/songStorage'
import type {
  CreateSongInput,
  Song,
  UpdateSongMetadataInput,
  VoicePart,
} from '../types/song'

function reparsePart(part: VoicePart, song: Pick<Song, 'keyConfig' | 'timeSignature'>): VoicePart {
  if (!part.notation.trim()) {
    return { ...part, notes: [] }
  }
  const parsed = parseNumberNotation(part.notation, {
    keyConfig: song.keyConfig,
    partOctaveOffset: part.octaveOffset,
    timeSignature: song.timeSignature,
  })
  return parsed.valid ? { ...part, notes: parsed.notes } : part
}

export interface SongStoreState {
  songs: Song[]
  /** Transient UI selection — never persisted. */
  activeSongId: string | null
  activePartId: string | null
  soloPartId: string | null

  createSong(input: CreateSongInput): Song
  updateSongMetadata(songId: string, updates: UpdateSongMetadataInput): Song | null
  deleteSong(songId: string): void
  selectSong(songId: string | null): void
  selectPart(partId: string | null): void
  togglePartEnabled(songId: string, partId: string): void
  setPartVolume(songId: string, partId: string, volume: number): void
  setPartOctaveOffset(songId: string, partId: string, octaveOffset: number): void
  updatePartNotation(songId: string, partId: string, notation: string): NotationParseResult | null
  setSoloPart(partId: string | null): void
  setSongs(songs: Song[]): void
}

export const useSongStore = create<SongStoreState>()((set, get) => ({
  songs: loadSongs(),
  activeSongId: null,
  activePartId: null,
  soloPartId: null,

  createSong: (input) => {
    const raw = buildSong(input)
    const song: Song = {
      ...raw,
      parts: raw.parts.map((part) => reparsePart(part, raw)),
    }
    set((state) => ({
      songs: [...state.songs, song],
      activeSongId: song.id,
      activePartId: song.parts[0]?.id ?? null,
      soloPartId: null,
    }))
    return song
  },

  updateSongMetadata: (songId, updates) => {
    const existing = get().songs.find((song) => song.id === songId)
    if (!existing) return null

    const nextTitle = updates.title !== undefined ? updates.title.trim() : existing.title
    if (!nextTitle) return null

    const nextKeyConfig = updates.keyConfig
      ? sanitizeMusicKeyConfig(updates.keyConfig)
      : existing.keyConfig
    const nextTempo =
      updates.tempoBpm !== undefined ? clampTempoBpm(updates.tempoBpm) : existing.tempoBpm
    const nextTimeSignature =
      updates.timeSignature && isValidTimeSignature(updates.timeSignature)
        ? { ...updates.timeSignature }
        : existing.timeSignature

    const keyOrMeterChanged =
      updates.keyConfig !== undefined || updates.timeSignature !== undefined

    const nextSong: Song = {
      ...existing,
      title: nextTitle,
      keyConfig: nextKeyConfig,
      tempoBpm: nextTempo,
      timeSignature: nextTimeSignature,
      updatedAt: new Date().toISOString(),
    }

    if (updates.composer !== undefined) {
      const composer = updates.composer.trim()
      if (composer) nextSong.composer = composer
      else delete nextSong.composer
    }

    if (updates.description !== undefined) {
      const description = updates.description.trim()
      if (description) nextSong.description = description
      else delete nextSong.description
    }

    if (keyOrMeterChanged) {
      nextSong.parts = existing.parts.map((part) => reparsePart(part, nextSong))
    }

    set((state) => ({
      songs: state.songs.map((song) => (song.id === songId ? nextSong : song)),
    }))
    return nextSong
  },

  deleteSong: (songId) =>
    set((state) => {
      const remaining = state.songs.filter((song) => song.id !== songId)
      const deletingActive = state.activeSongId === songId
      return {
        songs: remaining,
        activeSongId: deletingActive ? null : state.activeSongId,
        activePartId: deletingActive ? null : state.activePartId,
        soloPartId: deletingActive ? null : state.soloPartId,
      }
    }),

  selectSong: (songId) =>
    set((state) => {
      if (!songId) return { activeSongId: null, activePartId: null, soloPartId: null }
      const song = state.songs.find((item) => item.id === songId)
      if (!song) return state
      return {
        activeSongId: song.id,
        activePartId: song.parts[0]?.id ?? null,
        soloPartId: null,
      }
    }),

  selectPart: (activePartId) => set({ activePartId }),

  togglePartEnabled: (songId, partId) =>
    set((state) => ({
      songs: state.songs.map((song) =>
        song.id !== songId
          ? song
          : {
              ...song,
              updatedAt: new Date().toISOString(),
              parts: song.parts.map((part) =>
                part.id === partId ? { ...part, enabled: !part.enabled } : part,
              ),
            },
      ),
    })),

  setPartVolume: (songId, partId, volume) =>
    set((state) => ({
      songs: state.songs.map((song) =>
        song.id !== songId
          ? song
          : {
              ...song,
              updatedAt: new Date().toISOString(),
              parts: song.parts.map((part) =>
                part.id === partId ? { ...part, volume: clamp01(volume) } : part,
              ),
            },
      ),
    })),

  setPartOctaveOffset: (songId, partId, octaveOffset) =>
    set((state) => {
      const clamped = Math.min(Math.max(Math.round(octaveOffset), -2), 2)
      return {
        songs: state.songs.map((song) => {
          if (song.id !== songId) return song
          return {
            ...song,
            updatedAt: new Date().toISOString(),
            parts: song.parts.map((part) =>
              part.id === partId
                ? reparsePart({ ...part, octaveOffset: clamped }, song)
                : part,
            ),
          }
        }),
      }
    }),

  updatePartNotation: (songId, partId, notation) => {
    const song = get().songs.find((item) => item.id === songId)
    const part = song?.parts.find((item) => item.id === partId)
    if (!song || !part) return null

    const parsed = parseNumberNotation(notation, {
      keyConfig: song.keyConfig,
      partOctaveOffset: part.octaveOffset,
      timeSignature: song.timeSignature,
    })

    set((state) => ({
      songs: state.songs.map((item) =>
        item.id !== songId
          ? item
          : {
              ...item,
              updatedAt: new Date().toISOString(),
              parts: item.parts.map((p) =>
                p.id === partId
                  ? {
                      ...p,
                      notation,
                      notes: parsed.valid ? parsed.notes : p.notes,
                    }
                  : p,
              ),
            },
      ),
    }))
    return parsed
  },

  setSoloPart: (soloPartId) =>
    set((state) => ({
      soloPartId: state.soloPartId === soloPartId ? null : soloPartId,
    })),

  setSongs: (songs) => set({ songs: [...songs] }),
}))

// Persist only songs; never persist transient selection/solo UI state.
useSongStore.subscribe((state, previous) => {
  if (state.songs !== previous.songs) {
    saveSongs(state.songs)
  }
})
