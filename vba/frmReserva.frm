VERSION 5.00
Begin {C62A69F0-16DC-11CE-9E98-00AA00574A4F} frmReserva 
   Caption         =   "Libro Digital de Eventos 2027 - Recinto Quirama"
   ClientHeight    =   9400
   ClientLeft      =   120
   ClientTop       =   465
   ClientWidth     =   13200
   StartUpPosition =   1  'CenterOwner
End
Attribute VB_Name = "frmReserva"
Attribute VB_GlobalNameSpace = False
Attribute VB_Creatable = False
Attribute VB_PredeclaredId = True
Attribute VB_Exposed = False
Option Explicit

' =============================================================================
' FORMULARIO MODAL DE RESERVA (23 CAMPOS + VALIDACION ESTRICTA + AFORO)
' Replica exacta del modal web de Libro Digital de Eventos 2027 - Quirama
' =============================================================================

Private WithEvents cmbSalonCtrl As MSForms.ComboBox
Private WithEvents txtFechaCtrl As MSForms.TextBox
Private WithEvents cmbAcomCtrl As MSForms.ComboBox
Private WithEvents btnGuardarCtrl As MSForms.CommandButton
Private WithEvents btnEliminarCtrl As MSForms.CommandButton
Private WithEvents btnCancelarCtrl As MSForms.CommandButton
Private WithEvents btnSinObsCtrl As MSForms.CommandButton

Private lblEstadoSlot As MSForms.Label
Private lblAforoHint As MSForms.Label
Private lblTraceInfo As MSForms.Label

Private ctrls As Object ' Scripting.Dictionary of field controls

Private Sub UserForm_Initialize()
    Set ctrls = CreateObject("Scripting.Dictionary")
    Me.BackColor = RGB(248, 250, 252)

    ' Header
    AddHeaderBanner
    ' Slot bar: Fecha + Salon + Badge
    AddSlotSelectorBar
    ' 3 Columns (22 fields)
    AddThreeColumns
    ' Observaciones + Traceability + Footer buttons
    AddBottomSection
    ' Load catalogs & editing data
    LoadCatalogOptions
    LoadFormData
    UpdateSlotAndCapacityUI
End Sub

Private Sub AddHeaderBanner()
    Dim lblT As MSForms.Label
    Set lblT = Me.Controls.Add("Forms.Label.1", "lblModalTitle", True)
    With lblT
        .Left = 14: .Top = 8: .Width = 620: .Height = 20
        .Caption = IIf(gEditRow > 0, "Editar Reserva CONFIRMADA - Libro de Eventos 2027", "Nueva Reserva - Libro de Eventos 2027")
        .Font.Name = "Segoe UI": .Font.Size = 12: .Font.Bold = True
        .ForeColor = RGB(0, 104, 71)
        .BackStyle = 0
    End With
End Sub

Private Sub AddSlotSelectorBar()
    Dim lF As MSForms.Label, lS As MSForms.Label
    Set lF = Me.Controls.Add("Forms.Label.1", "lbl_fecha", True)
    lF.Left = 14: lF.Top = 34: lF.Width = 140: lF.Height = 14
    lF.Caption = "FECHA (YYYY-MM-DD) *": lF.Font.Bold = True: lF.Font.Size = 8: lF.BackStyle = 0

    Set txtFechaCtrl = Me.Controls.Add("Forms.TextBox.1", "fld_date", True)
    txtFechaCtrl.Left = 14: txtFechaCtrl.Top = 49: txtFechaCtrl.Width = 135: txtFechaCtrl.Height = 20

    Set lS = Me.Controls.Add("Forms.Label.1", "lbl_salon", True)
    lS.Left = 160: lS.Top = 34: lS.Width = 220: lS.Height = 14
    lS.Caption = "SALON OFICIAL RECINTO QUIRAMA *": lS.Font.Bold = True: lS.Font.Size = 8: lS.BackStyle = 0

    Set cmbSalonCtrl = Me.Controls.Add("Forms.ComboBox.1", "fld_salon", True)
    cmbSalonCtrl.Left = 160: cmbSalonCtrl.Top = 49: cmbSalonCtrl.Width = 240: cmbSalonCtrl.Height = 20
    cmbSalonCtrl.Style = fmStyleDropDownList

    Set lblEstadoSlot = Me.Controls.Add("Forms.Label.1", "lblSlotBadge", True)
    lblEstadoSlot.Left = 412: lblEstadoSlot.Top = 42: lblEstadoSlot.Width = 235: lblEstadoSlot.Height = 26
    lblEstadoSlot.TextAlign = fmTextAlignCenter
    lblEstadoSlot.Font.Bold = True: lblEstadoSlot.Font.Size = 8
    lblEstadoSlot.BorderStyle = fmBorderStyleSingle
