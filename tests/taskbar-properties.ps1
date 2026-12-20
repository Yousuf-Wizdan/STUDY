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
$icon=[TaskbarProperties]::Read($windowHandle,3)
$appId=[TaskbarProperties]::Read($windowHandle,5)
if($appId -ne 'app.studyline.desktop'){throw "Unexpected taskbar AppUserModelID: $appId"}
if($icon -ne "$expected,0"){throw "Unexpected taskbar icon: '$icon', expected '$expected,0'"}
if(!(Test-Path -LiteralPath $expected)){throw "Taskbar icon is missing: $expected"}
$loaded=[System.Drawing.Icon]::new($expected)
$loaded.Dispose()
Write-Output "PASS Windows taskbar AppUserModelID and readable ICO: $icon"
