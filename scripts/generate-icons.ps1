param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path,
  [string]$Source = ''
)

Add-Type -AssemblyName System.Drawing

if (-not $Source) {
  $Source = Join-Path $Root 'public\sitelogo.jpg'
}
if (-not (Test-Path $Source)) {
  throw "Logo source not found: $Source"
}

$logo = [System.Drawing.Image]::FromFile($Source)
$cream = [System.Drawing.Color]::FromArgb(255, 255, 248, 234)

function Save-AppIcon {
  param(
    [int]$Size,
    [string]$Path,
    [ValidateSet('default', 'round', 'maskable', 'foreground', 'monochrome')][string]$Mode = 'default',
    [double]$ContentScale = 1.0
  )

  $directory = Split-Path -Parent $Path
  if (-not (Test-Path $directory)) {
    New-Item -ItemType Directory -Force -Path $directory | Out-Null
  }

  $bitmap = New-Object System.Drawing.Bitmap($Size, $Size)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

  if ($Mode -eq 'round') {
    $clipPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $clipPath.AddEllipse(0, 0, $Size, $Size)
    $graphics.SetClip($clipPath)
  }

  $target = [double]$Size * $ContentScale
  $offset = ($Size - $target) / 2.0
  $rect = [System.Drawing.RectangleF]::new(
    [float]$offset, [float]$offset, [float]$target, [float]$target
  )

  if ($Mode -eq 'monochrome') {
    $tinted = New-Object System.Drawing.Bitmap([int]$target, [int]$target)
    $tintedGraphics = [System.Drawing.Graphics]::FromImage($tinted)
    $tintedGraphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $tintedGraphics.DrawImage($logo, 0, 0, [int]$target, [int]$target)
    $tintedGraphics.Dispose()
    for ($y = 0; $y -lt $tinted.Height; $y++) {
      for ($x = 0; $x -lt $tinted.Width; $x++) {
        $p = $tinted.GetPixel($x, $y)
        $lum = [int](0.299 * $p.R + 0.587 * $p.G + 0.114 * $p.B)
        $alpha = [Math]::Max(0, [Math]::Min(255, [int](($lum - 70) * 1.6)))
        $tinted.SetPixel($x, $y, [System.Drawing.Color]::FromArgb($alpha, $cream.R, $cream.G, $cream.B))
      }
    }
    $graphics.DrawImage($tinted, $rect)
    $tinted.Dispose()
  } else {
    if ($Mode -eq 'foreground') {
      $graphics.Clear([System.Drawing.Color]::Transparent)
    }
    $graphics.DrawImage($logo, $rect)
  }

  $bitmap.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
  $graphics.Dispose()
  $bitmap.Dispose()
}

function Save-EmbeddedSvg {
  param(
    [int]$Size,
    [string]$Path,
    [string]$Label
  )

  $ms = New-Object System.IO.MemoryStream
  $thumb = New-Object System.Drawing.Bitmap($Size, $Size)
  $g = [System.Drawing.Graphics]::FromImage($thumb)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.DrawImage($logo, 0, 0, $Size, $Size)
  $g.Dispose()
  $thumb.Save($ms, [System.Drawing.Imaging.ImageFormat]::Jpeg)
  $thumb.Dispose()
  $base64 = [Convert]::ToBase64String($ms.ToArray())
  $ms.Dispose()

  $svg = "<svg xmlns=`"http://www.w3.org/2000/svg`" viewBox=`"0 0 $Size $Size`" role=`"img`" aria-label=`"$Label`"><image href=`"data:image/jpeg;base64,$base64`" width=`"$Size`" height=`"$Size`"/></svg>"
  [System.IO.File]::WriteAllText($Path, $svg, [System.Text.UTF8Encoding]::new($false))
}

Save-EmbeddedSvg 512 (Join-Path $Root 'public\icon.svg') 'Shop Shravasti app icon'
Save-EmbeddedSvg 64 (Join-Path $Root 'public\favicon.svg') 'Shop Shravasti favicon'

Save-AppIcon 192 (Join-Path $Root 'public\icons\icon-192.png') 'default' 1.0
Save-AppIcon 512 (Join-Path $Root 'public\icons\icon-512.png') 'default' 1.0
Save-AppIcon 512 (Join-Path $Root 'public\icons\icon-maskable-512.png') 'maskable' 0.78

$densities = [ordered]@{
  mdpi    = 48
  hdpi    = 72
  xhdpi   = 96
  xxhdpi  = 144
  xxxhdpi = 192
}
foreach ($density in $densities.Keys) {
  $res = Join-Path $Root "android\app\src\main\res\mipmap-$density"
  Save-AppIcon $densities[$density] (Join-Path $res 'ic_launcher.png') 'default' 1.0
  Save-AppIcon $densities[$density] (Join-Path $res 'ic_launcher_round.png') 'round' 0.92
}

$foreground = [ordered]@{
  mdpi    = 108
  hdpi    = 162
  xhdpi   = 216
  xxhdpi  = 324
  xxxhdpi = 432
}
foreach ($density in $foreground.Keys) {
  $res = Join-Path $Root "android\app\src\main\res\mipmap-$density"
  Save-AppIcon $foreground[$density] (Join-Path $res 'ic_launcher_foreground.png') 'foreground' 0.72
  Save-AppIcon $foreground[$density] (Join-Path $res 'ic_launcher_monochrome.png') 'monochrome' 0.72
}

$logo.Dispose()
Write-Host 'Shop Shravasti icons generated from sitelogo.jpg.'
