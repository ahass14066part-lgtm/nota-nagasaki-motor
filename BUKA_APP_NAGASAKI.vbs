Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
appDir = fso.GetParentFolderName(WScript.ScriptFullName)
shell.CurrentDirectory = appDir

Function IsServerUp()
  On Error Resume Next
  Set http = CreateObject("MSXML2.ServerXMLHTTP.6.0")
  http.setTimeouts 400, 400, 400, 400
  http.Open "GET", "http://127.0.0.1:3000/api/info", False
  http.Send
  IsServerUp = (Err.Number = 0 And http.Status = 200)
  On Error GoTo 0
End Function

If Not IsServerUp() Then
  shell.Run "cmd /c cd /d """ & appDir & """ && node server.js", 0, False
  For i = 1 To 20
    WScript.Sleep 200
    If IsServerUp() Then Exit For
  Next
End If

chromePath = "C:\Program Files\Google\Chrome\Application\chrome.exe"
edgePath = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"

If fso.FileExists(chromePath) Then
  shell.Run """" & chromePath & """ --app=http://localhost:3000 --window-size=1200,800", 1, False
ElseIf fso.FileExists(edgePath) Then
  shell.Run """" & edgePath & """ --app=http://localhost:3000 --window-size=1200,800", 1, False
Else
  shell.Run "http://localhost:3000", 1, False
End If
