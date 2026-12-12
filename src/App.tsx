import { AppHeader } from './components/layout/AppHeader'
import { AppLayout } from './components/layout/AppLayout'
import { MusicSettings } from './components/music/MusicSettings'
import { PianoControls } from './components/piano/PianoControls'
import { PianoKeyboard } from './components/piano/PianoKeyboard'
import { useAudioEngine } from './hooks/useAudioEngine'
import { useComputerKeyboardInput } from './hooks/usePianoInput'

export default function App() {
  useAudioEngine()
  useComputerKeyboardInput()

  return (
    <AppLayout header={<AppHeader />} footer={<PianoControls />}>
      <MusicSettings />
      <div className="w-full max-w-6xl">
        <PianoKeyboard />
      </div>
      <p className="px-2 text-center text-xs text-slate-500 sm:text-sm">
        Click or touch the keys, or use your keyboard: <kbd className="font-mono">A–K</kbd> for
        white keys and <kbd className="font-mono">W E T Y U</kbd> for black keys (C4–C5).
      </p>
    </AppLayout>
  )
}
