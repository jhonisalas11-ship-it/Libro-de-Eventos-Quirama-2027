Attribute VB_Name = "modQuiramaLibro"
Option Explicit

' =============================================================================
' LIBRO DIGITAL DE EVENTOS 2027 - COMFENALCO ANTIOQUIA | RECINTO QUIRAMA
' Modulo principal de navegacion, validacion, exportacion PDF/Texto y JSON
' =============================================================================

Public gEditRow As Long
Public gPresetDate As String
Public gPresetSalon As String

Public Function ObtenerOperadorActivo() As String
    Dim v As String
    v = Trim(CStr(ThisWorkbook.Worksheets("Catalogos").Range("B2").Value))
    If v = "" Then v = "Coordinación Eventos Quirama"
    ObtenerOperadorActivo = v
End Function

Public Sub CambiarOperador()
    Dim nuevo As String
    nuevo = InputBox("Ingrese el nombre completo del operador responsable para trazabilidad:", _
                     "Usuario Responsable – Recinto Quirama", ObtenerOperadorActivo())
    If Trim(nuevo) <> "" Then
        ThisWorkbook.Worksheets("Catalogos").Range("B2").Value = Trim(nuevo)
        MsgBox "Operador activo actualizado a: " & Trim(nuevo), vbInformation, "Recinto Quirama"
    End If
End Sub

Public Sub AbrirFormularioNuevaReserva()
    gEditRow = 0
    gPresetDate = Format(CDate(ThisWorkbook.Worksheets("Libro_Diario").Range("C4").Value), "yyyy-mm-dd")
    gPresetSalon = ""
    frmReserva.Show
End Sub

Public Sub AbrirFormularioDesdeCelda(ByVal ws As Worksheet, ByVal Target As Range)
    Dim rowIdx As Long, colIdx As Long
    rowIdx = Target.Row
    colIdx = Target.Column

    If ws.Name = "Base_Reservas" Then
        If rowIdx >= 5 And Trim(CStr(ws.Cells(rowIdx, 4).Value)) <> "" Then
            gEditRow = rowIdx
            frmReserva.Show
        End If
        Exit Sub
    End If

    If ws.Name = "Libro_Diario" Then
        If rowIdx >= 10 And rowIdx <= 140 And colIdx >= 2 And colIdx <= 49 Then
            Dim dayIdx As Long, salonIdx As Long, baseCol As Long, slotCode As Variant
            dayIdx = (colIdx - 2) \ 7
            baseCol = 2 + dayIdx * 7
            If colIdx <= baseCol + 5 Then
                salonIdx = (rowIdx - 10) \ 12
                If dayIdx >= 0 And dayIdx <= 6 And salonIdx >= 0 And salonIdx <= 10 Then
                    slotCode = ThisWorkbook.Worksheets("Catalogos").Cells(10 + salonIdx, 42 + dayIdx).Value
                    If IsNumeric(slotCode) Then
                        If CLng(slotCode) > 0 Then
                            gEditRow = 4 + CLng(slotCode)
                            frmReserva.Show
                        ElseIf CLng(slotCode) = 0 Then
                            gEditRow = 0
                            gPresetDate = CStr(ThisWorkbook.Worksheets("Catalogos").Cells(10 + dayIdx, 34).Value)
                            gPresetSalon = CStr(ThisWorkbook.Worksheets("Config_Salones").Cells(5 + salonIdx, 3).Value)
                            frmReserva.Show
                        End If
                    End If
                End If
            End If
        End If
        Exit Sub
    End If

    If ws.Name = "Resumen_Semanal" Then
        If rowIdx >= 14 And rowIdx <= 35 And colIdx >= 3 And colIdx <= 16 Then
            Dim dIdx As Long, sIdx As Long, isoDt As String, salName As String, mRow As Variant
            dIdx = (colIdx - 3) \ 2
            sIdx = (rowIdx - 14) \ 2
            isoDt = CStr(ThisWorkbook.Worksheets("Catalogos").Cells(10 + dIdx, 38).Value)
            salName = CStr(ThisWorkbook.Worksheets("Config_Salones").Cells(5 + sIdx, 3).Value)
            If isoDt <> "" Then
                On Error Resume Next
                mRow = Application.Match(isoDt & "__" & salName, _
                       ThisWorkbook.Worksheets("Base_Reservas").Range("AR5:AR500"), 0)
                On Error GoTo 0
                If Not IsError(mRow) And Not IsEmpty(mRow) Then
                    gEditRow = 4 + CLng(mRow)
                    frmReserva.Show
                Else
                    gEditRow = 0
                    gPresetDate = isoDt
                    gPresetSalon = salName
                    frmReserva.Show
                End If
            End If
        End If
    End If