End Sub

Private Sub AddThreeColumns()
    Dim colLefts(2) As Single
    colLefts(0) = 14: colLefts(1) = 228: colLefts(2) = 442

    ' Col 1 (7 fields)
    AddColTitle colLefts(0), "Columna 1 - Cliente y Comercial"
    AddField colLefts(0), 102, "empresa", "1. EMPRESA *", "text"
    AddField colLefts(0), 138, "nitCc", "2. NIT/CC (solo numeros) *", "text"
    AddField colLefts(0), 174, "contacto", "3. CONTACTO (Opcional)", "text"
    AddField colLefts(0), 210, "tel", "4. TEL (Opcional 7-10 dig.)", "text"
    AddField colLefts(0), 246, "ejecutivo", "5. EJECUTIVO *", "text"
    AddField colLefts(0), 282, "telEjecutivo", "6. TEL EJECUTIVO (10 dig.) *", "text"
    AddField colLefts(0), 318, "gestor", "7. GESTOR *", "combo"

    ' Col 2 (8 fields)
    AddColTitle colLefts(1), "Columna 2 - Operacion y Montaje"
    AddField colLefts(1), 102, "ofertaNo", "8. OFERTA N (Opcional)", "text"
    AddField colLefts(1), 138, "herculesTicket", "9. HERCULES TICKET (Opc.)", "text"
    AddField colLefts(1), 174, "reservaZeus", "10. RESERVA ZEUS (Opcional)", "text"
    AddField colLefts(1), 210, "cantidadPax", "11. CANTIDAD PAX *", "text"
    AddField colLefts(1), 246, "acomodacion", "12. ACOMODACION *", "combo_acom"
    AddField colLefts(1), 282, "tipoEvento", "13. TIPO DE EVENTO *", "combo"
    AddField colLefts(1), 318, "videoBeamSonido", "14. VIDEO BEAM/SONIDO *", "combo"
    AddField colLefts(1), 354, "deposito", "15. DEPOSITO *", "combo_edit"

    ' Col 3 (7 fields)
    AddColTitle colLefts(2), "Columna 3 - A&B y Alojamiento"
    AddField colLefts(2), 102, "desayuno", "16. DESAYUNO *", "combo"
    AddField colLefts(2), 138, "refrigerioAm", "17. REFRIGERIO AM *", "combo"
    AddField colLefts(2), 174, "almuerzo", "18. ALMUERZO *", "combo"
    AddField colLefts(2), 210, "refrigerioPm", "19. REFRIGERIO PM *", "combo"
    AddField colLefts(2), 246, "cena", "20. CENA *", "combo"
    AddField colLefts(2), 282, "estacionCafe", "21. ESTACION DE CAFE *", "combo"
    AddField colLefts(2), 318, "alojamiento", "22. ALOJAMIENTO *", "combo"

    Set lblAforoHint = Me.Controls.Add("Forms.Label.1", "lblAforoHint", True)
    lblAforoHint.Left = 442: lblAforoHint.Top = 356: lblAforoHint.Width = 205: lblAforoHint.Height = 32
    lblAforoHint.Font.Size = 8: lblAforoHint.ForeColor = RGB(22, 101, 52): lblAforoHint.BackStyle = 0
End Sub

Private Sub AddColTitle(ByVal x As Single, ByVal title As String)
    Dim lbl As MSForms.Label
    Set lbl = Me.Controls.Add("Forms.Label.1", "colhdr_" & Replace(title, " ", "_"), True)
    lbl.Left = x: lbl.Top = 80: lbl.Width = 205: lbl.Height = 16
    lbl.Caption = title
    lbl.Font.Bold = True: lbl.Font.Size = 8
    lbl.ForeColor = RGB(255, 255, 255)
    lbl.BackColor = RGB(0, 104, 71)
    lbl.TextAlign = fmTextAlignCenter
End Sub

