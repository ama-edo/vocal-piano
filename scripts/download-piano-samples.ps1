# Downloads the Salamander Grand Piano samples (CC BY 3.0, Alexander Holm)
# as redistributed by the Tone.js project, into public/audio/piano.
# Run once; the app only loads the local copies at runtime.

$ErrorActionPreference = 'Stop'
$base = 'https://tonejs.github.io/audio/salamander'
$dest = Join-Path $PSScriptRoot '..\public\audio\piano'
New-Item -ItemType Directory -Force -Path $dest | Out-Null

$notes = @('A0')
foreach ($octave in 1..7) {
  foreach ($name in @('C', 'Ds', 'Fs', 'A')) { $notes += "$name$octave" }
}
$notes += 'C8'

foreach ($note in $notes) {
  $file = "$note.mp3"
  $target = Join-Path $dest $file
  if (Test-Path $target) { continue }
  Write-Host "Downloading $file"
  Invoke-WebRequest -Uri "$base/$file" -OutFile $target -UseBasicParsing
}
Write-Host "Done: $($notes.Count) samples in $dest"