End Sub

Public Sub NavegarSemanaAnterior()
    MoverFechaLibro -1
End Sub

Public Sub NavegarSemanaSiguiente()
    MoverFechaLibro 1
End Sub

Private Sub MoverFechaLibro(ByVal direccion As Long)
    Dim ws As Worksheet, dt As Date, delta As Long, vista As String
    Set ws = ThisWorkbook.Worksheets("Libro_Diario")
    vista = CStr(ws.Range("E4").Value)
    delta = IIf(vista = "Día", 1, 7) * direccion
    dt = CDate(ws.Range("C4").Value) + delta
    If dt < DateSerial(2027, 1, 1) Then dt = DateSerial(2027, 1, 1)
    If dt > DateSerial(2027, 12, 31) Then dt = DateSerial(2027, 12, 31)
    ws.Range("C4").Value = dt
End Sub

Public Sub AlternarVistaLibro()
    Dim ws As Worksheet
    Set ws = ThisWorkbook.Worksheets("Libro_Diario")
    If CStr(ws.Range("E4").Value) = "Semana" Then
        ws.Range("E4").Value = "Día"
    Else
        ws.Range("E4").Value = "Semana"
    End If
End Sub

Public Sub LimpiarFiltrosLibro()
    Dim ws As Worksheet
    Set ws = ThisWorkbook.Worksheets("Libro_Diario")
    ws.Range("G4").Value = "TODOS"
    ws.Range("I4").Value = "TODOS"
    ws.Range("K4").Value = "TODOS"
    ws.Range("M4").Value = ""
End Sub

Public Sub LimpiarFiltrosSemanal()
    Dim ws As Worksheet
    Set ws = ThisWorkbook.Worksheets("Resumen_Semanal")
    ws.Range("E4").Value = "TODOS"
    ws.Range("G4").Value = "TODOS"
    ws.Range("I4").Value = "TODOS"
End Sub

Public Sub ResumenSemanaAnterior()
    MoverSemanaResumen -1
End Sub

Public Sub ResumenSemanaSiguiente()
    MoverSemanaResumen 1
End Sub

Private Sub MoverSemanaResumen(ByVal delta As Long)
    Dim wsCat As Worksheet, wsRes As Worksheet, idx As Long
    Set wsCat = ThisWorkbook.Worksheets("Catalogos")
    Set wsRes = ThisWorkbook.Worksheets("Resumen_Semanal")
    idx = CLng(wsCat.Range("AK2").Value) + delta
    If idx < 1 Then idx = 1
    If idx > 53 Then idx = 53
    wsRes.Range("C4").Value = wsCat.Cells(idx + 1, 18).Value
End Sub

Public Sub ExportarLibroPdf()
    Dim fPath As Variant
    fPath = Application.GetSaveAsFilename("Libro-Eventos-2027-Quirama.pdf", "Archivos PDF (*.pdf), *.pdf")
    If VarType(fPath) = vbBoolean And fPath = False Then Exit Sub
    ThisWorkbook.Worksheets("Libro_Diario").ExportAsFixedFormat Type:=xlTypePDF, Filename:=CStr(fPath), Quality:=xlQualityStandard, OpenAfterPublish:=True
End Sub

Public Sub ExportarResumenSemanalPdf()
    Dim fPath As Variant
    fPath = Application.GetSaveAsFilename("Resumen-Semanal-Quirama-2027.pdf", "Archivos PDF (*.pdf), *.pdf")
    If VarType(fPath) = vbBoolean And fPath = False Then Exit Sub
    ThisWorkbook.Worksheets("Resumen_Semanal").ExportAsFixedFormat Type:=xlTypePDF, Filename:=CStr(fPath), Quality:=xlQualityStandard, OpenAfterPublish:=True
End Sub