Private Sub AddField(ByVal x As Single, ByVal y As Single, ByVal key As String, ByVal captionText As String, ByVal kind As String)
    Dim lbl As MSForms.Label, ctl As Object
    Set lbl = Me.Controls.Add("Forms.Label.1", "lbl_" & key, True)
    lbl.Left = x: lbl.Top = y: lbl.Width = 205: lbl.Height = 12
    lbl.Caption = captionText: lbl.Font.Size = 8: lbl.Font.Bold = True: lbl.BackStyle = 0

    If kind = "text" Then
        Set ctl = Me.Controls.Add("Forms.TextBox.1", "fld_" & key, True)
    ElseIf kind = "combo_acom" Then
        Set cmbAcomCtrl = Me.Controls.Add("Forms.ComboBox.1", "fld_" & key, True)
        cmbAcomCtrl.Style = fmStyleDropDownList
        Set ctl = cmbAcomCtrl
    ElseIf kind = "combo_edit" Then
        Set ctl = Me.Controls.Add("Forms.ComboBox.1", "fld_" & key, True)
        ctl.Style = fmStyleDropDownCombo
    Else
        Set ctl = Me.Controls.Add("Forms.ComboBox.1", "fld_" & key, True)
        ctl.Style = fmStyleDropDownList
    End If

    ctl.Left = x: ctl.Top = y + 13: ctl.Width = 205: ctl.Height = 18
    ctrls.Add key, ctl
End Sub

Private Sub AddBottomSection()
    Dim lblObs As MSForms.Label
    Set lblObs = Me.Controls.Add("Forms.Label.1", "lbl_obs", True)
    lblObs.Left = 14: lblObs.Top = 392: lblObs.Width = 430: lblObs.Height = 14
    lblObs.Caption = "23. OBSERVACIONES * (si no hay notas, escriba SIN OBSERVACIONES)"
    lblObs.Font.Bold = True: lblObs.Font.Size = 8: lblObs.BackStyle = 0

    Set btnSinObsCtrl = Me.Controls.Add("Forms.CommandButton.1", "btnSinObs", True)
    btnSinObsCtrl.Left = 480: btnSinObsCtrl.Top = 390: btnSinObsCtrl.Width = 167: btnSinObsCtrl.Height = 18
    btnSinObsCtrl.Caption = "Escribir SIN OBSERVACIONES"
    btnSinObsCtrl.Font.Size = 8

    Dim txtObs As MSForms.TextBox
    Set txtObs = Me.Controls.Add("Forms.TextBox.1", "fld_observaciones", True)
    txtObs.Left = 14: txtObs.Top = 408: txtObs.Width = 633: txtObs.Height = 36
    txtObs.MultiLine = True: txtObs.EnterKeyBehavior = True
    ctrls.Add "observaciones", txtObs

    Set lblTraceInfo = Me.Controls.Add("Forms.Label.1", "lblTrace", True)
    lblTraceInfo.Left = 14: lblTraceInfo.Top = 446: lblTraceInfo.Width = 340: lblTraceInfo.Height = 16
    lblTraceInfo.Font.Size = 8: lblTraceInfo.ForeColor = RGB(71, 85, 105): lblTraceInfo.BackStyle = 0

    Set btnEliminarCtrl = Me.Controls.Add("Forms.CommandButton.1", "btnEliminar", True)
    btnEliminarCtrl.Left = 14: btnEliminarCtrl.Top = 446: btnEliminarCtrl.Width = 110: btnEliminarCtrl.Height = 22
    btnEliminarCtrl.Caption = "Eliminar Reserva"
    btnEliminarCtrl.BackColor = RGB(220, 38, 38): btnEliminarCtrl.ForeColor = RGB(255, 255, 255)
    btnEliminarCtrl.Visible = (gEditRow > 0)

    Set btnCancelarCtrl = Me.Controls.Add("Forms.CommandButton.1", "btnCancelar", True)
    btnCancelarCtrl.Left = 415: btnCancelarCtrl.Top = 446: btnCancelarCtrl.Width = 100: btnCancelarCtrl.Height = 22
    btnCancelarCtrl.Caption = "Cancelar"

    Set btnGuardarCtrl = Me.Controls.Add("Forms.CommandButton.1", "btnGuardar", True)
    btnGuardarCtrl.Left = 522: btnGuardarCtrl.Top = 446: btnGuardarCtrl.Width = 125: btnGuardarCtrl.Height = 22
    btnGuardarCtrl.Caption = "Guardar Reserva"
    btnGuardarCtrl.BackColor = RGB(0, 104, 71): btnGuardarCtrl.ForeColor = RGB(255, 255, 255)
    btnGuardarCtrl.Font.Bold = True
