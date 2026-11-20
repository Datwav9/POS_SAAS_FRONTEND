Set objShell = CreateObject("WScript.Shell")
Set objFSO = CreateObject("Scripting.FileSystemObject")

' Obtener directorio del script
strScriptPath = objFSO.GetParentFolderName(WScript.ScriptFullName)
strNodePath = "C:\Program Files\nodejs\node.exe"
strAppPath = strScriptPath & "\dist\index.js"

' Verificar que exista node.exe
If Not objFSO.FileExists(strNodePath) Then
    MsgBox "Node.js no encontrado en: " & strNodePath, vbCritical, "Error"
    WScript.Quit
End If

' Verificar que exista el app
If Not objFSO.FileExists(strAppPath) Then
    MsgBox "Backend no encontrado en: " & strAppPath, vbCritical, "Error"
    WScript.Quit
End If

' Ejecutar Node.js en background sin ventana visible
objShell.Run strNodePath & " """ & strAppPath & """", 0, False

' Esperar 3 segundos
WScript.Sleep 3000