Public Sub CopiarResumenSemanalTexto()
    Dim wsRes As Worksheet, wsBase As Worksheet, sb As String
    Dim r As Long, lastDate As String, fDt As String
    Set wsRes = ThisWorkbook.Worksheets("Resumen_Semanal")
    Set wsBase = ThisWorkbook.Worksheets("Base_Reservas")

    sb = "*RESUMEN SEMANAL DE EVENTOS CONFIRMADOS - RECINTO QUIRAMA 2027*" & vbCrLf
    sb = sb & "*" & CStr(wsRes.Range("C4").Value) & "*" & vbCrLf
    sb = sb & "----------------------------------------" & vbCrLf
    sb = sb & "- Eventos confirmados: " & CStr(wsRes.Range("B6").Value) & vbCrLf
    sb = sb & "- Total PAX semana: " & CStr(wsRes.Range("E6").Value) & " asistentes" & vbCrLf
    sb = sb & "- Ocupacion 11 salones: " & Format(wsRes.Range("I6").Value, "0%") & vbCrLf
    sb = sb & "- Desayunos: " & CStr(wsRes.Range("B10").Value) & vbCrLf
    sb = sb & "- Ref. AM: " & CStr(wsRes.Range("D10").Value) & vbCrLf
    sb = sb & "- Almuerzos: " & CStr(wsRes.Range("F10").Value) & vbCrLf
    sb = sb & "- Ref. PM: " & CStr(wsRes.Range("H10").Value) & vbCrLf
    sb = sb & "- Cenas: " & CStr(wsRes.Range("J10").Value) & vbCrLf
    sb = sb & "- Cafe: " & CStr(wsRes.Range("L10").Value) & vbCrLf
    sb = sb & "- Alojamiento: " & CStr(wsRes.Range("N10").Value) & vbCrLf & vbCrLf

    sb = sb & "*PROGRAMACION DETALLADA:*" & vbCrLf
    lastDate = ""
    For r = 40 To 64
        If Trim(CStr(wsRes.Cells(r, 2).Value)) = "" Then Exit For
        fDt = Format(CDate(wsRes.Cells(r, 2).Value), "yyyy-mm-dd")
        If fDt <> lastDate Then
            lastDate = fDt
            sb = sb & vbCrLf & "FECHA: " & fDt & vbCrLf
        End If
        sb = sb & "- " & CStr(wsRes.Cells(r, 3).Value) & " | " & CStr(wsRes.Cells(r, 5).Value) & _
             " (" & CStr(wsRes.Cells(r, 4).Value) & " PAX | " & CStr(wsRes.Cells(r, 7).Value) & ")" & vbCrLf
        sb = sb & "  Servicios: " & CStr(wsRes.Cells(r, 9).Value) & " | " & Replace(CStr(wsRes.Cells(r, 11).Value), vbLf, " | ") & vbCrLf
        sb = sb & "  Obs: " & CStr(wsRes.Cells(r, 13).Value) & vbCrLf
    Next r

    Dim objData As Object
    Set objData = CreateObject("New:{1C3B4210-F441-11CE-B9EA-00AA006B1A69}")
    objData.SetText sb
    objData.PutInClipboard
    MsgBox "Resumen semanal copiado al portapapeles (listo para WhatsApp o correo).", vbInformation, "Recinto Quirama"
End Sub

