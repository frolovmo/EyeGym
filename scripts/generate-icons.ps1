$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$assetDirectory = Join-Path (Split-Path -Parent $PSScriptRoot) 'public'
foreach ($asset in @(@('icon-192.png', 192), @('icon-512.png', 512), @('icon-maskable.png', 512), @('apple-touch-icon.png', 180))) {
    $size = [int]$asset[1]
    $bitmap = New-Object System.Drawing.Bitmap($size, $size)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.Clear([System.Drawing.ColorTranslator]::FromHtml('#164e40'))
    $pen = New-Object System.Drawing.Pen([System.Drawing.ColorTranslator]::FromHtml('#d9f4b0'), ($size * 0.045))
    $brush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml('#d9f4b0'))
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddBezier(($size * 0.2), ($size * 0.5), ($size * 0.34), ($size * 0.27), ($size * 0.66), ($size * 0.27), ($size * 0.8), ($size * 0.5))
    $path.AddBezier(($size * 0.8), ($size * 0.5), ($size * 0.66), ($size * 0.73), ($size * 0.34), ($size * 0.73), ($size * 0.2), ($size * 0.5))
    $graphics.DrawPath($pen, $path)
    $graphics.FillEllipse($brush, ($size * 0.4), ($size * 0.4), ($size * 0.2), ($size * 0.2))
    $bitmap.Save((Join-Path $assetDirectory $asset[0]), [System.Drawing.Imaging.ImageFormat]::Png)
    $path.Dispose(); $pen.Dispose(); $brush.Dispose(); $graphics.Dispose(); $bitmap.Dispose()
}
