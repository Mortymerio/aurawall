import { exec } from 'child_process'
import path from 'path'
import fs from 'fs'
import { promisify } from 'util'
import { screen } from 'electron'

const execAsync = promisify(exec)

// Path to store current state so we can re-stitch when one monitor changes
const STATE_FILE = path.join(process.env.APPDATA || '.', 'desktop-wallpaper-switcher', 'current_state.json')

export async function setWallpaper(imagePath: string, monitorIndex: number = 0, fitMode: 'fill' | 'fit' | 'stretch' | 'center' = 'fill') {
  const absolutePath = path.resolve(imagePath)
  const displays = screen.getAllDisplays().sort((a, b) => a.bounds.x - b.bounds.x)
  
  // 1. Update/Initialize state with fitMode
  let state: Record<number, { path: string, fit: string }> = {}
  try {
    if (fs.existsSync(STATE_FILE)) {
      state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'))
    }
  } catch (e) {}
  
  state[monitorIndex] = { path: absolutePath, fit: fitMode }
  if (!fs.existsSync(path.dirname(STATE_FILE))) fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true })
  fs.writeFileSync(STATE_FILE, JSON.stringify(state), 'utf8')

  // 2. Prepare the Stitching Script (Using PNG for zero quality loss)
  const combinedPath = path.join(path.dirname(STATE_FILE), 'combined_wallpaper.png')
  const tempPs1 = path.join(process.env.TEMP || '.', `aura_stitch_${Date.now()}.ps1`)
  
  const minX = Math.min(...displays.map(d => d.bounds.x * d.scaleFactor))
  const minY = Math.min(...displays.map(d => d.bounds.y * d.scaleFactor))
  const maxX = Math.max(...displays.map(d => (d.bounds.x + d.bounds.width) * d.scaleFactor))
  const maxY = Math.max(...displays.map(d => (d.bounds.y + d.bounds.height) * d.scaleFactor))
  const totalW = maxX - minX
  const totalH = maxY - minY

  const psScript = `
Add-Type -AssemblyName System.Drawing
$bmp = New-Object System.Drawing.Bitmap(${totalW}, ${totalH})
$g = [System.Drawing.Graphics]::FromImage($bmp)

$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

$g.Clear([System.Drawing.Color]::Black)

${displays.map((d, i) => {
    const config = state[i] || { path: absolutePath, fit: fitMode }
    if (!fs.existsSync(config.path)) return ''
    
    const pX = (d.bounds.x * d.scaleFactor) - minX
    const pY = (d.bounds.y * d.scaleFactor) - minY
    const pW = d.bounds.width * d.scaleFactor
    const pH = d.bounds.height * d.scaleFactor
    
    return `
    try {
        $img = [System.Drawing.Image]::FromFile("${config.path.replace(/\\/g, '\\\\')}")
        $rect = New-Object System.Drawing.Rectangle(${pX}, ${pY}, ${pW}, ${pH})
        $mode = "${config.fit}".ToLower()
        if ([string]::IsNullOrEmpty($mode)) { $mode = "fill" }

        if ($mode -eq "stretch") {
            $g.DrawImage($img, $rect)
        } elseif ($mode -eq "fit") {
            $ratio = [Math]::Min($rect.Width / $img.Width, $rect.Height / $img.Height)
            $newW = [int]($img.Width * $ratio)
            $newH = [int]($img.Height * $ratio)
            $dX = $rect.X + [int](($rect.Width - $newW) / 2)
            $dY = $rect.Y + [int](($rect.Height - $newH) / 2)
            $destRect = New-Object System.Drawing.Rectangle($dX, $dY, $newW, $newH)
            $g.DrawImage($img, $destRect)
        } elseif ($mode -eq "center") {
            $dX = $rect.X + [int](($rect.Width - $img.Width) / 2)
            $dY = $rect.Y + [int](($rect.Height - $img.Height) / 2)
            $destRect = New-Object System.Drawing.Rectangle($dX, $dY, $img.Width, $img.Height)
            $g.DrawImage($img, $destRect)
        } else { # Default to Fill
            $ratio = [Math]::Max($rect.Width / $img.Width, $rect.Height / $img.Height)
            $newW = [int]($img.Width * $ratio)
            $newH = [int]($img.Height * $ratio)
            $srcW = [int]($rect.Width / $ratio)
            $srcH = [int]($rect.Height / $ratio)
            $srcX = [int](($img.Width - $srcW) / 2)
            $srcY = [int](($img.Height - $srcH) / 2)
            $srcRect = New-Object System.Drawing.Rectangle($srcX, $srcY, $srcW, $srcH)
            $g.DrawImage($img, $rect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
        }
        $img.Dispose()
    } catch {}
    `
}).join('\n')}

$g.Dispose()
$bmp.Save("${combinedPath.replace(/\\/g, '\\\\')}", [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()

# Apply as SPAN (Style 22)
$regPath = "HKCU:\\Control Panel\\Desktop"
Set-ItemProperty -Path $regPath -Name "WallpaperStyle" -Value "22"
Set-ItemProperty -Path $regPath -Name "TileWallpaper" -Value "0"
Set-ItemProperty -Path $regPath -Name "Wallpaper" -Value "${combinedPath}"

$code = @"
using System.Runtime.InteropServices;
public class Win { [DllImport("user32.dll")] public static extern int SystemParametersInfo(int uAction, int uParam, string lpvParam, int fuWinIni); }
"@
Add-Type -TypeDefinition $code -ErrorAction SilentlyContinue
[Win]::SystemParametersInfo(20, 0, "${combinedPath}", 3)
`

  try {
    fs.writeFileSync(tempPs1, psScript, 'utf8')
    await execAsync(`powershell -ExecutionPolicy Bypass -File "${tempPs1}"`)
    console.log(`[AuraWall] Geo-Stitched wallpaper applied for monitor ${monitorIndex}`)
    setTimeout(() => { try { if (fs.existsSync(tempPs1)) fs.unlinkSync(tempPs1) } catch {} }, 2000)
  } catch (error) {
    console.error('[AuraWall] Stitching Error:', error)
  }
}

