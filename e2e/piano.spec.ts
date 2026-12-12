import { expect, test, type Page } from '@playwright/test'

/** Records every playNote call made on the real (Tone.js) audio engine. */
async function instrumentAudio(page: Page) {
  await page.evaluate(() => {
    const handle = window.__VOCAL_PIANO__
    if (!handle) throw new Error('Dev handle missing')
    const engine = handle.audioEngine
    const played: string[] = []
    const original = engine.playNote.bind(engine)
    engine.playNote = (note: string, velocity?: number) => {
      const triggered = original(note, velocity)
      if (triggered) played.push(note)
      return triggered
    }
    ;(window as unknown as { __played: string[] }).__played = played
  })
}

const played = (page: Page) =>
  page.evaluate(() => (window as unknown as { __played: string[] }).__played)
const activeNotes = (page: Page) =>
  page.evaluate(() => window.__VOCAL_PIANO__!.audioEngine.getActiveNotes().sort())

async function enableSound(page: Page) {
  await page.getByRole('button', { name: 'Enable sound' }).first().click()
  await expect(page.getByTestId('audio-status').first()).toHaveAttribute('data-status', 'ready', {
    timeout: 20_000,
  })
  await instrumentAudio(page)
}

const externalRequests: string[] = []

test.beforeEach(async ({ page }) => {
  externalRequests.length = 0
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (!['localhost', '127.0.0.1'].includes(url.hostname) && url.protocol.startsWith('http')) {
      externalRequests.push(request.url())
    }
  })
  await page.goto('/')
})

test('renders the piano and loads local samples', async ({ page }) => {
  const sampleResponses: string[] = []
  page.on('response', (response) => {
    if (response.url().includes('/audio/piano/') && response.ok()) {
      sampleResponses.push(response.url())
    }
  })

  await expect(page.getByTestId('piano-keyboard').getByRole('button')).toHaveCount(37)
  await expect(page.getByRole('button', { name: 'C4', exact: true })).toBeVisible()
  await enableSound(page)

  expect(sampleResponses.length).toBe(30)
  expect(externalRequests).toEqual([])
})

test('mouse press plays a note with visual feedback and releases it', async ({ page }) => {
  await enableSound(page)
  const key = page.getByRole('button', { name: 'E4', exact: true })
  const box = (await key.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height - 10)
  await page.mouse.down()
  await expect(key).toHaveAttribute('aria-pressed', 'true')
  expect(await activeNotes(page)).toEqual(['E4'])

  await page.mouse.up()
  await expect(key).toHaveAttribute('aria-pressed', 'false')
  expect(await activeNotes(page)).toEqual([])
  expect(await played(page)).toEqual(['E4'])
})

test('computer keyboard: polyphony, no duplicates, blur releases', async ({ page }) => {
  await enableSound(page)
  await page.keyboard.down('a')
  await page.keyboard.down('d')
  await page.keyboard.down('g')
  // Simulated OS auto-repeat must not retrigger.
  await page.evaluate(() =>
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyA', repeat: true })),
  )

  expect(await activeNotes(page)).toEqual(['C4', 'E4', 'G4'])
  expect(await played(page)).toEqual(['C4', 'E4', 'G4'])
  await expect(page.getByRole('button', { name: 'C4', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  await page.keyboard.up('d')
  expect(await activeNotes(page)).toEqual(['C4', 'G4'])

  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  expect(await activeNotes(page)).toEqual([])
  await expect(page.locator('[data-active]')).toHaveCount(0)
})

test('touch: hold plays, lift releases, multi-touch chord', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Uses Chrome DevTools touch emulation')
  await enableSound(page)
  const session = await page.context().newCDPSession(page)
  const center = async (note: string) => {
    const box = (await page.getByRole('button', { name: note, exact: true }).boundingBox())!
    return { x: box.x + box.width / 2, y: box.y + box.height - 12 }
  }
  const c4 = await center('C4')
  const e4 = await center('E4')

  await session.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ ...c4, id: 1 }],
  })
  await expect(page.getByRole('button', { name: 'C4', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ ...c4, id: 1 }, { ...e4, id: 2 }],
  })
  await expect.poll(() => activeNotes(page)).toEqual(['C4', 'E4'])

  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect.poll(() => activeNotes(page)).toEqual([])
  expect(await played(page)).toEqual(['C4', 'E4'])
})