End Sub

Private Sub LoadCatalogOptions()
    Dim wsSal As Worksheet, r As Long
    Set wsSal = ThisWorkbook.Worksheets("Config_Salones")
    cmbSalonCtrl.Clear
    For r = 5 To 25
        If Trim(CStr(wsSal.Cells(r, 3).Value)) <> "" And CStr(wsSal.Cells(r, 6).Value) = "SÍ" Then
            cmbSalonCtrl.AddItem CStr(wsSal.Cells(r, 3).Value)
        End If
    Next r

    FillCombo "gestor", Array("Diego Franco", "Nini Joha Diaz")
    FillCombo "tipoEvento", Array("EMPRESARIAL", "SOCIAL", "INSTITUCIONAL", "ACADÉMICO", "MIXTO")
    FillCombo "deposito", Array("PAGADO 100%", "ABONO 50%", "ABONO PARCIAL", "PENDIENTE", "EXENTO / CONVENIO")

    Dim ynKeys As Variant, k As Variant
    ynKeys = Array("videoBeamSonido", "desayuno", "refrigerioAm", "almuerzo", "refrigerioPm", "cena", "estacionCafe", "alojamiento")
    For Each k In ynKeys
        FillCombo CStr(k), Array("SÍ", "NO")
    Next k
End Sub

Private Sub FillCombo(ByVal key As String, ByVal items As Variant)
    Dim i As Long
    ctrls(key).Clear
    For i = LBound(items) To UBound(items)
        ctrls(key).AddItem CStr(items(i))
    Next i
End Sub

Private Sub LoadFormData()
    Dim wsBase As Worksheet
    Set wsBase = ThisWorkbook.Worksheets("Base_Reservas")
    If gEditRow > 0 Then
        txtFechaCtrl.Value = Format(CDate(wsBase.Cells(gEditRow, 2).Value), "yyyy-mm-dd")
        cmbSalonCtrl.Value = CStr(wsBase.Cells(gEditRow, 3).Value)
        PopulateAllowedAccommodations CStr(wsBase.Cells(gEditRow, 15).Value)
        ctrls("empresa").Value = CStr(wsBase.Cells(gEditRow, 4).Value)
        ctrls("nitCc").Value = CStr(wsBase.Cells(gEditRow, 5).Value)
        ctrls("contacto").Value = CStr(wsBase.Cells(gEditRow, 6).Value)
        ctrls("tel").Value = CStr(wsBase.Cells(gEditRow, 7).Value)
        ctrls("ejecutivo").Value = CStr(wsBase.Cells(gEditRow, 8).Value)
        ctrls("telEjecutivo").Value = CStr(wsBase.Cells(gEditRow, 9).Value)
        ctrls("gestor").Value = CStr(wsBase.Cells(gEditRow, 10).Value)
        ctrls("ofertaNo").Value = CStr(wsBase.Cells(gEditRow, 11).Value)
        ctrls("herculesTicket").Value = CStr(wsBase.Cells(gEditRow, 12).Value)
        ctrls("reservaZeus").Value = CStr(wsBase.Cells(gEditRow, 13).Value)
        ctrls("cantidadPax").Value = CStr(wsBase.Cells(gEditRow, 14).Value)
        ctrls("tipoEvento").Value = CStr(wsBase.Cells(gEditRow, 16).Value)
        ctrls("videoBeamSonido").Value = CStr(wsBase.Cells(gEditRow, 17).Value)
        ctrls("deposito").Value = CStr(wsBase.Cells(gEditRow, 18).Value)
        ctrls("desayuno").Value = CStr(wsBase.Cells(gEditRow, 19).Value)
        ctrls("refrigerioAm").Value = CStr(wsBase.Cells(gEditRow, 20).Value)
        ctrls("almuerzo").Value = CStr(wsBase.Cells(gEditRow, 21).Value)
        ctrls("refrigerioPm").Value = CStr(wsBase.Cells(gEditRow, 22).Value)
        ctrls("cena").Value = CStr(wsBase.Cells(gEditRow, 23).Value)
        ctrls("estacionCafe").Value = CStr(wsBase.Cells(gEditRow, 24).Value)
        ctrls("alojamiento").Value = CStr(wsBase.Cells(gEditRow, 25).Value)
        ctrls("observaciones").Value = CStr(wsBase.Cells(gEditRow, 26).Value)
    Else
        txtFechaCtrl.Value = IIf(gPresetDate <> "", gPresetDate, "2027-01-01")
        If gPresetSalon <> "" Then
            cmbSalonCtrl.Value = gPresetSalon
        ElseIf cmbSalonCtrl.ListCount > 0 Then
            cmbSalonCtrl.ListIndex = 0
        End If
        PopulateAllowedAccommodations ""
    End If
