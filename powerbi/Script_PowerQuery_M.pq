// =============================================================================
// POWER QUERY (M) - LIBRO DIGITAL DE EVENTOS 2027 | RECINTO QUIRAMA
// Fuente: Libro_Digital_Eventos_2027_Quirama.xlsx (tblSalones y tblReservas)
// =============================================================================

// -----------------------------------------------------------------------------
// CONSULTA 1: Salones (Copiar en "Consulta en blanco" -> Editor avanzado)
// -----------------------------------------------------------------------------
let
    RutaArchivo = "C:\Users\jsalasb\OneDrive - Comfenalco Antioquia\COMFENALCO 2026\Libro de Evento 2027\Libro_Digital_Eventos_2027_Quirama.xlsx",
    Origen = Excel.Workbook(File.Contents(RutaArchivo), null, true),
    TablaSalones = Origen{[Item="tblSalones",Kind="Table"]}[Data],
    Tipos = Table.TransformColumnTypes(TablaSalones, {
        {"ORDEN", Int64.Type},
        {"SALON_ID", type text},
        {"NOMBRE", type text},
        {"NOMBRE_OFICIAL", type text},
        {"CONFIGURABLE", type text},
        {"ACTIVO", type text},
        {"CAP_TEATRO", Int64.Type},
        {"CAP_AULA", Int64.Type},
        {"CAP_U", Int64.Type},
        {"CAP_ESPECIAL", Int64.Type},
        {"RESUMEN_CAPACIDAD", type text},
        {"RESERVAS_2027", Int64.Type}
    })
in
    Tipos


// -----------------------------------------------------------------------------
// CONSULTA 2: Reservas (Copiar en "Consulta en blanco" -> Editor avanzado)
// -----------------------------------------------------------------------------
/*
let
    RutaArchivo = "C:\Users\jsalasb\OneDrive - Comfenalco Antioquia\COMFENALCO 2026\Libro de Evento 2027\Libro_Digital_Eventos_2027_Quirama.xlsx",
    Origen = Excel.Workbook(File.Contents(RutaArchivo), null, true),
    TablaReservas = Origen{[Item="tblReservas",Kind="Table"]}[Data],
    ColumnasLimpias = Table.SelectColumns(TablaReservas, {
        "ID", "FECHA*", "SALON*", "EMPRESA*", "NIT_CC*", "CONTACTO", "TEL",
        "EJECUTIVO*", "TEL_EJECUTIVO*", "GESTOR*", "OFERTA_NO", "HERCULES_TICKET",
        "RESERVA_ZEUS", "CANTIDAD_PAX*", "ACOMODACION*", "TIPO_EVENTO*",
        "VIDEO_BEAM_SONIDO*", "DEPOSITO*", "DESAYUNO*", "REFRIGERIO_AM*",
        "ALMUERZO*", "REFRIGERIO_PM*", "CENA*", "ESTACION_CAFE*", "ALOJAMIENTO*",
        "OBSERVACIONES*", "ESTADO", "ACTUALIZADA_EL", "GUARDADO_POR",
        "CRUCE_OVERBOOKING", "AFORO_MAX_PERMITIDO", "VALIDACION_AFORO",
        "VALIDACION_CAMPOS", "ESTADO_VALIDACION", "SERVICIOS_MATRIZ", "SERVICIOS_LISTA"
    }),
    Renombradas = Table.RenameColumns(ColumnasLimpias, {
        {"FECHA*", "FECHA"},
        {"SALON*", "SALON"},
        {"EMPRESA*", "EMPRESA"},
        {"NIT_CC*", "NIT_CC"},
        {"EJECUTIVO*", "EJECUTIVO"},
        {"TEL_EJECUTIVO*", "TEL_EJECUTIVO"},
        {"GESTOR*", "GESTOR"},
        {"CANTIDAD_PAX*", "CANTIDAD_PAX"},
        {"ACOMODACION*", "ACOMODACION"},
        {"TIPO_EVENTO*", "TIPO_EVENTO"},
        {"VIDEO_BEAM_SONIDO*", "VIDEO_BEAM_SONIDO"},
        {"DEPOSITO*", "DEPOSITO"},
        {"DESAYUNO*", "DESAYUNO"},
        {"REFRIGERIO_AM*", "REFRIGERIO_AM"},
        {"ALMUERZO*", "ALMUERZO"},
        {"REFRIGERIO_PM*", "REFRIGERIO_PM"},
        {"CENA*", "CENA"},
        {"ESTACION_CAFE*", "ESTACION_CAFE"},
        {"ALOJAMIENTO*", "ALOJAMIENTO"},
        {"OBSERVACIONES*", "OBSERVACIONES"}
    }),
    FilasValidas = Table.SelectRows(Renombradas, each [FECHA] <> null and [SALON] <> null and [EMPRESA] <> null),
    Tipos = Table.TransformColumnTypes(FilasValidas, {
        {"ID", type text},
        {"FECHA", type date},
        {"SALON", type text},
        {"EMPRESA", type text},
        {"NIT_CC", type text},
        {"CONTACTO", type text},
        {"TEL", type text},
        {"EJECUTIVO", type text},
        {"TEL_EJECUTIVO", type text},
        {"GESTOR", type text},
        {"OFERTA_NO", type text},
        {"HERCULES_TICKET", type text},
        {"RESERVA_ZEUS", type text},
        {"CANTIDAD_PAX", Int64.Type},
        {"ACOMODACION", type text},
        {"TIPO_EVENTO", type text},
        {"VIDEO_BEAM_SONIDO", type text},
        {"DEPOSITO", type text},
        {"DESAYUNO", type text},
        {"REFRIGERIO_AM", type text},
        {"ALMUERZO", type text},
        {"REFRIGERIO_PM", type text},
        {"CENA", type text},
        {"ESTACION_CAFE", type text},
        {"ALOJAMIENTO", type text},
        {"OBSERVACIONES", type text},
        {"ESTADO", type text},
        {"ACTUALIZADA_EL", type text},
        {"GUARDADO_POR", type text},
        {"AFORO_MAX_PERMITIDO", Int64.Type}
    })
in
    Tipos
*/