test('volume slider updates the audio engine', async ({ page }) => {
  await enableSound(page)
  await page.getByRole('slider', { name: /volume/i }).fill('30')
  await expect.poll(() => page.evaluate(() => window.__VOCAL_PIANO__!.audioEngine.getVolume()))
    .toBeCloseTo(0.3)
})

test('layout does not overflow the viewport', async ({ page }) => {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
  await expect(page.getByTestId('piano-keyboard')).toBeVisible()
})

test('music settings update piano labels dynamically and persist across reload', async ({
  page,
}) => {
  await enableSound(page)

  // Switch to G Major
  await page.getByLabel('Key', { exact: true }).selectOption('G')
  await expect(page.getByTestId('key-name')).toHaveText('G Major')
  await expect(page.getByRole('button', { name: 'G4', exact: true })).toHaveAttribute(
    'data-solfege',
    'Do',
  )
  await expect(page.getByRole('button', { name: 'F#4', exact: true })).toHaveAttribute(
    'data-solfege',
    'Si',
  )

  // Change reference Do to G3 (MIDI 55) → G4 becomes higher octave (+1)
  await page.getByLabel('Reference Do').selectOption('55')
  await expect(page.getByRole('button', { name: 'G4', exact: true })).toHaveAttribute(
    'data-octave-position',
    '1',
  )

  // Audio playback still triggers the physical MIDI pitch (KeyA = C4)
  await page.keyboard.down('a')
  expect(await activeNotes(page)).toEqual(['C4'])
  await page.keyboard.up('a')

  // Reloading preserves music settings from localStorage
  await page.reload()
  await expect(page.getByTestId('key-name')).toHaveText('G Major')
  await expect(page.getByRole('button', { name: 'G4', exact: true })).toHaveAttribute(
    'data-octave-position',
    '1',
  )
})

test('custom keyboard mapping plays the reassigned note and resets to default', async ({
  page,
}) => {
  await enableSound(page)

  await page.getByRole('button', { name: 'Keyboard mapping' }).click()
  await page.getByRole('button', { name: 'Change key for C4' }).click()
  await page.keyboard.press('z')
  await page.getByRole('button', { name: 'Done' }).click()

  // Key Z now triggers C4; old key A does not.
  await page.keyboard.down('a')
  expect(await activeNotes(page)).toEqual([])
  await page.keyboard.up('a')

  await page.keyboard.down('z')
  expect(await activeNotes(page)).toEqual(['C4'])
  await page.keyboard.up('z')
  expect(await activeNotes(page)).toEqual([])

  // Reset restores A -> C4.
  await page.getByRole('button', { name: 'Keyboard mapping' }).click()
  await page.getByRole('button', { name: /reset to default/i }).click()
  await page.getByRole('button', { name: 'Done' }).click()

  await page.keyboard.down('a')
  expect(await activeNotes(page)).toEqual(['C4'])
  await page.keyboard.up('a')
})

test('octave range controls update visible keys and keep audio accurate', async ({ page }) => {
  await enableSound(page)

  // Narrow range to C4–C5 (13 keys)
  await page.getByLabel('Lowest octave').selectOption('4')
  await page.getByLabel('Highest octave').selectOption('5')
  await expect(page.getByTestId('range-label')).toHaveText('C4–C5')
  await expect(page.getByTestId('piano-keyboard').getByRole('button')).toHaveCount(13)

  // Invalid range (highest <= lowest) is rejected
  await page.getByLabel('Highest octave').selectOption('3')
  await expect(page.getByTestId('range-label')).toHaveText('C4–C5')

  // Audio remains ready and C4 still plays MIDI 60
  await expect(page.getByTestId('audio-status').first()).toHaveAttribute('data-status', 'ready')
  await page.keyboard.down('a')
  expect(await activeNotes(page)).toEqual(['C4'])
  await page.keyboard.up('a')
})

