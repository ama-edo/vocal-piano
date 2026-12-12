import { useSongStore } from '../../stores/useSongStore'
import type { Song } from '../../types/song'
import { NumberNotationEditor } from './NumberNotationEditor'
import { VoicePartSelector } from './VoicePartSelector'

export interface SATBTrackEditorProps {
  song: Song
}

/** Coordinates SATB track selection, mute/solo, volume, octave shift, and notation editing. */
export function SATBTrackEditor({ song }: SATBTrackEditorProps) {
  const activePartId = useSongStore((state) => state.activePartId)
  const soloPartId = useSongStore((state) => state.soloPartId)
  const selectPart = useSongStore((state) => state.selectPart)
  const togglePartEnabled = useSongStore((state) => state.togglePartEnabled)
  const setSoloPart = useSongStore((state) => state.setSoloPart)
  const setPartVolume = useSongStore((state) => state.setPartVolume)
  const setPartOctaveOffset = useSongStore((state) => state.setPartOctaveOffset)
  const updatePartNotation = useSongStore((state) => state.updatePartNotation)

  const activePart = song.parts.find((p) => p.id === activePartId) ?? song.parts[0] ?? null

  return (
    <div className="space-y-4">
      <VoicePartSelector
        parts={song.parts}
        activePartId={activePart?.id ?? null}
        soloPartId={soloPartId}
        onSelectPart={selectPart}
        onToggleEnabled={(partId) => togglePartEnabled(song.id, partId)}
        onToggleSolo={setSoloPart}
        onVolumeChange={(partId, volume) => setPartVolume(song.id, partId, volume)}
        onOctaveOffsetChange={(partId, offset) => setPartOctaveOffset(song.id, partId, offset)}
      />

      {activePart && (
        <NumberNotationEditor
          part={activePart}
          keyConfig={song.keyConfig}
          timeSignature={song.timeSignature}
          onChange={(notation) => updatePartNotation(song.id, activePart.id, notation)}
        />
      )}
    </div>
  )
}