Public Sub ExportarRespaldoJSON()
    Dim fPath As Variant, wsBase As Worksheet, wsSal As Worksheet
    Dim r As Long, json As String, firstItem As Boolean
    fPath = Application.GetSaveAsFilename("Respaldo-Libro-Eventos-2027-Quirama-" & Format(Date, "yyyy-mm-dd") & ".json", "Archivos JSON (*.json), *.json")
    If VarType(fPath) = vbBoolean And fPath = False Then Exit Sub

    Set wsBase = ThisWorkbook.Worksheets("Base_Reservas")
    Set wsSal = ThisWorkbook.Worksheets("Config_Salones")

    json = "{" & vbCrLf & _
           "  ""app"": ""Libro Digital de Eventos 2027 - Comfenalco Antioquia | Recinto Quirama""," & vbCrLf & _
           "  ""version"": ""2.0""," & vbCrLf & _
           "  ""exportedAt"": """ & Format(Now, "yyyy-mm-dd\THH:nn:ss") & """," & vbCrLf & _
           "  ""exportedBy"": """ & JsonEsc(ObtenerOperadorActivo()) & """," & vbCrLf & _
           "  ""reservations"": [" & vbCrLf

    firstItem = True
    For r = 5 To 500
        If Trim(CStr(wsBase.Cells(r, 4).Value)) <> "" Then
            Dim salId As String
            salId = ObtenerSalonIdPorNombre(CStr(wsBase.Cells(r, 3).Value))
            If Not firstItem Then json = json & "," & vbCrLf
            firstItem = False
            json = json & "    {" & vbCrLf & _
                "      ""id"": """ & JsonEsc(CStr(wsBase.Cells(r, 1).Value)) & """," & vbCrLf & _
                "      ""date"": """ & Format(CDate(wsBase.Cells(r, 2).Value), "yyyy-mm-dd") & """," & vbCrLf & _
                "      ""salonId"": """ & JsonEsc(salId) & """," & vbCrLf & _
                "      ""empresa"": """ & JsonEsc(CStr(wsBase.Cells(r, 4).Value)) & """," & vbCrLf & _
                "      ""nitCc"": """ & JsonEsc(CStr(wsBase.Cells(r, 5).Value)) & """," & vbCrLf & _
                "      ""contacto"": """ & JsonEsc(CStr(wsBase.Cells(r, 6).Value)) & """," & vbCrLf & _
                "      ""tel"": """ & JsonEsc(CStr(wsBase.Cells(r, 7).Value)) & """," & vbCrLf & _
                "      ""ejecutivo"": """ & JsonEsc(CStr(wsBase.Cells(r, 8).Value)) & """," & vbCrLf & _
                "      ""telEjecutivo"": """ & JsonEsc(CStr(wsBase.Cells(r, 9).Value)) & """," & vbCrLf & _
                "      ""gestor"": """ & JsonEsc(CStr(wsBase.Cells(r, 10).Value)) & """," & vbCrLf & _
                "      ""ofertaNo"": """ & JsonEsc(CStr(wsBase.Cells(r, 11).Value)) & """," & vbCrLf & _
                "      ""herculesTicket"": """ & JsonEsc(CStr(wsBase.Cells(r, 12).Value)) & """," & vbCrLf & _
                "      ""reservaZeus"": """ & JsonEsc(CStr(wsBase.Cells(r, 13).Value)) & """," & vbCrLf & _
                "      ""cantidadPax"": " & CLng(Val(wsBase.Cells(r, 14).Value)) & "," & vbCrLf & _
                "      ""acomodacion"": """ & JsonEsc(CStr(wsBase.Cells(r, 15).Value)) & """," & vbCrLf & _
                "      ""tipoEvento"": """ & JsonEsc(CStr(wsBase.Cells(r, 16).Value)) & """," & vbCrLf & _
                "      ""videoBeamSonido"": """ & JsonEsc(CStr(wsBase.Cells(r, 17).Value)) & """," & vbCrLf & _
                "      ""deposito"": """ & JsonEsc(CStr(wsBase.Cells(r, 18).Value)) & """," & vbCrLf & _
                "      ""desayuno"": """ & JsonEsc(CStr(wsBase.Cells(r, 19).Value)) & """," & vbCrLf & _
                "      ""refrigerioAm"": """ & JsonEsc(CStr(wsBase.Cells(r, 20).Value)) & """," & vbCrLf & _
                "      ""almuerzo"": """ & JsonEsc(CStr(wsBase.Cells(r, 21).Value)) & """," & vbCrLf & _
                "      ""refrigerioPm"": """ & JsonEsc(CStr(wsBase.Cells(r, 22).Value)) & """," & vbCrLf & _
                "      ""cena"": """ & JsonEsc(CStr(wsBase.Cells(r, 23).Value)) & """," & vbCrLf & _
                "      ""estacionCafe"": """ & JsonEsc(CStr(wsBase.Cells(r, 24).Value)) & """," & vbCrLf & _
                "      ""alojamiento"": """ & JsonEsc(CStr(wsBase.Cells(r, 25).Value)) & """," & vbCrLf & _
                "      ""observaciones"": """ & JsonEsc(CStr(wsBase.Cells(r, 26).Value)) & """," & vbCrLf & _
                "      ""status"": ""CONFIRMADA""," & vbCrLf & _
                "      ""updatedAt"": """ & JsonEsc(CStr(wsBase.Cells(r, 28).Value)) & """," & vbCrLf & _
                "      ""savedBy"": """ & JsonEsc(CStr(wsBase.Cells(r, 29).Value)) & """" & vbCrLf & _
                "    }"
        End If
    Next r
    json = json & vbCrLf & "  ]" & vbCrLf & "}" & vbCrLf

    Dim stm As Object
    Set stm = CreateObject("ADODB.Stream")
    stm.Type = 2
    stm.Charset = "utf-8"
    stm.Open
    stm.WriteText json
    stm.SaveToFile CStr(fPath), 2
    stm.Close
    MsgBox "Respaldo JSON exportado correctamente.", vbInformation, "Recinto Quirama"
End Sub

Private Function ObtenerSalonIdPorNombre(ByVal nombre As String) As String
    Dim wsSal As Worksheet, r As Long
    Set wsSal = ThisWorkbook.Worksheets("Config_Salones")
    For r = 5 To 25
        If UCase(Trim(CStr(wsSal.Cells(r, 3).Value))) = UCase(Trim(nombre)) Then
            ObtenerSalonIdPorNombre = CStr(wsSal.Cells(r, 2).Value)
            Exit Function
        End If
    Next r
    ObtenerSalonIdPorNombre = nombre
End Function

Private Function JsonEsc(ByVal s As String) As String
    s = Replace(s, "\", "\\")
    s = Replace(s, """", "\""")
    s = Replace(s, vbCrLf, "\n")
    s = Replace(s, vbCr, "\n")
    s = Replace(s, vbLf, "\n")
    JsonEsc = s
End Function
