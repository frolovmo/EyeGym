param([string]$ExerciseId)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$projectRoot = Split-Path -Parent $PSScriptRoot
foreach ($language in @('en', 'ru')) {
    $resource = Get-Content -LiteralPath (Join-Path $projectRoot "src/i18n/$language.json") -Encoding UTF8 -Raw | ConvertFrom-Json
    $audioDirectory = Join-Path $projectRoot "public/audio/$language"
    New-Item -ItemType Directory -Path $audioDirectory -Force | Out-Null
    $speaker = New-Object System.Speech.Synthesis.SpeechSynthesizer
    $speaker.SelectVoice($(if ($language -eq 'ru') { 'Microsoft Irina Desktop' } else { 'Microsoft Zira Desktop' }))
    $speaker.Rate = -1
    $audioFormat = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(16000, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)
    try {
        foreach ($exercise in $resource.e.PSObject.Properties) {
            if ($ExerciseId -and $exercise.Name -ne $ExerciseId) { continue }
            $speaker.SetOutputToWaveFile((Join-Path $audioDirectory "$($exercise.Name).wav"), $audioFormat)
            $speaker.Speak($exercise.Value.voice)
            $speaker.SetOutputToNull()
        }
        if ($ExerciseId) { continue }
        foreach ($cue in $resource.cues.PSObject.Properties) {
            $speaker.SetOutputToWaveFile((Join-Path $audioDirectory "cue-$($cue.Name).wav"), $audioFormat)
            $speaker.Speak($cue.Value)
            $speaker.SetOutputToNull()
        }
    } finally { $speaker.Dispose() }
}
Write-Output 'Generated offline English and Russian narration.'