test('display settings switch between Both, Note, Solfege and None label modes', async ({
  page,
}) => {
  const d4 = page.getByRole('button', { name: 'D4', exact: true })
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByLabel('Show keyboard keys').uncheck()

  await expect(d4).toHaveText('ReD')

  await page.getByRole('radio', { name: 'Note' }).click()
  await expect(d4).toHaveText('D')

  await page.getByRole('radio', { name: 'Solfege' }).click()
  await expect(d4).toHaveText('Re')

  await page.getByRole('radio', { name: 'None' }).click()
  await expect(d4).toHaveText('')
})

test('keyboard mapping, piano range, and display settings persist across reload', async ({
  page,
}) => {
  // Change range to C2–C5
  await page.getByLabel('Lowest octave').selectOption('2')
  await page.getByLabel('Highest octave').selectOption('5')

  // Change display mode to Solfege only and hide keyboard hints
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('radio', { name: 'Solfege' }).click()
  await page.getByLabel('Show keyboard keys').uncheck()
  await page.keyboard.press('Escape')

  // Reassign C4 from A -> Z
  await page.getByRole('button', { name: 'Keyboard mapping' }).click()
  await page.getByRole('button', { name: 'Change key for C4' }).click()
  await page.keyboard.press('z')
  await page.getByRole('button', { name: 'Done' }).click()

  // Reload and confirm every customized setting survived
  await page.reload()
  await expect(page.getByTestId('range-label')).toHaveText('C2–C5')
  await expect(page.getByRole('button', { name: 'D4', exact: true })).toHaveText('Re')

  await enableSound(page)
  await page.keyboard.down('z')
  expect(await activeNotes(page)).toEqual(['C4'])
  await page.keyboard.up('z')
})

test('practice presets can be created, persisted across reload, applied, renamed, and deleted', async ({
  page,
}) => {
  // Configure G Major, C2–C5, Solfege only
  await page.getByLabel('Key', { exact: true }).selectOption('G')
  await page.getByLabel('Lowest octave').selectOption('2')
  await page.getByLabel('Highest octave').selectOption('5')
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('radio', { name: 'Solfege' }).click()
  await page.keyboard.press('Escape')

  // Save as preset and reset all settings back to defaults
  await page.getByRole('button', { name: 'Practice presets' }).click()
  await page.getByRole('button', { name: /save current settings/i }).click()
  await page.getByLabel('Preset name').fill('Choir Practice — G Major')
  await page.getByRole('button', { name: 'Save preset' }).click()
  await page.getByRole('button', { name: /reset all settings/i }).click()
  await page.getByRole('button', { name: 'Done' }).click()

  await expect(page.getByTestId('key-name')).toHaveText('C Major')
  await expect(page.getByTestId('range-label')).toHaveText('C3–C6')

  // Reload: preset persists and applying it restores all settings
  await page.reload()
  await page.getByRole('button', { name: 'Practice presets' }).click()
  await page.getByRole('button', { name: 'Apply preset Choir Practice — G Major' }).click()
  await expect(page.getByTestId('key-name')).toHaveText('G Major')
  await expect(page.getByTestId('range-label')).toHaveText('C2–C5')

  // Rename and delete
  await page.getByRole('button', { name: 'Rename preset Choir Practice — G Major' }).click()
  await page.getByLabel('Preset name').fill('Sunday Choir — G Major')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('heading', { name: 'Sunday Choir — G Major' })).toBeVisible()

  await page.getByRole('button', { name: 'Delete preset Sunday Choir — G Major' }).click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Sunday Choir — G Major' })).toHaveCount(0)
})