export async function getMonitorCount(): Promise<number> {
  const psScript = `
$Definition = @"
using System;
using System.Runtime.InteropServices;

namespace Wallpaper {
    [ComImport, Guid("BAD19C5B-E4C2-435C-8636-4E65D79CC792"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    public interface IDesktopWallpaper {
        void SetWallpaper([MarshalAs(UnmanagedType.LPWStr)] string monitorID, [MarshalAs(UnmanagedType.LPWStr)] string wallpaper);
        [return: MarshalAs(UnmanagedType.LPWStr)]
        string GetWallpaper([MarshalAs(UnmanagedType.LPWStr)] string monitorID);
        [return: MarshalAs(UnmanagedType.LPWStr)]
        string GetMonitorDevicePathAt(uint monitorIndex);
        uint GetMonitorDevicePathCount();
    }

    [ComImport, Guid("C2CF31FF-3393-473B-BA75-B23E628CD43C")]
    public class DesktopWallpaperClass {}
}
"@

Add-Type -TypeDefinition $Definition -ErrorAction SilentlyContinue
try {
    $wallpaper = [Wallpaper.IDesktopWallpaper](New-Object Wallpaper.DesktopWallpaperClass)
    $wallpaper.GetMonitorDevicePathCount()
} catch {
    # Fallback to standard screen count if COM fails
    Add-Type -AssemblyName System.Windows.Forms
    [System.Windows.Forms.Screen]::AllScreens.Count
}
`
  try {
    const { stdout } = await execAsync(`powershell -Command "${psScript.replace(/"/g, '\\"')}"`)
    return parseInt(stdout.trim(), 10) || 1
  } catch (error) {
    console.error('Error getting monitor count:', error)
    return 1
  }
}
