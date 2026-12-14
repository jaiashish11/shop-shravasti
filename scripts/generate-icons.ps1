param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
)

Add-Type -AssemblyName System.Drawing

function Get-HtmlColor([string]$hex) {
  [System.Drawing.ColorTranslator]::FromHtml($hex)
}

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

  $wine = Get-HtmlColor '#7a1c2b'
  $wineDark = Get-HtmlColor '#360910'
  $goldLight = Get-HtmlColor '#ffe6a6'
  $gold = Get-HtmlColor '#d8b26a'
  $cream = Get-HtmlColor '#fff8ea'

  if ($Mode -eq 'round') {
    $clipPath = New-Object System.Drawing.Drawing2D.GraphicsPath
    $clipPath.AddEllipse(0, 0, $Size, $Size)
    $graphics.SetClip($clipPath)
  }

  if ($Mode -eq 'default' -or $Mode -eq 'round' -or $Mode -eq 'maskable') {
    $bounds = New-Object System.Drawing.RectangleF(0, 0, $Size, $Size)
    $background = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
      $bounds, $wine, $wineDark, [System.Drawing.Drawing2D.LinearGradientMode]::Vertical
    )
    $graphics.FillRectangle($background, $bounds)
    $background.Dispose()
  } else {
    $graphics.Clear([System.Drawing.Color]::Transparent)
  }

  $unit = [double]$Size / 512.0
  $scale = $unit * $ContentScale
  $offset = [double]$Size * (1.0 - $ContentScale) / 2.0

  function Px([double]$x) { [float]($offset + $x * $scale) }
  function Rect([double]$x, [double]$y, [double]$w, [double]$h) {
    [System.Drawing.RectangleF]::new((Px $x), (Px $y), [float]($w * $scale), [float]($h * $scale))
  }

  $mono = $Mode -eq 'monochrome'
  $ringColor = if ($mono) { $cream } else { $gold }
  $fillColor = if ($mono) { $cream } else { $cream }
  $baseColor = if ($mono) { $cream } else { $gold }
  $lineColor = if ($mono) { $cream } else { $gold }

  $ringPen = New-Object System.Drawing.Pen($ringColor, [float](10 * $scale))
  $graphics.DrawEllipse($ringPen, (Rect 34 34 444 444))
  $ringPen.Dispose()

  $goldBrush = $null
  if ($mono) {
    $goldBrush = New-Object System.Drawing.SolidBrush($fillColor)
  } else {
    $goldBounds = Rect 202 112 108 108
    $goldBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
      $goldBounds, $goldLight, $gold, [System.Drawing.Drawing2D.LinearGradientMode]::Vertical
    )
  }
  $graphics.FillEllipse($goldBrush, (Rect 202 112 108 108))
  $goldBrush.Dispose()

  $creamBrush = New-Object System.Drawing.SolidBrush($fillColor)
  $spire = @(
    [System.Drawing.PointF]::new((Px 242), (Px 220)),
    [System.Drawing.PointF]::new((Px 270), (Px 220)),
    [System.Drawing.PointF]::new((Px 256), (Px 164))
  )
  $graphics.FillPolygon($creamBrush, $spire)
  $graphics.FillPie(
    $creamBrush,
    [int](Px 142), [int](Px 237), [int](228 * $scale), [int](160 * $scale),
    180, 180
  )

  $baseBrush = New-Object System.Drawing.SolidBrush($baseColor)
  $graphics.FillRectangle($baseBrush, (Rect 126 360 260 28))
  $baseBrush.Dispose()

  $linePen = New-Object System.Drawing.Pen($lineColor, [float](13 * $scale))
  $linePen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $linePen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $graphics.DrawLine($linePen, (Px 150), (Px 408), (Px 362), (Px 408))

  $wavePen = New-Object System.Drawing.Pen($lineColor, [float](12 * $scale))
  $wavePen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $wavePen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $wave = @(
    [System.Drawing.PointF]::new((Px 92), (Px 452)),
    [System.Drawing.PointF]::new((Px 166), (Px 449)),
    [System.Drawing.PointF]::new((Px 226), (Px 460)),
    [System.Drawing.PointF]::new((Px 286), (Px 449)),
    [System.Drawing.PointF]::new((Px 346), (Px 460)),
    [System.Drawing.PointF]::new((Px 420), (Px 452))
  )
  $graphics.DrawCurve($wavePen, $wave)
  $wavePen.Dispose()
  $linePen.Dispose()
  $creamBrush.Dispose()

  $bitmap.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
  $graphics.Dispose()
  $bitmap.Dispose()
}

Save-AppIcon 192 (Join-Path $Root 'public/icons/icon-192.png') 'default' 1.0
Save-AppIcon 512 (Join-Path $Root 'public/icons/icon-512.png') 'default' 1.0
Save-AppIcon 512 (Join-Path $Root 'public/icons/icon-maskable-512.png') 'maskable' 0.78

$densities = [ordered]@{
  mdpi    = 48
  hdpi    = 72
  xhdpi   = 96
  xxhdpi  = 144
  xxxhdpi = 192
}
foreach ($density in $densities.Keys) {
  $res = Join-Path $Root "android/app/src/main/res/mipmap-$density"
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
  $res = Join-Path $Root "android/app/src/main/res/mipmap-$density"
  Save-AppIcon $foreground[$density] (Join-Path $res 'ic_launcher_foreground.png') 'foreground' 0.72
  Save-AppIcon $foreground[$density] (Join-Path $res 'ic_launcher_monochrome.png') 'monochrome' 0.72
}

Write-Host 'Shop Shravasti icons generated.'