End Sub

Private Sub PopulateAllowedAccommodations(ByVal preserveVal As String)
    Dim wsSal As Worksheet, r As Long, salName As String
    Set wsSal = ThisWorkbook.Worksheets("Config_Salones")
    salName = CStr(cmbSalonCtrl.Value)
    cmbAcomCtrl.Clear
    For r = 5 To 25
        If CStr(wsSal.Cells(r, 3).Value) = salName Then
            If Val(wsSal.Cells(r, 7).Value) > 0 Then cmbAcomCtrl.AddItem "Tipo Teatro"
            If Val(wsSal.Cells(r, 8).Value) > 0 Then cmbAcomCtrl.AddItem "Tipo Aula"
            If Val(wsSal.Cells(r, 9).Value) > 0 Then cmbAcomCtrl.AddItem "Tipo U"
            If Val(wsSal.Cells(r, 10).Value) > 0 Then cmbAcomCtrl.AddItem "Montaje Especial"
            Exit For
        End If
    Next r
    If preserveVal <> "" Then
        On Error Resume Next
        cmbAcomCtrl.Value = preserveVal
        On Error GoTo 0
    End If
End Sub

Private Sub UpdateSlotAndCapacityUI()
    Dim wsBase As Worksheet, r As Long, dtStr As String, salStr As String, conflictEmp As String
    Set wsBase = ThisWorkbook.Worksheets("Base_Reservas")
    dtStr = Trim(txtFechaCtrl.Value)
    salStr = CStr(cmbSalonCtrl.Value)

    conflictEmp = ""
    For r = 5 To 500
        If r <> gEditRow And Trim(CStr(wsBase.Cells(r, 4).Value)) <> "" Then
            If Format(CDate(wsBase.Cells(r, 2).Value), "yyyy-mm-dd") = dtStr And CStr(wsBase.Cells(r, 3).Value) = salStr Then
                conflictEmp = CStr(wsBase.Cells(r, 4).Value)
                Exit For
            End If
        End If
    Next r

    If conflictEmp <> "" Then
        lblEstadoSlot.Caption = "CRUCE: Ocupado por " & conflictEmp
        lblEstadoSlot.BackColor = RGB(254, 226, 226): lblEstadoSlot.ForeColor = RGB(220, 38, 38)
    ElseIf gEditRow > 0 Then
        lblEstadoSlot.Caption = "Editando reserva CONFIRMADA"
        lblEstadoSlot.BackColor = RGB(220, 252, 231): lblEstadoSlot.ForeColor = RGB(22, 101, 52)
    Else
        lblEstadoSlot.Caption = "Salon disponible para reserva"
        lblEstadoSlot.BackColor = RGB(220, 252, 231): lblEstadoSlot.ForeColor = RGB(22, 101, 52)
    End If

    Dim maxCap As Long
    maxCap = GetMaxCapacity(salStr, CStr(cmbAcomCtrl.Value))
    If maxCap > 0 Then
        lblAforoHint.Caption = salStr & " en " & CStr(cmbAcomCtrl.Value) & ": max. " & maxCap & " PAX"
    Else
        lblAforoHint.Caption = "Seleccione acomodacion para ver aforo maximo."
    End If
End Sub

Private Function GetMaxCapacity(ByVal salName As String, ByVal acom As String) As Long
    Dim wsSal As Worksheet, r As Long, cIdx As Long
    Set wsSal = ThisWorkbook.Worksheets("Config_Salones")
    Select Case acom
        Case "Tipo Teatro": cIdx = 7
        Case "Tipo Aula": cIdx = 8
        Case "Tipo U": cIdx = 9
        Case "Montaje Especial": cIdx = 10
        Case Else: GetMaxCapacity = 0: Exit Function
    End Select
    For r = 5 To 25
        If CStr(wsSal.Cells(r, 3).Value) = salName Then
            GetMaxCapacity = CLng(Val(wsSal.Cells(r, cIdx).Value))
            Exit Function
        End If
    Next r
