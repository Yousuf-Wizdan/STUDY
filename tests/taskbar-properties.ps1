$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Add-Type @"
using System;
using System.Runtime.InteropServices;
[StructLayout(LayoutKind.Sequential)] public struct PropertyKey { public Guid fmtid; public uint pid; }
[StructLayout(LayoutKind.Explicit, Size=24)] public struct PropVariant { [FieldOffset(0)] public ushort vt; [FieldOffset(8)] public IntPtr value; }
[ComImport, Guid("886d8eeb-8cf2-4446-8d02-cdba1dbdcf99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] public interface IPropertyStore {
 void GetCount(out uint count);
 void GetAt(uint index, out PropertyKey key);
 void GetValue(ref PropertyKey key, out PropVariant value);
 void SetValue(ref PropertyKey key, ref PropVariant value);
 void Commit();
}
public class TaskbarProperties {
 [DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr hwnd, uint msg, IntPtr wParam, IntPtr lParam);
 [DllImport("shell32.dll", CharSet=CharSet.Unicode)] public static extern uint ExtractIconEx(string path, int index, out IntPtr large, out IntPtr small, uint count);
 [DllImport("user32.dll")] public static extern bool DestroyIcon(IntPtr icon);
 [DllImport("shell32.dll")] public static extern int SHGetPropertyStoreForWindow(IntPtr hwnd, ref Guid iid, out IPropertyStore store);
 [DllImport("ole32.dll")] public static extern int PropVariantClear(ref PropVariant value);
 public static string Read(long hwnd, uint pid) {
  Guid iid=typeof(IPropertyStore).GUID; IPropertyStore store;
  Marshal.ThrowExceptionForHR(SHGetPropertyStoreForWindow(new IntPtr(hwnd),ref iid,out store));
  try {
   PropertyKey key=new PropertyKey {fmtid=new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"),pid=pid};
   PropVariant value; store.GetValue(ref key,out value);
   try { return value.vt==31?Marshal.PtrToStringUni(value.value):null; }
   finally { PropVariantClear(ref value); }
  } finally { Marshal.ReleaseComObject(store); }
 }
}
"@
$windowHandle=[long]$args[0]
$expected=[IO.Path]::GetFullPath($args[1])
$expectedCommand='"' + $args[2] + '"'
if ($args[3]) { $expectedCommand += ' "' + $args[3] + '"' }
$command=[TaskbarProperties]::Read($windowHandle,2)
$icon=[TaskbarProperties]::Read($windowHandle,3)
$name=[TaskbarProperties]::Read($windowHandle,4)
$appId=[TaskbarProperties]::Read($windowHandle,5)
if($name -ne 'Studyline'){throw "Unexpected relaunch display name: $name"}
if($command -ne $expectedCommand){throw "Unexpected relaunch command: $command"}
if($appId -ne 'app.studyline.desktop'){throw "Unexpected taskbar AppUserModelID: $appId"}
if($icon -ne "$expected,0"){throw "Unexpected taskbar icon: '$icon', expected '$expected,0'"}
if(!(Test-Path -LiteralPath $expected)){throw "Taskbar icon is missing: $expected"}
# Compare the icons returned by the live window and Explorer's icon extractor
# against the Study S artwork. A valid file path alone can still show a generic icon.
function Assert-StudyIcon([IntPtr]$handle, [string]$source) {
  if ($handle -eq [IntPtr]::Zero) { throw "$source returned no icon" }
  $bitmap = [Drawing.Icon]::FromHandle($handle).ToBitmap()
  try {
    $orange = 0
    $ink = 0
    for ($y = 0; $y -lt $bitmap.Height; $y++) {
      for ($x = 0; $x -lt $bitmap.Width; $x++) {
        $pixel = $bitmap.GetPixel($x, $y)
        if ($pixel.A -lt 200) { continue }
        if ($pixel.R -gt 230 -and $pixel.G -ge 105 -and $pixel.G -le 150 -and $pixel.B -lt 80) { $orange++ }
        if ($pixel.R -lt 45 -and $pixel.G -lt 45 -and $pixel.B -lt 50) { $ink++ }
      }
    }
    $area = $bitmap.Width * $bitmap.Height
    if ($orange -lt 0.35 * $area -or $ink -lt 0.1 * $area) { throw "$source does not show the Study S logo" }
    Write-Output "PASS $source ($($bitmap.Width) px)"
  } finally { $bitmap.Dispose() }
}

# WM_GETICON, ICON_SMALL and ICON_BIG. Windows owns these handles.
foreach ($size in 0, 1) {
  Assert-StudyIcon ([TaskbarProperties]::SendMessage([IntPtr]$windowHandle, 0x7F, [IntPtr]$size, [IntPtr]::Zero)) "Window icon $size"
}
$large = $small = [IntPtr]::Zero
if ([TaskbarProperties]::ExtractIconEx($expected, 0, [ref]$large, [ref]$small, 1) -eq 0) { throw "Cannot extract $expected" }
try {
  Assert-StudyIcon $small 'Shell small icon'
  Assert-StudyIcon $large 'Shell large icon'
} finally {
  [void][TaskbarProperties]::DestroyIcon($small)
  [void][TaskbarProperties]::DestroyIcon($large)
}