test('song library creates SATB tracks with number notation and persists across reload', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Song library' }).click()
  await page.getByRole('button', { name: /new song/i }).click()
  await page.getByLabel('New song title').fill('Choir Anthem')
  await page.getByRole('button', { name: 'Create song' }).click()

  // Enter Soprano notation
  await page.getByLabel('Number notation').fill('1 2 3 4 | 5 - - - |')
  await expect(page.getByTestId('notation-summary')).toHaveText('5 notes · 8 beats · 2 bars')

  // Switch to Bass and enter independent notation
  await page.getByRole('tab', { name: /bass/i }).click()
  await page.getByLabel('Number notation').fill('1 - 5 - |')
  await expect(page.getByTestId('notation-summary')).toHaveText('2 notes · 4 beats · 1 bars')

  // Reload and confirm song + SATB tracks survived localStorage persistence
  await page.reload()
  await page.getByRole('button', { name: 'Song library' }).click()
  await expect(page.getByRole('heading', { name: 'Choir Anthem' })).toBeVisible()
  await page.getByRole('button', { name: 'Edit song Choir Anthem' }).click()
  await expect(page.getByLabel('Number notation')).toHaveValue('1 2 3 4 | 5 - - - |')
})

test('metronome and vocal pitch monitor bars toggle cleanly and follow piano target', async ({
  page,
}) => {
  // Open Metronome bar and change meter to 3/4
  await page.getByRole('button', { name: 'Toggle metronome' }).click()
  await expect(page.getByTestId('metronome-controls')).toBeVisible()
  await page.getByLabel('Metronome time signature').selectOption('3/4')
  await expect(page.getByTestId('metronome-beats').locator('span')).toHaveCount(3)

  // Open Vocal Pitch Monitor bar and verify target note follows pressed piano key (E4 = MIDI 64)
  await page.getByRole('button', { name: 'Toggle vocal pitch monitor' }).click()
  await expect(page.getByTestId('vocal-pitch-monitor')).toBeVisible()
  await expect(page.getByTestId('vocal-pitch-feedback')).toBeVisible()

  await page.keyboard.down('d') // E4 = MIDI 64
  await page.keyboard.up('d')
  await expect(page.getByLabel('Target note', { exact: true })).toHaveValue('64')
})

test('ear training records interval and chord scores and persists across reload', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Ear training' }).click()
  await expect(page.getByTestId('interval-training')).toBeVisible()
  await page.getByRole('button', { name: /perfect 5th/i }).click()
  await expect(page.getByTestId('interval-feedback')).toBeVisible()

  await page.getByRole('radio', { name: 'Chord Training' }).click()
  await page.getByRole('button', { name: 'Major', exact: true }).click()
  await expect(page.getByTestId('chord-feedback')).toBeVisible()
  await page.getByRole('button', { name: 'Done' }).click()

  // Reload and verify scores persisted
  await page.reload()
  await page.getByRole('button', { name: 'Ear training' }).click()
  await expect(page.getByTestId('interval-score')).toContainText('/1')
  await page.getByRole('radio', { name: 'Chord Training' }).click()
  await expect(page.getByTestId('chord-score')).toContainText('/1')
})

test('piano recording captures MIDI, persists across reload, and opens in vocal practice mode', async ({
  page,
}) => {
  await enableSound(page)

  // Open Rec bar, start recording, play C4 + E4 chord via keyboard, stop, and save
  await page.getByRole('button', { name: 'Toggle piano recorder' }).click()
  await page.getByRole('button', { name: 'Start recording' }).click()
  await expect(page.getByTestId('recording-status')).toHaveText('Recording')

  await page.keyboard.down('d')
  await page.waitForTimeout(150)
  await page.keyboard.up('d')

  await page.getByRole('button', { name: 'Stop recording' }).click()
  await page.getByLabel('Recording name').fill('My Accompaniment')
  await page.getByRole('button', { name: 'Save', exact: true }).click()

  // Reload and verify saved recording opens in Vocal Practice Mode with target display
  await page.reload()
  await page.getByRole('button', { name: 'Piano recordings' }).click()
  await expect(page.getByRole('heading', { name: 'My Accompaniment' })).toBeVisible()
  await page.getByRole('button', { name: 'Practice recording My Accompaniment' }).click()

  await expect(page.getByTestId('vocal-practice-mode')).toBeVisible()
  await expect(page.getByTestId('recording-timeline')).toBeVisible()
  await expect(page.getByTestId('target-note-name')).toHaveText('E4')
})