End Function

Private Sub cmbSalonCtrl_Change()
    PopulateAllowedAccommodations ""
    UpdateSlotAndCapacityUI
End Sub

Private Sub cmbAcomCtrl_Change()
    UpdateSlotAndCapacityUI
End Sub

Private Sub txtFechaCtrl_Change()
    If Len(Trim(txtFechaCtrl.Value)) = 10 Then UpdateSlotAndCapacityUI
End Sub

Private Sub btnSinObsCtrl_Click()
    ctrls("observaciones").Value = "SIN OBSERVACIONES"
End Sub

Private Sub btnCancelarCtrl_Click()
    Unload Me
End Sub

Private Sub btnEliminarCtrl_Click()
    If gEditRow <= 0 Then Exit Sub
    Dim emp As String
    emp = CStr(ThisWorkbook.Worksheets("Base_Reservas").Cells(gEditRow, 4).Value)
    If MsgBox("¿Confirma eliminar la reserva de '" & emp & "'?", vbYesNo + vbExclamation, "Eliminar Reserva") = vbYes Then
        ThisWorkbook.Worksheets("Base_Reservas").Rows(gEditRow).Delete
        Unload Me
    End If
End Sub

Private Sub btnGuardarCtrl_Click()
    Dim errs As String, dtStr As String, salStr As String, dtVal As Date
    Dim wsBase As Worksheet, r As Long, targetRow As Long
    Set wsBase = ThisWorkbook.Worksheets("Base_Reservas")

    dtStr = Trim(txtFechaCtrl.Value)
    salStr = CStr(cmbSalonCtrl.Value)

    If Not IsDate(dtStr) Then
        errs = errs & "- FECHA invalida (use YYYY-MM-DD)" & vbCrLf
    Else
        dtVal = CDate(dtStr)
        If dtVal < DateSerial(2027, 1, 1) Or dtVal > DateSerial(2027, 12, 31) Then
            errs = errs & "- FECHA debe estar dentro del año 2027" & vbCrLf
        End If
    End If

    If salStr = "" Then errs = errs & "- Seleccione un SALON" & vbCrLf

    ' Anti-overbooking check
    If IsDate(dtStr) And salStr <> "" Then
        For r = 5 To 500
            If r <> gEditRow And Trim(CStr(wsBase.Cells(r, 4).Value)) <> "" Then
                If Format(CDate(wsBase.Cells(r, 2).Value), "yyyy-mm-dd") = Format(dtVal, "yyyy-mm-dd") And CStr(wsBase.Cells(r, 3).Value) = salStr Then
                    errs = errs & "- CRUCE ANTI-OVERBOOKING: " & salStr & " ya esta ocupado por " & CStr(wsBase.Cells(r, 4).Value) & vbCrLf
                    Exit For
                End If
            End If
        Next r
    End If

    ' Required fields (Contacto, Tel, Oferta, Hercules, Zeus are optional)
    Dim reqKeys As Variant, k As Variant
    reqKeys = Array("empresa", "nitCc", "ejecutivo", "telEjecutivo", "gestor", "cantidadPax", _
                    "acomodacion", "tipoEvento", "videoBeamSonido", "deposito", _
                    "desayuno", "refrigerioAm", "almuerzo", "refrigerioPm", "cena", "estacionCafe", "alojamiento", "observaciones")
    For Each k In reqKeys
        If Trim(CStr(ctrls(CStr(k)).Value)) = "" Then
            errs = errs & "- Campo obligatorio faltante: " & UCase(CStr(k)) & vbCrLf
        End If
    Next k

    Dim nit As String, telEj As String, paxVal As Long, maxCap As Long
    nit = Trim(CStr(ctrls("nitCc").Value))
    If nit <> "" And (InStr(nit, " ") > 0 Or Not IsNumeric(nit)) Then
        errs = errs & "- NIT/CC debe contener solo digitos sin espacios" & vbCrLf
    End If

    telEj = Trim(CStr(ctrls("telEjecutivo").Value))
    If telEj <> "" And (Len(telEj) <> 10 Or Not IsNumeric(telEj)) Then
        errs = errs & "- TEL EJECUTIVO debe tener 10 digitos exactos" & vbCrLf
    End If

    paxVal = CLng(Val(ctrls("cantidadPax").Value))
    If paxVal <= 0 Then
        errs = errs & "- CANTIDAD PAX debe ser entero mayor a 0" & vbCrLf
    ElseIf CStr(cmbAcomCtrl.Value) <> "" Then
        maxCap = GetMaxCapacity(salStr, CStr(cmbAcomCtrl.Value))
        If maxCap > 0 And paxVal > maxCap Then
            errs = errs & "- " & paxVal & " PAX supera el aforo maximo de " & salStr & " en " & CStr(cmbAcomCtrl.Value) & " (" & maxCap & " PAX)" & vbCrLf
        End If
    End If

    If errs <> "" Then
        MsgBox "Guardado bloqueado. Corrija los siguientes campos:" & vbCrLf & vbCrLf & errs, vbCritical, "Validacion Libro Quirama"
        Exit Sub
    End If

    If gEditRow > 0 Then
        targetRow = gEditRow
    Else
        targetRow = wsBase.Cells(wsBase.Rows.Count, 4).End(xlUp).Row + 1
        If targetRow < 5 Then targetRow = 5
        wsBase.Cells(targetRow, 1).Value = "res-" & Format(Now, "yyyymmddhhnnss")
    End If

    wsBase.Cells(targetRow, 2).Value = dtVal
    wsBase.Cells(targetRow, 3).Value = salStr
    wsBase.Cells(targetRow, 4).Value = Trim(CStr(ctrls("empresa").Value))
    wsBase.Cells(targetRow, 5).Value = nit
    wsBase.Cells(targetRow, 6).Value = Trim(CStr(ctrls("contacto").Value))
    wsBase.Cells(targetRow, 7).Value = Trim(CStr(ctrls("tel").Value))
    wsBase.Cells(targetRow, 8).Value = Trim(CStr(ctrls("ejecutivo").Value))
    wsBase.Cells(targetRow, 9).Value = telEj
    wsBase.Cells(targetRow, 10).Value = CStr(ctrls("gestor").Value)
    wsBase.Cells(targetRow, 11).Value = Trim(CStr(ctrls("ofertaNo").Value))
    wsBase.Cells(targetRow, 12).Value = Trim(CStr(ctrls("herculesTicket").Value))
    wsBase.Cells(targetRow, 13).Value = Trim(CStr(ctrls("reservaZeus").Value))
    wsBase.Cells(targetRow, 14).Value = paxVal
    wsBase.Cells(targetRow, 15).Value = CStr(cmbAcomCtrl.Value)
    wsBase.Cells(targetRow, 16).Value = CStr(ctrls("tipoEvento").Value)
    wsBase.Cells(targetRow, 17).Value = CStr(ctrls("videoBeamSonido").Value)
    wsBase.Cells(targetRow, 18).Value = Trim(CStr(ctrls("deposito").Value))
    wsBase.Cells(targetRow, 19).Value = CStr(ctrls("desayuno").Value)
    wsBase.Cells(targetRow, 20).Value = CStr(ctrls("refrigerioAm").Value)
    wsBase.Cells(targetRow, 21).Value = CStr(ctrls("almuerzo").Value)
    wsBase.Cells(targetRow, 22).Value = CStr(ctrls("refrigerioPm").Value)
    wsBase.Cells(targetRow, 23).Value = CStr(ctrls("cena").Value)
    wsBase.Cells(targetRow, 24).Value = CStr(ctrls("estacionCafe").Value)
    wsBase.Cells(targetRow, 25).Value = CStr(ctrls("alojamiento").Value)
    wsBase.Cells(targetRow, 26).Value = Trim(CStr(ctrls("observaciones").Value))
    wsBase.Cells(targetRow, 27).Value = "CONFIRMADA"
    wsBase.Cells(targetRow, 28).Value = Format(Now, "yyyy-mm-dd hh:nn")
    wsBase.Cells(targetRow, 29).Value = ObtenerOperadorActivo()

    ThisWorkbook.Worksheets("Libro_Diario").Range("C4").Value = dtVal
    MsgBox "Reserva CONFIRMADA y guardada correctamente.", vbInformation, "Recinto Quirama"
    Unload Me
End Sub