// -----------------------------------------------------------------------------
// CONSULTA 3: Calendario_2027 (365 días y 53 semanas de Lunes a Domingo)
// -----------------------------------------------------------------------------
/*
let
    Inicio = #date(2027, 1, 1),
    Fin = #date(2027, 12, 31),
    Dias = List.Dates(Inicio, Duration.Days(Fin - Inicio) + 1, #duration(1, 0, 0, 0)),
    Tabla = Table.FromList(Dias, Splitter.SplitByNothing(), {"Fecha"}, null, ExtraValues.Error),
    TipoFecha = Table.TransformColumnTypes(Tabla, {{"Fecha", type date}}),
    ConMesNum = Table.AddColumn(TipoFecha, "MesNum", each Date.Month([Fecha]), Int64.Type),
    ConMesNombre = Table.AddColumn(ConMesNum, "Mes", each Date.ToText([Fecha], "MMM yyyy", "es-CO"), type text),
    ConDiaTexto = Table.AddColumn(ConMesNombre, "FechaLarga", each Date.ToText([Fecha], "dddd, d 'de' MMMM 'de' yyyy", "es-CO"), type text),
    ConInicioSem = Table.AddColumn(ConDiaTexto, "InicioSemana", each let s = Date.StartOfWeek([Fecha], Day.Monday) in if s < #date(2027,1,1) then #date(2027,1,1) else s, type date),
    ConFinSem = Table.AddColumn(ConInicioSem, "FinSemana", each let e = Date.EndOfWeek([Fecha], Day.Monday) in if e > #date(2027,12,31) then #date(2027,12,31) else e, type date),
    ConSemanaNum = Table.AddColumn(ConFinSem, "SemanaNum", each Number.IntegerDivide(Duration.Days([InicioSemana] - #date(2026,12,28)), 7) + 1, Int64.Type),
    ConSemanaLabel = Table.AddColumn(ConSemanaNum, "SemanaLabel", each "Semana " & Text.From([SemanaNum]) & " (" & Date.ToText([InicioSemana], "ddd dd MMM", "es-CO") & " – " & Date.ToText([FinSemana], "ddd dd MMM", "es-CO") & ")", type text)
in
    ConSemanaLabel
*/
