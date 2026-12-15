'use client'
import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

export default function Home() {
  const [usuario, setUsuario] = useState(null)
  const [perfil, setPerfil] = useState(null)
  const [cargandoSesion, setCargandoSesion] = useState(true)
  const [modoAuth, setModoAuth] = useState('login')
  const [emailInput, setEmailInput] = useState('')
  const [passInput, setPassInput] = useState('')
  const [nombreInput, setNombreInput] = useState('')
  const [whatsappInput, setWhatsappInput] = useState('')
  const [cursos, setCursos] = useState([])
  const [cursoSeleccionado, setCursoSeleccionado] = useState('')
  const [alumnos, setAlumnos] = useState([])
  const [asistencias, setAsistencias] = useState({})
  const [conteos, setConteos] = useState({})
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0])
  const [pestaña, setPestaña] = useState('asistencia')
  const [contenidoClase, setContenidoClase] = useState('')
  const [actividadesClase, setActividadesClase] = useState('')
  const [obsClase, setObsClase] = useState('')
  const [calificacionesCurso, setCalificacionesCurso] = useState({})

  // Estado para el núcleo activo en la solapa de puntos
  const [nucleoPuntosActivo, setNucleoPuntosActivo] = useState(1)

  // Selector de mes y estados para la planilla matriz con filtro seguro
  const [mesSeleccionado, setMesSeleccionado] = useState(new Date().toISOString().slice(0, 7))
  const [fechasMatriz, setFechasMatriz] = useState([])
  const [registrosMatriz, setRegistrosMatriz] = useState([])

  const [alumnoInformeId, setAlumnoInformeId] = useState('')
  const [historialAlumno, setHistorialAlumno] = useState({ asistencias: [], puntos: [] })
  const [informeCursoStats, setInformeCursoStats] = useState({
    totalClases: 0,
    diasConAsistencia: 0,
    clasesDesarrolladas: 0,
    presentes: 0,
    tardes: 0,
    ausentes: 0,
    pctAsistencia: 0,
    pctAprobados: 0,
    promedioGeneral: null,
    desaprobadosCount: 0,
    totalNotasFinales: 0,
    nucleosDesarrolladosDetectados: 0
  })

  // Estados para informe de cierre anual / memoria institucional (por curso)
  const [clasesPlanificadasPorCurso, setClasesPlanificadasPorCurso] = useState({})
  const [nucleosPrevistosPorCurso, setNucleosPrevistosPorCurso] = useState({})
  const [ajusteNucleosPorCurso, setAjusteNucleosPorCurso] = useState({})
  const [observacionesCierrePorCurso, setObservacionesCierrePorCurso] = useState({})

  const [historialClases, setHistorialClases] = useState([])
  const [nuevoCursoNombre, setNuevoCursoNombre] = useState('')
  const [nuevoAlumnoApellido, setNuevoAlumnoApellido] = useState('')
  const [nuevoAlumnoNombre, setNuevoAlumnoNombre] = useState('')
  const [textoCargaMasiva, setTextoCargaMasiva] = useState('')
  const [anuncioActivo, setAnuncioActivo] = useState('')
  const [nuevoAnuncioAdmin, setNuevoAnuncioAdmin] = useState('')

  // Estados CRM / Monetización en Admin
  const [listaProfesAdmin, setListaProfesAdmin] = useState([])
  const [fechasManualesAdmin, setFechasManualesAdmin] = useState({})
  const [whatsappsAdmin, setWhatsappsAdmin] = useState({})
  const [montosPagoAdmin, setMontosPagoAdmin] = useState({})
  const [busquedaAdmin, setBusquedaAdmin] = useState('')
  const [filtroEstadoAdmin, setFiltroEstadoAdmin] = useState('todos')

  // Estados para Agenda y Campanita
  const [agendaEventos, setAgendaEventos] = useState([])
  const [tipoEvento, setTipoEvento] = useState('Evaluación')
  const [tituloEvento, setTituloEvento] = useState('')
  const [fechaEvento, setFechaEvento] = useState(new Date().toISOString().split('T')[0])
  const [cursoEventoId, setCursoEventoId] = useState('')
  const [mostrarAlertas, setMostrarAlertas] = useState(false)

  // Estados para Ausentismo Docente (Aus Doc)
  const [fechaAusencia, setFechaAusencia] = useState(new Date().toISOString().split('T')[0])
  const [tipoAusencia, setTipoAusencia] = useState('CM')
  const [motivoAusencia, setMotivoAusencia] = useState('')
  const [historialAusencias, setHistorialAusencias] = useState([])

  const logoSrc = '/icon.png'
  const MI_WHATSAPP = '5493516826342'

  const esAdmin =
    perfil?.rol === 'admin' ||
    usuario?.email?.toLowerCase() === 'nikolasfiori@gmail.com'

  const formatearFechaISO = (dateObj) => {
    const y = dateObj.getFullYear()
    const m = String(dateObj.getMonth() + 1).padStart(2, '0')
    const d = String(dateObj.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }

  useEffect(() => {
    async function verificarSesion() {
      const { data: { session } } = await supabase.auth.getSession()
      if (session) {
        setUsuario(session.user)
        await cargarPerfil(session.user)
      }
      setCargandoSesion(false)
    }
    verificarSesion()

    const { data: authListener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session) {
        setUsuario(session.user)
        await cargarPerfil(session.user)
      } else {
        setUsuario(null)
        setPerfil(null)
      }
      setCargandoSesion(false)
    })

    cargarAnuncioGlobal()
    return () => authListener.subscription.unsubscribe()
  }, [])

  const cargarPerfil = async (
    userObj,
    nombreForzado = '',
    esRegistroNuevo = false,
    whatsappForzado = ''
  ) => {
    const uid = typeof userObj === 'string' ? userObj : userObj?.id
    const emailUser = typeof userObj === 'object' ? userObj?.email : ''
    if (!uid) return

    const { data } = await supabase.from('perfiles').select('*').eq('id', uid).maybeSingle()
    if (data) {
      let perfilFinal = data
      const updates = {}
      if (nombreForzado && (!data.nombre_completo || data.nombre_completo.trim() === '')) {
        updates.nombre_completo = nombreForzado
      }
      if (whatsappForzado && (!data.whatsapp || data.whatsapp.trim() === '')) {
        updates.whatsapp = whatsappForzado
      }
      if (Object.keys(updates).length > 0) {
        const { data: act } = await supabase
          .from('perfiles')
          .update(updates)
          .eq('id', uid)
          .select()
          .maybeSingle()
        if (act) perfilFinal = act
      }
      setPerfil(perfilFinal)
    } else {
      const nombreBase =
        nombreForzado ||
        (emailUser ? emailUser.split('@')[0] : 'Profesor/a')
      const esMailAdmin = emailUser?.toLowerCase() === 'nikolasfiori@gmail.com'
      const nuevoPerfil = {
        id: uid,
        nombre_completo: esMailAdmin ? 'Profesor Nicolás Fiori' : nombreBase,
        rol: esMailAdmin ? 'admin' : 'profe',
        estado_suscripcion: esMailAdmin ? 'activo' : esRegistroNuevo ? 'pendiente' : 'activo',
        plan: esMailAdmin ? 'admin' : 'prueba',
        whatsapp: whatsappForzado || null,
        ultimo_pago: 0,
        vence_el: esMailAdmin
          ? '2099-12-31'
          : esRegistroNuevo
          ? null
          : formatearFechaISO(new Date(Date.now() + 15 * 24 * 60 * 60 * 1000))
      }
      const { data: creado } = await supabase
        .from('perfiles')
        .upsert([nuevoPerfil], { onConflict: 'id' })
        .select()
        .maybeSingle()
      setPerfil(creado || nuevoPerfil)
    }
  }

  const cargarAnuncioGlobal = async () => {
    const { data } = await supabase
      .from('anuncios_admin')
      .select('*')
      .eq('activo', true)
      .order('created_at', { ascending: false })
      .limit(1)
    if (data && data.length > 0) setAnuncioActivo(data[0].mensaje)
  }

  const handleAuth = async (e) => {
    e.preventDefault()
    if (modoAuth === 'login') {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailInput,
        password: passInput
      })
      if (error) {
        alert('Error: ' + error.message)
      } else if (data.user) {
        await cargarPerfil(data.user)
      }
    } else {
      const { data, error } = await supabase.auth.signUp({
        email: emailInput,
        password: passInput
      })
      if (error) {
        alert('Error: ' + error.message)
      } else if (data.user) {
        const nombreLimpio = nombreInput.trim() || emailInput.split('@')[0]
        const wspLimpio = whatsappInput.replace(/\D/g, '')
        await supabase.from('perfiles').upsert(
          [
            {
              id: data.user.id,
              nombre_completo: nombreLimpio,
              rol: 'profe',
              estado_suscripcion: 'pendiente',
              plan: 'prueba',
              whatsapp: wspLimpio || null,
              ultimo_pago: 0,
              vence_el: null
            }
          ],
          { onConflict: 'id' }
        )
        await cargarPerfil(data.user, nombreLimpio, true, wspLimpio)
        alert('¡Gracias por sumarte! Tu cuenta quedó registrada y pendiente de aprobación.')
      }
    }
  }

  const cerrarSesion = async () => {
    await supabase.auth.signOut()
    setUsuario(null)
    setPerfil(null)
    setPestaña('asistencia')
  }

  useEffect(() => {
    if (!usuario) return
    async function cargarCursos() {
      const { data } = await supabase
        .from('cursos')
        .select('*')
        .eq('user_id', usuario.id)
        .order('nombre')
      if (data && data.length > 0) {
        setCursos(data)
        setCursoSeleccionado(data[0].id)
        setCursoEventoId(data[0].id)
      } else {
        setCursos([])
        setCursoSeleccionado('')
        setCursoEventoId('')
        setAlumnos([])
      }
    }
    cargarCursos()
    cargarAgenda()
    cargarAusenciasDocentes()
  }, [usuario])

  const recalcularEstadisticasCurso = async (cId, listaAlumnos, mapaCalificacionesActual) => {
    if (!cId) return

    const { data: cls } = await supabase
      .from('clases')
      .select('*')
      .eq('curso_id', cId)
      .order('fecha', { ascending: false })

    const clasesGuardadas = cls || []
    setHistorialClases(clasesGuardadas)

    const alumnoIds = (listaAlumnos || []).map((a) => a.id)
    let presentes = 0
    let tardes = 0
    let ausentes = 0
    let fechasUnicasAsis = new Set()

    if (alumnoIds.length > 0) {
      const { data: asisRows } = await supabase
        .from('asistencias')
        .select('alumno_id, fecha, estado')
        .in('alumno_id', alumnoIds)

      ;(asisRows || []).forEach((r) => {
        if (r.fecha) fechasUnicasAsis.add(r.fecha)
        if (r.estado === 'PRESENTE') presentes++
        else if (r.estado === 'TARDE') tardes++
        else if (r.estado === 'AUSENTE') ausentes++
      })
    }

    const totalRegistrosAsis = presentes + tardes + ausentes
    const pctAsisReal =
      totalRegistrosAsis > 0 ? Math.round(((presentes + tardes) / totalRegistrosAsis) * 100) : 0

    const diasConAsistencia = fechasUnicasAsis.size
    const totalClasesLibro = clasesGuardadas.length
    const clasesDesarrolladas = Math.max(totalClasesLibro, diasConAsistencia)

    const notasFinales = []
    const nucleosConActividad = new Set()

    Object.values(mapaCalificacionesActual || {}).forEach((porNucleo) => {
      Object.entries(porNucleo || {}).forEach(([nucKey, reg]) => {
        const tieneDato =
          (reg.nota_final !== null && reg.nota_final !== undefined && reg.nota_final !== '') ||
          (reg.nota_regular !== null && reg.nota_regular !== undefined && reg.nota_regular !== '') ||
          (reg.recu_1 !== null && reg.recu_1 !== undefined && reg.recu_1 !== '') ||
          (reg.recu_2 !== null && reg.recu_2 !== undefined && reg.recu_2 !== '')
        if (tieneDato) nucleosConActividad.add(Number(nucKey))

        if (reg.nota_final !== null && reg.nota_final !== undefined && reg.nota_final !== '') {
          notasFinales.push(Number(reg.nota_final))
        }
      })
    })

    if (alumnoIds.length > 0) {
      const { data: ptsRows } = await supabase
        .from('puntos_nucleo')
        .select('nucleo_numero, puntos')
        .in('alumno_id', alumnoIds)

      ;(ptsRows || []).forEach((p) => {
        if ((p.puntos || 0) > 0 && p.nucleo_numero) {
          nucleosConActividad.add(Number(p.nucleo_numero))
        }
      })
    }

    const totalNotasFinales = notasFinales.length
    const notasAprobadas = notasFinales.filter((n) => n >= 6).length
    const desaprobadosCount = notasFinales.filter((n) => n < 6).length
    const pctApr = totalNotasFinales > 0 ? Math.round((notasAprobadas / totalNotasFinales) * 100) : 0
    const promedioGeneral =
      totalNotasFinales > 0
        ? (notasFinales.reduce((acc, n) => acc + n, 0) / totalNotasFinales).toFixed(2)
        : null

    setInformeCursoStats({
      totalClases: totalClasesLibro,
      diasConAsistencia,
      clasesDesarrolladas,
      presentes,
      tardes,
      ausentes,
      pctAsistencia: pctAsisReal,
      pctAprobados: pctApr,
      promedioGeneral,
      desaprobadosCount,
      totalNotasFinales,
      nucleosDesarrolladosDetectados: nucleosConActividad.size
    })
  }

  useEffect(() => {
    if (!cursoSeleccionado || !usuario) return
    async function cargarDatosCurso() {
      const { data: alms } = await supabase
        .from('alumnos')
        .select('*')
        .eq('curso_id', cursoSeleccionado)
        .order('apellido')

      const listaAlumnos = alms || []
      setAlumnos(listaAlumnos)
      if (listaAlumnos.length > 0) {
        setAlumnoInformeId((prev) =>
          listaAlumnos.some((a) => a.id === prev) ? prev : listaAlumnos[0].id
        )
      } else {
        setAlumnoInformeId('')
      }

      const inicialesAsis = {}
      listaAlumnos.forEach((a) => {
        inicialesAsis[a.id] = 'PRESENTE'
      })
      setAsistencias(inicialesAsis)

      const { data: conts } = await supabase
        .from('conteo_participaciones')
        .select('*')
        .eq('fecha', fecha)

      const mapaConteos = {}
      listaAlumnos.forEach((a) => {
        const encontrado = conts?.find((c) => c.alumno_id === a.id)
        mapaConteos[a.id] = encontrado ? encontrado.cantidad : 0
      })
      setConteos(mapaConteos)

      let mapaCals = {}
      const alumnoIds = listaAlumnos.map((a) => a.id)
      if (alumnoIds.length > 0) {
        const { data: cals } = await supabase
          .from('calificaciones')
          .select('*')
          .in('alumno_id', alumnoIds)

        ;(cals || []).forEach((c) => {
          if (!mapaCals[c.alumno_id]) mapaCals[c.alumno_id] = {}
          mapaCals[c.alumno_id][c.nucleo] = c
        })
      }
      setCalificacionesCurso(mapaCals)

      await recalcularEstadisticasCurso(cursoSeleccionado, listaAlumnos, mapaCals)
    }
    cargarDatosCurso()
  }, [cursoSeleccionado, fecha, usuario])

  useEffect(() => {
    if (pestaña === 'resumen' && cursoSeleccionado && usuario && alumnos.length > 0) {
      async function cargarMatrizAsistencias() {
        const alumnoIds = alumnos.map((a) => a.id)

        const { data: asisData } = await supabase
          .from('asistencias')
          .select('*')
          .in('alumno_id', alumnoIds)
          .order('fecha', { ascending: true })

        if (asisData) {
          const registrosFiltrados = asisData.filter(
            (item) => item.fecha && item.fecha.startsWith(mesSeleccionado)
          )
          const setFechas = [...new Set(registrosFiltrados.map((item) => item.fecha))]

          setFechasMatriz(setFechas)
          setRegistrosMatriz(registrosFiltrados)
        }
      }
      cargarMatrizAsistencias()
    }
  }, [pestaña, cursoSeleccionado, alumnos, usuario, mesSeleccionado])

  const cargarAgenda = async () => {
    if (!usuario) return
    const { data } = await supabase
      .from('agenda')
      .select('*, cursos(nombre)')
      .eq('user_id', usuario.id)
      .order('fecha', { ascending: true })
    if (data) setAgendaEventos(data)
  }

  const guardarEventoAgenda = async () => {
    if (!tituloEvento.trim() || !cursoEventoId) {
      alert('Por favor completá el detalle y seleccioná un curso.')
      return
    }
    const { error } = await supabase.from('agenda').insert([
      {
        tipo: tipoEvento,
        titulo: tituloEvento,
        fecha: fechaEvento,
        curso_id: cursoEventoId,
        user_id: usuario.id
      }
    ])

    if (error) {
      alert('Error al agendar: ' + error.message)
    } else {
      alert('¡Agendado con éxito!')
      setTituloEvento('')
      cargarAgenda()
    }
  }

  const eliminarEventoAgenda = async (id) => {
    if (confirm('¿Eliminar esta entrada de la agenda?')) {
      await supabase.from('agenda').delete().eq('id', id)
      cargarAgenda()
    }
  }

  const cargarAusenciasDocentes = async () => {
    if (!usuario) return
    const { data } = await supabase
      .from('licencias_docentes')
      .select('*')
      .eq('user_id', usuario.id)
      .order('fecha', { ascending: false })
    if (data) setHistorialAusencias(data)
  }

  const registrarAusenciaDocente = async () => {
    if (!motivoAusencia.trim()) {
      alert('Por favor ingresá el motivo de la inasistencia.')
      return
    }
    const { error } = await supabase.from('licencias_docentes').insert([
      {
        fecha: fechaAusencia,
        tipo: tipoAusencia,
        motivo: motivoAusencia,
        user_id: usuario.id
      }
    ])

    if (error) {
      alert('Error al registrar: ' + error.message)
    } else {
      alert('¡Inasistencia registrada!')
      setMotivoAusencia('')
      cargarAusenciasDocentes()
    }
  }

  const eliminarAusenciaDocente = async (id) => {
    if (confirm('¿Eliminar esta inasistencia del registro?')) {
      await supabase.from('licencias_docentes').delete().eq('id', id)
      cargarAusenciasDocentes()
    }
  }

  const hoyStr = formatearFechaISO(new Date())
  const eventosPendientes = agendaEventos.filter((ev) => ev.fecha >= hoyStr)

  const calcularDiasFaltantes = (fechaEv) => {
    const fHoy = new Date(hoyStr + 'T00:00:00')
    const fEv = new Date(fechaEv + 'T00:00:00')
    const diff = Math.ceil((fEv - fHoy) / (1000 * 60 * 60 * 24))
    if (diff === 0) return '¡HOY!'
    if (diff === 1) return 'Mañana'
    return `En ${diff} días`
  }

  const calcularDiasRestantesFecha = (fechaVenc) => {
    if (!fechaVenc) return null
    const fHoy = new Date(hoyStr + 'T00:00:00')
    const fV = new Date(fechaVenc + 'T00:00:00')
    return Math.ceil((fV - fHoy) / (1000 * 60 * 60 * 24))
  }

  const exportarPDF = () => {
    window.print()
  }

  useEffect(() => {
    if (pestaña === 'informeAlumno' && alumnoInformeId) {
      async function cargarHistorialAlumno() {
        const { data: asis } = await supabase
          .from('asistencias')
          .select('*')
          .eq('alumno_id', alumnoInformeId)
        const { data: pts } = await supabase
          .from('puntos_nucleo')
          .select('*')
          .eq('alumno_id', alumnoInformeId)
        setHistorialAlumno({ asistencias: asis || [], puntos: pts || [] })
      }
      cargarHistorialAlumno()
    }
  }, [pestaña, alumnoInformeId])

  useEffect(() => {
    if (esAdmin && pestaña === 'adminPanel') {
      cargarProfesAdmin()
    }
  }, [pestaña, esAdmin])

  const cargarProfesAdmin = async () => {
    const { data, error } = await supabase.from('perfiles').select('*')
    if (error) {
      alert('Error cargando perfiles: ' + error.message)
      return
    }
    if (data) {
      setListaProfesAdmin(data)
      setFechasManualesAdmin((prev) => {
        const copia = { ...prev }
        data.forEach((p) => {
          if (p.vence_el && !copia[p.id]) copia[p.id] = p.vence_el
        })
        return copia
      })
      setWhatsappsAdmin((prev) => {
        const copia = { ...prev }
        data.forEach((p) => {
          if (p.whatsapp && !copia[p.id]) copia[p.id] = p.whatsapp
        })
        return copia
      })
    }
  }

  const aprobarPrueba15DiasAdmin = async (id) => {
    const fechaInicio = new Date()
    fechaInicio.setDate(fechaInicio.getDate() + 15)
    const nuevaFecha = formatearFechaISO(fechaInicio)

    const { error } = await supabase
      .from('perfiles')
      .update({
        estado_suscripcion: 'activo',
        plan: 'prueba',
        vence_el: nuevaFecha
      })
      .eq('id', id)

    if (error) {
      alert('Error al aprobar: ' + error.message)
    } else {
      alert(`¡Cuenta aprobada! Comenzó su prueba gratuita de 15 días (vence el ${nuevaFecha}).`)
      cargarProfesAdmin()
    }
  }

  const extenderSuscripcionAdmin = async (id, dias, planEtiqueta = 'mensual') => {
    const { data: p } = await supabase
      .from('perfiles')
      .select('vence_el, ultimo_pago')
      .eq('id', id)
      .maybeSingle()

    const hoyDate = new Date(hoyStr + 'T00:00:00')
    const venceActual = p?.vence_el ? new Date(p.vence_el + 'T00:00:00') : null
    const fechaBase = venceActual && venceActual >= hoyDate ? venceActual : hoyDate
    fechaBase.setDate(fechaBase.getDate() + dias)
    const nuevaFecha = formatearFechaISO(fechaBase)

    const montoIngresado = Number(montosPagoAdmin[id] || 0)
    const acumuladoNuevo = Number(p?.ultimo_pago || 0) + (montoIngresado > 0 ? montoIngresado : 0)

    const { error } = await supabase
      .from('perfiles')
      .update({
        vence_el: nuevaFecha,
        estado_suscripcion: 'activo',
        plan: planEtiqueta,
        ultimo_pago: acumuladoNuevo
      })
      .eq('id', id)

    if (error) {
      alert('Error al actualizar: ' + error.message)
    } else {
      setMontosPagoAdmin((prev) => ({ ...prev, [id]: '' }))
      alert(
        `¡Renovado (${planEtiqueta.toUpperCase()})! Nueva fecha de vencimiento: ${nuevaFecha}${
          montoIngresado > 0 ? ` | Pago registrado: $${montoIngresado}` : ''
        }`
      )
      cargarProfesAdmin()
    }
  }

  const guardarFechaManualAdmin = async (id) => {
    const fechaElegida = fechasManualesAdmin[id]
    if (!fechaElegida) {
      alert('Seleccioná una fecha en el calendario primero.')
      return
    }
    const { error } = await supabase
      .from('perfiles')
      .update({ vence_el: fechaElegida, estado_suscripcion: 'activo' })
      .eq('id', id)

    if (error) {
      alert('Error al guardar fecha: ' + error.message)
    } else {
      alert(`Fecha de finalización actualizada al ${fechaElegida}.`)
      cargarProfesAdmin()
    }
  }

  const guardarWhatsappProfeAdmin = async (id) => {
    const numeroLimpio = (whatsappsAdmin[id] || '').replace(/\D/g, '')
    const { error } = await supabase
      .from('perfiles')
      .update({ whatsapp: numeroLimpio || null })
      .eq('id', id)

    if (error) {
      alert('Error al guardar WhatsApp: ' + error.message)
    } else {
      alert('WhatsApp guardado correctamente.')
      cargarProfesAdmin()
    }
  }

  const toggleSuspenderProfeAdmin = async (profe) => {
    const estaSuspendido = profe.estado_suscripcion === 'suspendido'
    const nuevoEstado = estaSuspendido ? 'activo' : 'suspendido'
    const { error } = await supabase
      .from('perfiles')
      .update({ estado_suscripcion: nuevoEstado })
      .eq('id', profe.id)

    if (error) {
      alert('Error al cambiar estado: ' + error.message)
    } else {
      alert(
        estaSuspendido
          ? `Acceso reactivado para ${profe.nombre_completo || 'el docente'}.`
          : `Acceso suspendido para ${profe.nombre_completo || 'el docente'}.`
      )
      cargarProfesAdmin()
    }
  }

  const publicarAnuncioAdmin = async () => {
    if (!nuevoAnuncioAdmin.trim()) return
    await supabase.from('anuncios_admin').update({ activo: false }).neq('id', 0)
    await supabase
      .from('anuncios_admin')
      .insert([{ mensaje: nuevoAnuncioAdmin, activo: true }])
    setAnuncioActivo(nuevoAnuncioAdmin)
    setNuevoAnuncioAdmin('')
    alert('Anuncio publicado')
  }

  const crearCurso = async () => {
    if (cursos.length >= 20 && !esAdmin) {
      alert('Límite de 20 cursos alcanzado.')
      return
    }
    if (!nuevoCursoNombre.trim()) return
    const { data, error } = await supabase
      .from('cursos')
      .insert([{ nombre: nuevoCursoNombre, user_id: usuario.id }])
      .select()
    if (!error && data) {
      setCursos([...cursos, data[0]])
      setCursoSeleccionado(data[0].id)
      setNuevoCursoNombre('')
    }
  }

  const eliminarCurso = async (id) => {
    if (confirm('¿Eliminar este curso?')) {
      await supabase.from('cursos').delete().eq('id', id)
      const restantes = cursos.filter((c) => c.id !== id)
      setCursos(restantes)
      if (restantes.length > 0) setCursoSeleccionado(restantes[0].id)
      else setCursoSeleccionado('')
    }
  }

  const agregarAlumnoIndividual = async () => {
    if (alumnos.length >= 60 && !esAdmin) {
      alert('Límite de 60 alumnos alcanzado.')
      return
    }
    if (!nuevoAlumnoApellido.trim() || !nuevoAlumnoNombre.trim()) return
    const { data, error } = await supabase
      .from('alumnos')
      .insert([
        {
          apellido: nuevoAlumnoApellido,
          nombre: nuevoAlumnoNombre,
          curso_id: cursoSeleccionado,
          user_id: usuario.id
        }
      ])
      .select()

    if (!error && data) {
      const nuevaLista = [...alumnos, data[0]]
      setAlumnos(nuevaLista)
      setNuevoAlumnoApellido('')
      setNuevoAlumnoNombre('')
      await recalcularEstadisticasCurso(cursoSeleccionado, nuevaLista, calificacionesCurso)
    }
  }

  const procesarCargaMasiva = async () => {
    const lineas = textoCargaMasiva.split('\n').filter((l) => l.trim() !== '')
    if (alumnos.length + lineas.length > 60 && !esAdmin) {
      alert('Supera el límite de 60 alumnos por curso.')
      return
    }

    const nuevosAlumnos = lineas.map((linea) => {
      let ap = linea.trim()
      let nom = 'Alumno'
      if (linea.includes(',')) {
        const partes = linea.split(',')
        ap = partes[0].trim()
        nom = partes[1].trim()
      } else if (linea.includes(' ')) {
        const partes = linea.split(' ')
        ap = partes[0].trim()
        nom = partes.slice(1).join(' ').trim()
      }
      return {
        apellido: ap,
        nombre: nom,
        curso_id: cursoSeleccionado,
        user_id: usuario.id
      }
    })

    const { data, error } = await supabase.from('alumnos').insert(nuevosAlumnos).select()
    if (!error && data) {
      const nuevaLista = [...alumnos, ...data]
      setAlumnos(nuevaLista)
      setTextoCargaMasiva('')
      alert(`¡Se agregaron ${data.length} alumnos!`)
      await recalcularEstadisticasCurso(cursoSeleccionado, nuevaLista, calificacionesCurso)
    }
  }

  const eliminarAlumno = async (id) => {
    if (confirm('¿Dar de baja a este alumno?')) {
      await supabase.from('alumnos').delete().eq('id', id)
      const nuevaLista = alumnos.filter((a) => a.id !== id)
      setAlumnos(nuevaLista)
      await recalcularEstadisticasCurso(cursoSeleccionado, nuevaLista, calificacionesCurso)
    }
  }

  const toggleEstado = (id) => {
    setAsistencias((prev) => {
      const actual = prev[id] || 'PRESENTE'
      let siguiente = 'PRESENTE'
      if (actual === 'PRESENTE') siguiente = 'TARDE'
      else if (actual === 'TARDE') siguiente = 'AUSENTE'
      else if (actual === 'AUSENTE') siguiente = 'PRESENTE'

      return { ...prev, [id]: siguiente }
    })
  }

  const guardarAsistencias = async () => {
    const registros = Object.entries(asistencias).map(([alumno_id, estado]) => ({
      alumno_id,
      fecha,
      estado
    }))
    const { error } = await supabase
      .from('asistencias')
      .upsert(registros, { onConflict: ['alumno_id', 'fecha'] })

    if (error) {
      alert('Error: ' + error.message)
    } else {
      await recalcularEstadisticasCurso(cursoSeleccionado, alumnos, calificacionesCurso)
      alert('¡Asistencias guardadas! El porcentaje del curso se actualizó al instante.')
      setPestaña('resumen')
    }
  }

  const ejecutarCierreDeClase = async () => {
    let cantPresentes = 0
    let cantAusentes = 0
    Object.values(asistencias).forEach((est) => {
      if (est === 'PRESENTE' || est === 'TARDE') cantPresentes++
      else if (est === 'AUSENTE') cantAusentes++
    })

    const registrosAsis = Object.entries(asistencias).map(([alumno_id, estado]) => ({
      alumno_id,
      fecha,
      estado
    }))
    await supabase
      .from('asistencias')
      .upsert(registrosAsis, { onConflict: ['alumno_id', 'fecha'] })

    const { error } = await supabase.from('clases').insert([
      {
        curso_id: cursoSeleccionado,
        fecha,
        contenido: contenidoClase || 'Clase regular',
        actividades: actividadesClase,
        observaciones: obsClase,
        presentes: cantPresentes,
        ausentes: cantAusentes,
        user_id: usuario.id
      }
    ])

    if (error) {
      alert('Error: ' + error.message)
    } else {
      alert(
        `¡Registro Guardado en Libro de Tema!\n👥 ${cantPresentes} Presentes/Tarde | ❌ ${cantAusentes} Ausentes`
      )
      setContenidoClase('')
      setActividadesClase('')
      setObsClase('')
      await recalcularEstadisticasCurso(cursoSeleccionado, alumnos, calificacionesCurso)
      setPestaña('historialClases')
    }
  }

  const actualizarCalificacion = async (alumno_id, nucleo, campo, valor) => {
    const actual = calificacionesCurso[alumno_id]?.[nucleo] || {
      alumno_id,
      nucleo,
      nota_regular: null,
      recu_1: null,
      recu_2: null,
      nota_trabajos: null,
      nota_final: null
    }
    const actualizado = {
      ...actual,
      [campo]: valor === '' ? null : Number(valor)
    }

    const nuevoMapa = {
      ...calificacionesCurso,
      [alumno_id]: {
        ...(calificacionesCurso[alumno_id] || {}),
        [nucleo]: actualizado
      }
    }

    setCalificacionesCurso(nuevoMapa)
    await supabase
      .from('calificaciones')
      .upsert({ alumno_id, nucleo, ...actualizado }, { onConflict: ['alumno_id', 'nucleo'] })

    if (campo === 'nota_final' || campo === 'nota_regular') {
      await recalcularEstadisticasCurso(cursoSeleccionado, alumnos, nuevoMapa)
    }
  }

  const cambiarConteo = async (alumno_id, delta) => {
    const valorActual = conteos[alumno_id] || 0
    const nuevoValor = Math.max(0, valorActual + delta)

    setConteos((prev) => ({ ...prev, [alumno_id]: nuevoValor }))

    await supabase
      .from('conteo_participaciones')
      .upsert([{ alumno_id, fecha, cantidad: nuevoValor }], {
        onConflict: ['alumno_id', 'fecha']
      })
  }

  const finalizarNucleoActual = async () => {
    if (
      !confirm(
        `¿Guardar los puntos acumulados para el Núcleo ${nucleoPuntosActivo} y pasar al siguiente?`
      )
    )
      return

    const registrosPuntos = Object.entries(conteos).map(([alumno_id, cantidad]) => ({
      alumno_id: alumno_id,
      nucleo_numero: nucleoPuntosActivo,
      puntos: cantidad,
      fecha: new Date().toISOString()
    }))

    const { error } = await supabase
      .from('puntos_nucleo')
      .upsert(registrosPuntos, { onConflict: ['alumno_id', 'nucleo_numero'] })

    if (error) {
      alert('Error al guardar los puntos: ' + error.message)
    } else {
      alert(
        `¡Puntos del Núcleo ${nucleoPuntosActivo} guardados con éxito e impactados en el informe!`
      )
      await recalcularEstadisticasCurso(cursoSeleccionado, alumnos, calificacionesCurso)
      if (nucleoPuntosActivo < 6) {
        setNucleoPuntosActivo((prev) => prev + 1)
      } else {
        alert('¡Llegaste al Núcleo 6, es el último!')
      }
    }
  }

  const cerrarCicloLectivo = () => {
    if (confirm('¿Estás seguro de cerrar el ciclo lectivo?')) {
      alert('Ciclo lectivo cerrado con éxito.')
    }
  }

  const clasesPlanificadasVal = Number(clasesPlanificadasPorCurso[cursoSeleccionado] ?? 100)
  const clasesDesarrolladasVal = informeCursoStats.clasesDesarrolladas || 0
  const pctClasesDesarrolladas =
    clasesPlanificadasVal > 0
      ? Math.min(100, Math.round((clasesDesarrolladasVal / clasesPlanificadasVal) * 100))
      : 0

  const nucleosPrevistosVal = Math.max(1, Number(nucleosPrevistosPorCurso[cursoSeleccionado] ?? 6))
  const nucleosDesarrolladosVal =
    ajusteNucleosPorCurso[cursoSeleccionado] !== undefined &&
    ajusteNucleosPorCurso[cursoSeleccionado] !== ''
      ? Math.max(0, Number(ajusteNucleosPorCurso[cursoSeleccionado]))
      : informeCursoStats.nucleosDesarrolladosDetectados || 0

  const pctAprendizajesDesarrollados =
    nucleosPrevistosVal > 0
      ? Math.min(100, Math.round((nucleosDesarrolladosVal / nucleosPrevistosVal) * 100))
      : 0

  const observacionesCierreVal = observacionesCierrePorCurso[cursoSeleccionado] || ''
  const nombreCursoActual =
    cursos.find((c) => String(c.id) === String(cursoSeleccionado))?.nombre || 'Curso'

  const nombreVisibleDocente =
    (perfil?.nombre_completo && perfil.nombre_completo.trim()) ||
    (usuario?.email ? usuario.email.split('@')[0] : 'Docente')

  // Métricas CRM para el Panel Admin
  const profesNoAdmin = listaProfesAdmin.filter((p) => p.rol !== 'admin')
  const pendientesAprobacionAdmin = profesNoAdmin.filter(
    (p) => p.estado_suscripcion === 'pendiente'
  )

  const kpiActivosPagos = profesNoAdmin.filter((p) => {
    const dr = calcularDiasRestantesFecha(p.vence_el)
    return (
      p.estado_suscripcion === 'activo' &&
      (p.plan === 'mensual' || p.plan === 'anual') &&
      dr !== null &&
      dr > 0
    )
  }).length

  const kpiEnPrueba = profesNoAdmin.filter((p) => {
    const dr = calcularDiasRestantesFecha(p.vence_el)
    return (
      p.estado_suscripcion === 'activo' &&
      (!p.plan || p.plan === 'prueba') &&
      dr !== null &&
      dr > 0
    )
  }).length

  const kpiPorVencer = profesNoAdmin.filter((p) => {
    const dr = calcularDiasRestantesFecha(p.vence_el)
    return p.estado_suscripcion === 'activo' && dr !== null && dr > 0 && dr <= 5
  }).length

  const kpiVencidos = profesNoAdmin.filter((p) => {
    const dr = calcularDiasRestantesFecha(p.vence_el)
    return (
      p.estado_suscripcion === 'suspendido' ||
      (p.estado_suscripcion === 'activo' && dr !== null && dr <= 0)
    )
  }).length

  const totalIngresosAdmin = profesNoAdmin.reduce(
    (acc, p) => acc + Number(p.ultimo_pago || 0),
    0
  )

  const listaProfesFiltradaAdmin = listaProfesAdmin.filter((p) => {
    const termino = busquedaAdmin.trim().toLowerCase()
    const coincideTexto =
      !termino ||
      (p.nombre_completo || '').toLowerCase().includes(termino) ||
      (p.whatsapp || '').toLowerCase().includes(termino) ||
      (p.plan || '').toLowerCase().includes(termino)

    if (!coincideTexto) return false
    if (filtroEstadoAdmin === 'todos') return true
    if (p.rol === 'admin') return false

    const dr = calcularDiasRestantesFecha(p.vence_el)
    if (filtroEstadoAdmin === 'pendientes') return p.estado_suscripcion === 'pendiente'
    if (filtroEstadoAdmin === 'por_vencer') {
      return p.estado_suscripcion === 'activo' && dr !== null && dr > 0 && dr <= 5
    }
    if (filtroEstadoAdmin === 'vencidos') {
      return (
        p.estado_suscripcion === 'suspendido' ||
        (p.estado_suscripcion === 'activo' && dr !== null && dr <= 0)
      )
    }
    if (filtroEstadoAdmin === 'pagos') {
      return (
        p.estado_suscripcion === 'activo' &&
        (p.plan === 'mensual' || p.plan === 'anual') &&
        dr !== null &&
        dr > 0
      )
    }
    return true
  })

  if (cargandoSesion) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100vh',
          backgroundColor: '#0f172a',
          color: '#ffffff',
          fontFamily: 'sans-serif'
        }}
      >
        <h2>Cargando...</h2>
      </div>
    )
  }

  if (!usuario) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          backgroundColor: '#0f172a',
          color: '#ffffff',
          padding: '20px',
          fontFamily: 'sans-serif'
        }}
      >
        <img
          src={logoSrc}
          alt="Logo"
          style={{
            width: '110px',
            height: '110px',
            borderRadius: '50%',
            objectFit: 'cover',
            border: '3px solid #3b82f6',
            marginBottom: '15px'
          }}
        />
        <h1 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '5px' }}>
          GESTIÓN PARA PROFESORES
        </h1>
        <p style={{ color: '#94a3b8', fontSize: '13px', marginBottom: '25px' }}>
          Incluí una prueba gratuita inicial de 15 días al aprobar tu cuenta
        </p>

        <form
          onSubmit={handleAuth}
          style={{
            width: '100%',
            maxWidth: '340px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            backgroundColor: '#1e293b',
            padding: '25px',
            borderRadius: '12px',
            border: '1px solid #334155'
          }}
        >
          {modoAuth === 'registro' && (
            <>
              <div>
                <label style={{ fontSize: '12px', color: '#cbd5e1' }}>
                  ¿Cómo querés figurar en el sistema? (Nombre / Apodo)
                </label>
                <input
                  type="text"
                  required
                  value={nombreInput}
                  onChange={(e) => setNombreInput(e.target.value)}
                  placeholder="Ej: Profe Lucía Gómez"
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '6px',
                    backgroundColor: '#0f172a',
                    color: '#fff',
                    border: '1px solid #334155',
                    marginTop: '4px'
                  }}
                />
              </div>
              <div>
                <label style={{ fontSize: '12px', color: '#cbd5e1' }}>
                  WhatsApp (con código de área, ej: 549351...)
                </label>
                <input
                  type="tel"
                  value={whatsappInput}
                  onChange={(e) => setWhatsappInput(e.target.value)}
                  placeholder="Ej: 5493516123456"
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '6px',
                    backgroundColor: '#0f172a',
                    color: '#fff',
                    border: '1px solid #334155',
                    marginTop: '4px'
                  }}
                />
              </div>
            </>
          )}
          <div>
            <label style={{ fontSize: '12px', color: '#cbd5e1' }}>Correo Electrónico</label>
            <input
              type="email"
              required
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="profe@ejemplo.com"
              style={{
                width: '100%',
                padding: '10px',
                borderRadius: '6px',
                backgroundColor: '#0f172a',
                color: '#fff',
                border: '1px solid #334155',
                marginTop: '4px'
              }}
            />
          </div>
          <div>
            <label style={{ fontSize: '12px', color: '#cbd5e1' }}>Contraseña</label>
            <input
              type="password"
              required
              value={passInput}
              onChange={(e) => setPassInput(e.target.value)}
              placeholder="••••••••"
              style={{
                width: '100%',
                padding: '10px',
                borderRadius: '6px',
                backgroundColor: '#0f172a',
                color: '#fff',
                border: '1px solid #334155',
                marginTop: '4px'
              }}
            />
          </div>

          <button
            type="submit"
            style={{
              padding: '12px',
              borderRadius: '8px',
              backgroundColor: '#2563eb',
              color: '#fff',
              fontWeight: 'bold',
              border: 'none',
              cursor: 'pointer',
              marginTop: '10px'
            }}
          >
            {modoAuth === 'login' ? 'Iniciar Sesión' : 'Crear Cuenta'}
          </button>

          <p
            onClick={() => setModoAuth(modoAuth === 'login' ? 'registro' : 'login')}
            style={{
              fontSize: '13px',
              color: '#60a5fa',
              textAlign: 'center',
              cursor: 'pointer',
              marginTop: '10px',
              textDecoration: 'underline'
            }}
          >
            {modoAuth === 'login'
              ? '¿No tenés cuenta? Registrate acá'
              : '¿Ya tenés cuenta? Iniciá sesión'}
          </p>
        </form>
      </div>
    )
  }

  const cuentaPendiente = !esAdmin && perfil?.estado_suscripcion === 'pendiente'
  const cuentaSuspendida = !esAdmin && perfil?.estado_suscripcion === 'suspendido'

  if (cuentaPendiente || cuentaSuspendida) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          backgroundColor: '#0f172a',
          color: '#ffffff',
          padding: '20px',
          textAlign: 'center',
          fontFamily: 'sans-serif'
        }}
      >
        <h2
          style={{
            color: cuentaSuspendida ? '#fca5a5' : '#93c5fd',
            fontSize: '24px',
            marginBottom: '12px'
          }}
        >
          {cuentaSuspendida ? '⛔ Cuenta Pausada / Suspendida' : '⏳ Cuenta Pendiente de Aprobación'}
        </h2>
        <p style={{ color: '#e2e8f0', maxWidth: '430px', lineHeight: '1.5', marginBottom: '22px' }}>
          {cuentaSuspendida ? (
            <>
              Hola <strong>{nombreVisibleDocente}</strong>, tu acceso se encuentra temporalmente
              pausado. Comunicate por WhatsApp para regularizar o reactivar tu suscripción.
            </>
          ) : (
            <>
              ¡Gracias por sumarte al servicio, <strong>{nombreVisibleDocente}</strong>! Tu cuenta
              ya está registrada y aguarda la aprobación del administrador para dar inicio a tu
              prueba gratuita de <strong>15 días</strong>.
            </>
          )}
        </p>
        <a
          href={`https://wa.me/${MI_WHATSAPP}?text=${encodeURIComponent(
            cuentaSuspendida
              ? `Hola, soy ${nombreVisibleDocente} (${usuario.email}) y quiero consultar para reactivar mi cuenta.`
              : `Hola, me registré como ${nombreVisibleDocente} (${usuario.email}) y solicito la aprobación para iniciar mi prueba gratuita de 15 días.`
          )}`}
          target="_blank"
          rel="noreferrer"
          style={{
            padding: '14px 24px',
            backgroundColor: '#16a34a',
            color: '#fff',
            fontWeight: 'bold',
            borderRadius: '8px',
            textDecoration: 'none',
            fontSize: '15px'
          }}
        >
          💬 Contactar por WhatsApp
        </a>
        <button
          onClick={cerrarSesion}
          style={{
            marginTop: '20px',
            background: 'none',
            border: 'none',
            color: '#94a3b8',
            cursor: 'pointer'
          }}
        >
          Cerrar Sesión
        </button>
      </div>
    )
  }

  const diasRestantes = perfil?.vence_el
    ? Math.ceil(
        (new Date(perfil.vence_el + 'T23:59:59') - new Date(hoyStr + 'T00:00:00')) /
          (1000 * 60 * 60 * 24)
      )
    : 0
  const suscripcionVencida = diasRestantes <= 0 && !esAdmin

  if (suscripcionVencida) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          backgroundColor: '#0f172a',
          color: '#ffffff',
          padding: '20px',
          textAlign: 'center',
          fontFamily: 'sans-serif'
        }}
      >
        <h2 style={{ color: '#fca5a5', fontSize: '24px', marginBottom: '12px' }}>
          ⚠️ Período de Acceso Finalizado
        </h2>
        <p style={{ color: '#e2e8f0', maxWidth: '440px', lineHeight: '1.5', marginBottom: '22px' }}>
          ¡Gracias por usar el servicio, <strong>{nombreVisibleDocente}</strong>! Tu período vigente
          ha finalizado. Si querés continuar usando la aplicación con un{' '}
          <strong>plan mensual o anual</strong>, comunicate por WhatsApp y coordinamos la
          activación.
        </p>
        <a
          href={`https://wa.me/${MI_WHATSAPP}?text=${encodeURIComponent(
            `Hola, soy ${nombreVisibleDocente} (${usuario.email}). Finalizó mi acceso y quiero consultar por el plan mensual o anual.`
          )}`}
          target="_blank"
          rel="noreferrer"
          style={{
            padding: '14px 24px',
            backgroundColor: '#16a34a',
            color: '#fff',
            fontWeight: 'bold',
            borderRadius: '8px',
            textDecoration: 'none',
            fontSize: '15px'
          }}
        >
          💬 Consultar Plan Mensual / Anual por WhatsApp
        </a>
        <button
          onClick={cerrarSesion}
          style={{
            marginTop: '20px',
            background: 'none',
            border: 'none',
            color: '#94a3b8',
            cursor: 'pointer'
          }}
        >
          Cerrar Sesión
        </button>
      </div>
    )
  }

  return (
    <div
      style={{
        padding: '20px',
        fontFamily: 'sans-serif',
        maxWidth: '850px',
        margin: 'auto',
        backgroundColor: '#0f172a',
        color: '#ffffff',
        minHeight: '100vh'
      }}
    >
      <style jsx global>{`
        @media print {
          body {
            background-color: #ffffff !important;
            color: #000000 !important;
          }
          .page-break {
            page-break-after: always !important;
            break-after: page !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {anuncioActivo && (
        <div
          style={{
            backgroundColor: '#1e3a8a',
            color: '#93c5fd',
            padding: '10px 15px',
            borderRadius: '8px',
            marginBottom: '15px',
            fontSize: '13px',
            border: '1px solid #3b82f6'
          }}
        >
          📢 <strong>Aviso:</strong> {anuncioActivo}
        </div>
      )}

      {esAdmin && pendientesAprobacionAdmin.length > 0 && (
        <div
          className="no-print"
          style={{
            backgroundColor: '#14532d',
            color: '#bbf7d0',
            padding: '10px 15px',
            borderRadius: '8px',
            marginBottom: '15px',
            fontSize: '13px',
            border: '1px solid #22c55e',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px'
          }}
        >
          <span>
            🆕 Tenés <strong>{pendientesAprobacionAdmin.length}</strong> docente(s) esperando
            aprobación para iniciar los 15 días de prueba.
          </span>
          <button
            onClick={() => setPestaña('adminPanel')}
            style={{
              padding: '5px 12px',
              backgroundColor: '#22c55e',
              color: '#052e16',
              border: 'none',
              borderRadius: '6px',
              fontWeight: 'bold',
              fontSize: '12px',
              cursor: 'pointer'
            }}
          >
            Ver en Admin
          </button>
        </div>
      )}

      {diasRestantes <= 5 && !esAdmin && (
        <div
          style={{
            backgroundColor: '#854d0e',
            color: '#fef08a',
            padding: '10px 15px',
            borderRadius: '8px',
            marginBottom: '15px',
            fontSize: '13px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '8px',
            flexWrap: 'wrap'
          }}
        >
          <span>
            ⏰ Tu prueba/suscripción vence en {diasRestantes} día(s). Para continuar consultá por
            plan mensual o anual.
          </span>
          <a
            href={`https://wa.me/${MI_WHATSAPP}?text=${encodeURIComponent(
              `Hola, soy ${nombreVisibleDocente}. Mi acceso vence pronto y quiero consultar por el plan mensual o anual.`
            )}`}
            target="_blank"
            rel="noreferrer"
            style={{
              padding: '4px 10px',
              backgroundColor: '#16a34a',
              color: '#fff',
              borderRadius: '6px',
              fontSize: '11px',
              fontWeight: 'bold',
              textDecoration: 'none'
            }}
          >
            Consultar WhatsApp
          </a>
        </div>
      )}

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '20px',
          borderBottom: '2px solid #2563eb',
          paddingBottom: '12px',
          position: 'relative',
          gap: '10px',
          flexWrap: 'wrap'
        }}
      >
        <div>
          <h1 style={{ color: '#ffffff', fontWeight: 'bold', fontSize: '16px', margin: 0 }}>
            {nombreVisibleDocente}
          </h1>
          <span style={{ color: '#94a3b8', fontSize: '12px' }}>
            {usuario.email} {esAdmin && '👑 (ADMIN)'}
          </span>
        </div>
        <div className="no-print" style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          {esAdmin && (
            <button
              onClick={() => setPestaña('adminPanel')}
              style={{
                padding: '6px 10px',
                backgroundColor: pestaña === 'adminPanel' ? '#16a34a' : '#eab308',
                color: pestaña === 'adminPanel' ? '#fff' : '#0f172a',
                border: 'none',
                borderRadius: '6px',
                fontSize: '11px',
                fontWeight: 'bold',
                cursor: 'pointer'
              }}
            >
              👑 Admin{pendientesAprobacionAdmin.length > 0 ? ` (${pendientesAprobacionAdmin.length})` : ''}
            </button>
          )}
          <button
            onClick={() => setMostrarAlertas(!mostrarAlertas)}
            style={{
              position: 'relative',
              padding: '6px 12px',
              backgroundColor: '#1e293b',
              border: '1px solid #3b82f6',
              borderRadius: '6px',
              color: '#fff',
              fontSize: '16px',
              cursor: 'pointer'
            }}
          >
            🔔
            {eventosPendientes.length > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '-5px',
                  right: '-5px',
                  backgroundColor: '#dc2626',
                  color: '#fff',
                  fontSize: '10px',
                  fontWeight: 'bold',
                  width: '18px',
                  height: '18px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                {eventosPendientes.length}
              </span>
            )}
          </button>

          <a
            href={`https://wa.me/${MI_WHATSAPP}?text=${encodeURIComponent(
              `Hola, soy ${nombreVisibleDocente}. Necesito soporte con la app.`
            )}`}
            target="_blank"
            rel="noreferrer"
            style={{
              padding: '6px 10px',
              backgroundColor: '#16a34a',
              color: '#fff',
              borderRadius: '6px',
              fontSize: '11px',
              fontWeight: 'bold',
              textDecoration: 'none'
            }}
          >
            💬 Soporte
          </a>
          <button
            onClick={cerrarSesion}
            style={{
              padding: '6px 12px',
              backgroundColor: '#334155',
              color: '#fca5a5',
              border: '1px solid #dc2626',
              borderRadius: '6px',
              fontSize: '12px',
              fontWeight: 'bold',
              cursor: 'pointer'
            }}
          >
            Salir
          </button>
        </div>

        {mostrarAlertas && (
          <div
            style={{
              position: 'absolute',
              top: '55px',
              right: 0,
              width: '310px',
              backgroundColor: '#1e293b',
              border: '1px solid #3b82f6',
              borderRadius: '8px',
              padding: '15px',
              zIndex: 10,
              boxShadow: '0 4px 12px rgba(0,0,0,0.5)'
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '10px',
                borderBottom: '1px solid #334155',
                paddingBottom: '6px'
              }}
            >
              <span style={{ fontWeight: 'bold', color: '#60a5fa', fontSize: '13px' }}>
                🔔 Eventos y Evaluaciones
              </span>
              <span
                onClick={() => setMostrarAlertas(false)}
                style={{ cursor: 'pointer', color: '#94a3b8', fontSize: '12px' }}
              >
                ✖
              </span>
            </div>
            {eventosPendientes.length === 0 ? (
              <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0 }}>
                No hay fechas próximas agendadas.
              </p>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  maxHeight: '250px',
                  overflowY: 'auto'
                }}
              >
                {eventosPendientes.map((ev) => (
                  <div
                    key={ev.id}
                    style={{
                      backgroundColor: '#0f172a',
                      padding: '8px 10px',
                      borderRadius: '6px',
                      borderLeft: '3px solid #eab308'
                    }}
                  >
                    <div style={{ fontSize: '11px', fontWeight: 'bold', color: '#60a5fa' }}>
                      [{ev.tipo || 'Evaluación'}]
                    </div>
                    <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#fff' }}>
                      {ev.titulo}
                    </div>
                    <div
                      style={{
                        fontSize: '11px',
                        color: '#cbd5e1',
                        marginTop: '2px',
                        display: 'flex',
                        justifyContent: 'space-between'
                      }}
                    >
                      <span>🏫 {ev.cursos?.nombre || 'Curso'}</span>
                      <span style={{ color: '#fde047', fontWeight: 'bold' }}>
                        {calcularDiasFaltantes(ev.fecha)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div
        className="no-print"
        style={{
          display: 'flex',
          gap: '10px',
          marginBottom: '20px',
          justifyContent: 'center',
          flexWrap: 'wrap'
        }}
      >
        <select
          value={cursoSeleccionado}
          onChange={(e) => setCursoSeleccionado(e.target.value)}
          style={{
            padding: '12px',
            borderRadius: '8px',
            fontSize: '15px',
            backgroundColor: '#1e293b',
            color: '#ffffff',
            border: '1px solid #3b82f6',
            flex: '1',
            minWidth: '180px'
          }}
        >
          {cursos.length === 0 ? (
            <option value="">Sin cursos</option>
          ) : (
            cursos.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))
          )}
        </select>
        <input
          type="date"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
          style={{
            padding: '12px',
            borderRadius: '8px',
            fontSize: '15px',
            backgroundColor: '#1e293b',
            color: '#ffffff',
            border: '1px solid #3b82f6'
          }}
        />
      </div>

      <div
        className="no-print"
        style={{
          display: 'flex',
          gap: '5px',
          marginBottom: '20px',
          justifyContent: 'center',
          flexWrap: 'wrap'
        }}
      >
        <button
          onClick={() => setPestaña('asistencia')}
          style={{
            padding: '8px 5px',
            borderRadius: '6px',
            backgroundColor: pestaña === 'asistencia' ? '#2563eb' : '#1e293b',
            color: '#fff',
            border: '1px solid #334155',
            fontWeight: 'bold',
            fontSize: '10px',
            flex: 1
          }}
        >
          Tomar
        </button>
        <button
          onClick={() => setPestaña('resumen')}
          style={{
            padding: '8px 5px',
            borderRadius: '6px',
            backgroundColor: pestaña === 'resumen' ? '#2563eb' : '#1e293b',
            color: '#fff',
            border: '1px solid #334155',
            fontWeight: 'bold',
            fontSize: '10px',
            flex: 1
          }}
        >
          Ver Asis
        </button>
        <button
          onClick={() => setPestaña('participacion')}
          style={{
            padding: '8px 5px',
            borderRadius: '6px',
            backgroundColor: pestaña === 'participacion' ? '#2563eb' : '#1e293b',
            color: '#fff',
            border: '1px solid #334155',
            fontWeight: 'bold',
            fontSize: '10px',
            flex: 1
          }}
        >
          Puntos
        </button>
        <button
          onClick={() => setPestaña('cierreClase')}
          style={{
            padding: '8px 5px',
            borderRadius: '6px',
            backgroundColor: pestaña === 'cierreClase' ? '#2563eb' : '#1e293b',
            color: '#fff',
            border: '1px solid #334155',
            fontWeight: 'bold',
            fontSize: '10px',
            flex: 1
          }}
        >
          ⚡ Libro de Tema
        </button>
        <button
          onClick={() => setPestaña('historialClases')}
          style={{
            padding: '8px 5px',
            borderRadius: '6px',
            backgroundColor: pestaña === 'historialClases' ? '#2563eb' : '#1e293b',
            color: '#fff',
            border: '1px solid #334155',
            fontWeight: 'bold',
            fontSize: '10px',
            flex: 1
          }}
        >
          📖 Historial
        </button>
        <button
          onClick={() => setPestaña('agendar')}
          style={{
            padding: '8px 5px',
            borderRadius: '6px',
            backgroundColor: pestaña === 'agendar' ? '#2563eb' : '#1e293b',
            color: '#fff',
            border: '1px solid #334155',
            fontWeight: 'bold',
            fontSize: '10px',
            flex: 1
          }}
        >
          📅 Agendar
        </button>
        <button
          onClick={() => setPestaña('ausDoc')}
          style={{
            padding: '8px 5px',
            borderRadius: '6px',
            backgroundColor: pestaña === 'ausDoc' ? '#2563eb' : '#1e293b',
            color: '#fff',
            border: '1px solid #334155',
            fontWeight: 'bold',
            fontSize: '10px',
            flex: 1
          }}
        >
          📖 Aus Doc
        </button>
        <button
          onClick={() => setPestaña('calificaciones')}
          style={{
            padding: '8px 5px',
            borderRadius: '6px',
            backgroundColor: pestaña === 'calificaciones' ? '#2563eb' : '#1e293b',
            color: '#fff',
            border: '1px solid #334155',
            fontWeight: 'bold',
            fontSize: '10px',
            flex: 1
          }}
        >
          Notas
        </button>
        <button
          onClick={() => setPestaña('informeAlumno')}
          style={{
            padding: '8px 5px',
            borderRadius: '6px',
            backgroundColor: pestaña === 'informeAlumno' ? '#2563eb' : '#1e293b',
            color: '#fff',
            border: '1px solid #334155',
            fontWeight: 'bold',
            fontSize: '10px',
            flex: 1
          }}
        >
          👤 Alumno
        </button>
        <button
          onClick={() => setPestaña('informeCurso')}
          style={{
            padding: '8px 5px',
            borderRadius: '6px',
            backgroundColor: pestaña === 'informeCurso' ? '#2563eb' : '#1e293b',
            color: '#fff',
            border: '1px solid #334155',
            fontWeight: 'bold',
            fontSize: '10px',
            flex: 1
          }}
        >
          📊 Curso
        </button>
        <button
          onClick={() => setPestaña('gestion')}
          style={{
            padding: '8px 5px',
            borderRadius: '6px',
            backgroundColor: pestaña === 'gestion' ? '#2563eb' : '#1e293b',
            color: '#fff',
            border: '1px solid #334155',
            fontWeight: 'bold',
            fontSize: '10px',
            flex: 1
          }}
        >
          ⚙️ Cursos
        </button>
        {esAdmin && (
          <button
            onClick={() => setPestaña('adminPanel')}
            style={{
              padding: '8px 5px',
              borderRadius: '6px',
              backgroundColor: pestaña === 'adminPanel' ? '#16a34a' : '#1e293b',
              color: '#fff',
              border: '1px solid #334155',
              fontWeight: 'bold',
              fontSize: '10px',
              flex: 1
            }}
          >
            👑 Admin{pendientesAprobacionAdmin.length > 0 ? ` (${pendientesAprobacionAdmin.length})` : ''}
          </button>
        )}
      </div>

      {pestaña === 'asistencia' && (
        <div>
          <h3 style={{ color: '#93c5fd', marginBottom: '10px' }}>
            Tomar Asistencia ({alumnos.length} Alumnos) - {fecha}
          </h3>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {alumnos.map((a) => {
              const estadoActual = asistencias[a.id] || 'PRESENTE'
              let colorFondo = '#2563eb'
              if (estadoActual === 'TARDE') colorFondo = '#ea580c'
              else if (estadoActual === 'AUSENTE') colorFondo = '#dc2626'

              return (
                <li
                  key={a.id}
                  style={{
                    padding: '14px',
                    marginBottom: '8px',
                    backgroundColor: '#1e293b',
                    borderRadius: '8px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    border: '1px solid #334155'
                  }}
                >
                  <span style={{ fontWeight: '500' }}>
                    {a.apellido}, {a.nombre}
                  </span>
                  <button
                    onClick={() => toggleEstado(a.id)}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '6px',
                      backgroundColor: colorFondo,
                      color: '#ffffff',
                      border: 'none',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      minWidth: '100px'
                    }}
                  >
                    {estadoActual}
                  </button>
                </li>
              )
            })}
          </ul>
          <button
            onClick={guardarAsistencias}
            style={{
              width: '100%',
              padding: '16px',
              marginTop: '20px',
              backgroundColor: '#2563eb',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              fontSize: '18px',
              fontWeight: 'bold',
              cursor: 'pointer'
            }}
          >
            Guardar Lista del Día
          </button>
        </div>
      )}

      {pestaña === 'resumen' && (
        <div
          style={{
            backgroundColor: '#1e293b',
            padding: '15px',
            borderRadius: '10px',
            border: '1px solid #334155'
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '15px',
              flexWrap: 'wrap',
              gap: '10px'
            }}
          >
            <h3 style={{ color: '#60a5fa', margin: 0 }}>📋 Planilla Mensual de Asistencia</h3>

            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <input
                type="month"
                value={mesSeleccionado}
                onChange={(e) => setMesSeleccionado(e.target.value)}
                style={{
                  padding: '6px 10px',
                  borderRadius: '6px',
                  backgroundColor: '#0f172a',
                  color: '#fff',
                  border: '1px solid #3b82f6',
                  fontSize: '13px'
                }}
              />
              <button
                onClick={exportarPDF}
                style={{
                  padding: '8px 12px',
                  backgroundColor: '#2563eb',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                📥 Descargar PDF / Imprimir
              </button>
            </div>
          </div>

          {alumnos.length === 0 ? (
            <p style={{ color: '#94a3b8' }}>No hay alumnos en este curso.</p>
          ) : fechasMatriz.length === 0 ? (
            <p style={{ color: '#94a3b8' }}>
              No hay asistencias registradas para el mes seleccionado ({mesSeleccionado}).
            </p>
          ) : (
            <div>
              {(() => {
                const filasPorPagina = 18
                const gruposAlumnos = []
                for (let i = 0; i < alumnos.length; i += filasPorPagina) {
                  gruposAlumnos.push(alumnos.slice(i, i + filasPorPagina))
                }

                return gruposAlumnos.map((grupoAlumnos, grupoIdx) => (
                  <div
                    key={grupoIdx}
                    className={grupoIdx < gruposAlumnos.length - 1 ? 'page-break' : ''}
                    style={{ marginBottom: '30px' }}
                  >
                    {grupoIdx > 0 && (
                      <div
                        style={{
                          fontSize: '13px',
                          color: '#60a5fa',
                          marginBottom: '10px',
                          fontWeight: 'bold'
                        }}
                      >
                        📋 Continuación Planilla de Asistencia - Mes: {mesSeleccionado} (Pág.{' '}
                        {grupoIdx + 1})
                      </div>
                    )}
                    <div style={{ overflowX: 'auto', maxWidth: '100%' }}>
                      <table
                        style={{
                          width: '100%',
                          borderCollapse: 'collapse',
                          fontSize: '12px',
                          color: '#fff',
                          backgroundColor: '#0f172a'
                        }}
                      >
                        <thead>
                          <tr
                            style={{
                              backgroundColor: '#1e293b',
                              borderBottom: '2px solid #3b82f6'
                            }}
                          >
                            <th
                              style={{
                                padding: '8px',
                                textAlign: 'left',
                                borderRight: '1px solid #334155',
                                minWidth: '150px'
                              }}
                            >
                              Apellido y Nombre
                            </th>
                            {fechasMatriz.map((f, idx) => {
                              const partes = f.split('-')
                              const formatoFecha =
                                partes.length === 3 ? `${partes[2]}/${partes[1]}` : f
                              return (
                                <th
                                  key={idx}
                                  style={{
                                    padding: '6px 4px',
                                    textAlign: 'center',
                                    borderRight: '1px solid #334155',
                                    minWidth: '40px',
                                    fontSize: '11px'
                                  }}
                                >
                                  {formatoFecha}
                                </th>
                              )
                            })}
                          </tr>
                        </thead>
                        <tbody>
                          {grupoAlumnos.map((a) => (
                            <tr key={a.id} style={{ borderBottom: '1px solid #334155' }}>
                              <td
                                style={{
                                  padding: '8px',
                                  borderRight: '1px solid #334155',
                                  fontWeight: '500',
                                  whiteSpace: 'nowrap'
                                }}
                              >
                                {a.apellido}, {a.nombre}
                              </td>
                              {fechasMatriz.map((f, idx) => {
                                const reg = registrosMatriz.find(
                                  (r) => r.alumno_id === a.id && r.fecha === f
                                )
                                const estado = reg ? reg.estado : ''
                                return (
                                  <td
                                    key={idx}
                                    style={{
                                      padding: '6px 4px',
                                      textAlign: 'center',
                                      borderRight: '1px solid #334155',
                                      fontWeight: 'bold'
                                    }}
                                  >
                                    {estado === 'PRESENTE' ? (
                                      <span style={{ color: '#86efac' }}>•</span>
                                    ) : estado === 'TARDE' ? (
                                      <span style={{ color: '#fb923c' }}>T</span>
                                    ) : estado === 'AUSENTE' ? (
                                      <span style={{ color: '#fca5a5' }}>A</span>
                                    ) : (
                                      <span style={{ color: '#475569' }}>-</span>
                                    )}
                                  </td>
                                )
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))
              })()}
            </div>
          )}
        </div>
      )}

      {pestaña === 'participacion' && (
        <div>
          <h3 style={{ color: '#93c5fd', marginBottom: '10px' }}>
            Contador de Puntos - Núcleo {nucleoPuntosActivo} ({fecha})
          </h3>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {alumnos.map((a) => {
              const valor = conteos[a.id] || 0
              return (
                <li
                  key={a.id}
                  style={{
                    padding: '12px 14px',
                    marginBottom: '8px',
                    backgroundColor: '#1e293b',
                    borderRadius: '8px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    border: '1px solid #334155'
                  }}
                >
                  <span style={{ fontWeight: '500' }}>
                    {a.apellido}, {a.nombre}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <button
                      onClick={() => cambiarConteo(a.id, -1)}
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '6px',
                        backgroundColor: '#dc2626',
                        color: '#ffffff',
                        border: 'none',
                        fontSize: '18px',
                        fontWeight: 'bold',
                        cursor: 'pointer'
                      }}
                    >
                      -
                    </button>
                    <span
                      style={{
                        fontSize: '18px',
                        fontWeight: 'bold',
                        minWidth: '30px',
                        textAlign: 'center',
                        color: valor < 0 ? '#fca5a5' : valor > 0 ? '#86efac' : '#ffffff'
                      }}
                    >
                      {valor}
                    </span>
                    <button
                      onClick={() => cambiarConteo(a.id, 1)}
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '6px',
                        backgroundColor: '#16a34a',
                        color: '#ffffff',
                        border: 'none',
                        fontSize: '18px',
                        fontWeight: 'bold',
                        cursor: 'pointer'
                      }}
                    >
                      +
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>

          <div style={{ display: 'flex', gap: '10px', marginTop: '20px', flexDirection: 'column' }}>
            <button
              onClick={finalizarNucleoActual}
              style={{
                padding: '14px',
                backgroundColor: '#16a34a',
                color: '#fff',
                fontWeight: 'bold',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              💾 Finalizar Núcleo {nucleoPuntosActivo} y Pasar al Siguiente
            </button>
            <button
              onClick={cerrarCicloLectivo}
              style={{
                padding: '12px',
                backgroundColor: '#dc2626',
                color: '#fff',
                fontWeight: 'bold',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontSize: '13px'
              }}
            >
              🔒 Cerrar Ciclo Lectivo Definitivo
            </button>
          </div>
        </div>
      )}

      {pestaña === 'cierreClase' && (
        <div
          style={{
            backgroundColor: '#1e293b',
            padding: '20px',
            borderRadius: '10px',
            border: '1px solid #3b82f6'
          }}
        >
          <h3 style={{ color: '#60a5fa', marginBottom: '15px' }}>
            ⚡ Registro Libro de Tema - {fecha}
          </h3>
          <div style={{ marginBottom: '15px' }}>
            <div
              style={{
                backgroundColor: '#0f172a',
                padding: '12px',
                borderRadius: '8px',
                textAlign: 'center',
                border: '1px solid #334155'
              }}
            >
              <span style={{ color: '#94a3b8', fontSize: '12px', display: 'block' }}>
                Asistencia del Grupo
              </span>
              <span style={{ fontSize: '16px', fontWeight: 'bold', color: '#86efac' }}>
                {
                  Object.values(asistencias).filter((e) => e === 'PRESENTE' || e === 'TARDE')
                    .length
                }{' '}
                ✅ Presentes/Tarde /{' '}
                {Object.values(asistencias).filter((e) => e === 'AUSENTE').length} ❌ Ausentes
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <input
              type="text"
              value={contenidoClase}
              onChange={(e) => setContenidoClase(e.target.value)}
              placeholder="Contenido trabajado / Tema..."
              style={{
                width: '100%',
                padding: '10px',
                borderRadius: '6px',
                backgroundColor: '#0f172a',
                color: '#fff',
                border: '1px solid #334155'
              }}
            />
            <textarea
              value={actividadesClase}
              onChange={(e) => setActividadesClase(e.target.value)}
              placeholder="Actividades desarrolladas..."
              style={{
                width: '100%',
                padding: '10px',
                borderRadius: '6px',
                backgroundColor: '#0f172a',
                color: '#fff',
                border: '1px solid #334155',
                height: '60px'
              }}
            />
            <input
              type="text"
              value={obsClase}
              onChange={(e) => setObsClase(e.target.value)}
              placeholder="Observaciones pedagógicas..."
              style={{
                width: '100%',
                padding: '10px',
                borderRadius: '6px',
                backgroundColor: '#0f172a',
                color: '#fff',
                border: '1px solid #334155'
              }}
            />
            <button
              onClick={ejecutarCierreDeClase}
              style={{
                padding: '16px',
                backgroundColor: '#16a34a',
                color: '#fff',
                fontWeight: 'bold',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                marginTop: '10px'
              }}
            >
              🔒 Guardar en Libro de Tema
            </button>
          </div>
        </div>
      )}

      {pestaña === 'historialClases' && (
        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '15px'
            }}
          >
            <h3 style={{ color: '#93c5fd', margin: 0 }}>📖 Historial de Clases Guardadas</h3>
            <button
              onClick={exportarPDF}
              style={{
                padding: '8px 12px',
                backgroundColor: '#2563eb',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: 'bold',
                cursor: 'pointer'
              }}
            >
              📥 Descargar PDF / Imprimir
            </button>
          </div>

          {historialClases.length === 0 ? (
            <p style={{ color: '#94a3b8', textAlign: 'center', padding: '20px' }}>
              No hay cierres de clase registrados en este curso todavía.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {historialClases.map((cls) => (
                <div
                  key={cls.id}
                  style={{
                    backgroundColor: '#1e293b',
                    padding: '15px',
                    borderRadius: '10px',
                    border: '1px solid #334155'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '8px',
                      borderBottom: '1px solid #334155',
                      paddingBottom: '6px'
                    }}
                  >
                    <span style={{ fontWeight: 'bold', color: '#60a5fa' }}>📅 {cls.fecha}</span>
                    <span style={{ fontSize: '12px', color: '#86efac' }}>
                      👥 {cls.presentes || 0} Pres. | ❌ {cls.ausentes || 0} Aus.
                    </span>
                  </div>
                  <p style={{ margin: '6px 0', fontSize: '14px' }}>
                    <strong>Tema:</strong> {cls.contenido || 'Sin contenido especificado'}
                  </p>
                  {cls.actividades && (
                    <p style={{ margin: '6px 0', fontSize: '13px', color: '#cbd5e1' }}>
                      <strong>Actividades:</strong> {cls.actividades}
                    </p>
                  )}
                  {cls.observaciones && (
                    <p style={{ margin: '6px 0', fontSize: '13px', color: '#94a3b8' }}>
                      <strong>Observaciones:</strong> {cls.observaciones}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {pestaña === 'agendar' && (
        <div
          style={{
            backgroundColor: '#1e293b',
            padding: '20px',
            borderRadius: '10px',
            border: '1px solid #3b82f6'
          }}
        >
          <h3 style={{ color: '#60a5fa', marginBottom: '15px' }}>📅 Agendar Fechas e Insumos</h3>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              marginBottom: '20px',
              backgroundColor: '#0f172a',
              padding: '15px',
              borderRadius: '8px'
            }}
          >
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '140px' }}>
                <label
                  style={{ fontSize: '12px', color: '#cbd5e1', display: 'block', marginBottom: '4px' }}
                >
                  Tipo de Fecha
                </label>
                <select
                  value={tipoEvento}
                  onChange={(e) => setTipoEvento(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '6px',
                    backgroundColor: '#1e293b',
                    color: '#fff',
                    border: '1px solid #334155'
                  }}
                >
                  <option value="Evaluación">📝 Evaluación</option>
                  <option value="Recuperatorio">🔄 Recuperatorio</option>
                  <option value="Evento">🎉 Evento / Jornada</option>
                  <option value="Clase Especial">⭐ Clase Especial / Taller</option>
                </select>
              </div>

              <div style={{ flex: 1, minWidth: '140px' }}>
                <label
                  style={{ fontSize: '12px', color: '#cbd5e1', display: 'block', marginBottom: '4px' }}
                >
                  Seleccionar Curso
                </label>
                <select
                  value={cursoEventoId}
                  onChange={(e) => setCursoEventoId(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '6px',
                    backgroundColor: '#1e293b',
                    color: '#fff',
                    border: '1px solid #334155'
                  }}
                >
                  {cursos.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '140px' }}>
                <label
                  style={{ fontSize: '12px', color: '#cbd5e1', display: 'block', marginBottom: '4px' }}
                >
                  Fecha Programada
                </label>
                <input
                  type="date"
                  value={fechaEvento}
                  onChange={(e) => setFechaEvento(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '6px',
                    backgroundColor: '#1e293b',
                    color: '#fff',
                    border: '1px solid #334155'
                  }}
                />
              </div>
            </div>

            <div>
              <label
                style={{ fontSize: '12px', color: '#cbd5e1', display: 'block', marginBottom: '4px' }}
              >
                Detalle / Temario / Indicaciones
              </label>
              <textarea
                value={tituloEvento}
                onChange={(e) => setTituloEvento(e.target.value)}
                placeholder="Ej: Evaluación de Vóley / Día del Estudiante..."
                style={{
                  width: '100%',
                  height: '70px',
                  padding: '10px',
                  borderRadius: '6px',
                  backgroundColor: '#1e293b',
                  color: '#fff',
                  border: '1px solid #334155'
                }}
              />
            </div>

            <button
              onClick={guardarEventoAgenda}
              style={{
                padding: '12px',
                backgroundColor: '#16a34a',
                color: '#fff',
                fontWeight: 'bold',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                marginTop: '8px'
              }}
            >
              📌 Guardar en la Agenda
            </button>
          </div>

          <h4 style={{ color: '#93c5fd', marginBottom: '10px' }}>Próximas Fechas Agendadas:</h4>
          {agendaEventos.length === 0 ? (
            <p style={{ color: '#94a3b8', fontSize: '13px' }}>No hay registros agendados aún.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {agendaEventos.map((ev) => (
                <div
                  key={ev.id}
                  style={{
                    padding: '12px',
                    backgroundColor: '#0f172a',
                    borderRadius: '8px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    border: '1px solid #334155'
                  }}
                >
                  <div>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 'bold',
                        color: '#60a5fa',
                        display: 'block'
                      }}
                    >
                      [{ev.tipo || 'Evaluación'}]
                    </span>
                    <span style={{ fontWeight: 'bold', color: '#fff', fontSize: '14px' }}>
                      {ev.titulo}
                    </span>
                    <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
                      🏫 <strong>{ev.cursos?.nombre || 'Curso'}</strong> | 📅 {ev.fecha}
                    </div>
                  </div>
                  <button
                    onClick={() => eliminarEventoAgenda(ev.id)}
                    style={{
                      padding: '6px 10px',
                      backgroundColor: '#dc2626',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '4px',
                      fontSize: '11px',
                      cursor: 'pointer'
                    }}
                  >
                    Borrar
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {pestaña === 'ausDoc' && (
        <div
          style={{
            backgroundColor: '#1e293b',
            padding: '20px',
            borderRadius: '10px',
            border: '1px solid #3b82f6'
          }}
        >
          <h3 style={{ color: '#60a5fa', marginBottom: '15px' }}>
            📖 Registro de Ausentismo Docente
          </h3>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              marginBottom: '20px',
              backgroundColor: '#0f172a',
              padding: '15px',
              borderRadius: '8px'
            }}
          >
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '140px' }}>
                <label
                  style={{ fontSize: '12px', color: '#cbd5e1', display: 'block', marginBottom: '4px' }}
                >
                  Fecha de la Inasistencia
                </label>
                <input
                  type="date"
                  value={fechaAusencia}
                  onChange={(e) => setFechaAusencia(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '6px',
                    backgroundColor: '#1e293b',
                    color: '#fff',
                    border: '1px solid #334155'
                  }}
                />
              </div>

              <div style={{ flex: 1, minWidth: '140px' }}>
                <label
                  style={{ fontSize: '12px', color: '#cbd5e1', display: 'block', marginBottom: '4px' }}
                >
                  Tipo / Artículo de Licencia
                </label>
                <select
                  value={tipoAusencia}
                  onChange={(e) => setTipoAusencia(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '6px',
                    backgroundColor: '#1e293b',
                    color: '#fff',
                    border: '1px solid #334155'
                  }}
                >
                  <option value="CM">🏥 CM - Carpeta Médica</option>
                  <option value="RP">👤 RP - Razones Particulares</option>
                  <option value="CAP">📚 CAP - Capacitación / Perfeccionamiento</option>
                  <option value="ACT">🏫 ACT - Actividad Escolar / Torneo</option>
                  <option value="OTRO">❓ OTRO - Otro Motivo</option>
                </select>
              </div>
            </div>

            <div>
              <label
                style={{ fontSize: '12px', color: '#cbd5e1', display: 'block', marginBottom: '4px' }}
              >
                Razón / Justificación / Certificado
              </label>
              <textarea
                value={motivoAusencia}
                onChange={(e) => setMotivoAusencia(e.target.value)}
                placeholder="Ej: Certificado médico..."
                style={{
                  width: '100%',
                  height: '70px',
                  padding: '10px',
                  borderRadius: '6px',
                  backgroundColor: '#1e293b',
                  color: '#fff',
                  border: '1px solid #334155'
                }}
              />
            </div>

            <button
              onClick={registrarAusenciaDocente}
              style={{
                padding: '12px',
                backgroundColor: '#16a34a',
                color: '#fff',
                fontWeight: 'bold',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                marginTop: '8px'
              }}
            >
              💾 Registrar Inasistencia
            </button>
          </div>

          <h4 style={{ color: '#93c5fd', marginBottom: '10px' }}>
            Historial de Inasistencias Docentes:
          </h4>
          {historialAusencias.length === 0 ? (
            <p style={{ color: '#94a3b8', fontSize: '13px' }}>No hay inasistencias registradas.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {historialAusencias.map((aus) => (
                <div
                  key={aus.id}
                  style={{
                    padding: '12px',
                    backgroundColor: '#0f172a',
                    borderRadius: '8px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    border: '1px solid #334155'
                  }}
                >
                  <div>
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: 'bold',
                        color: '#fca5a5',
                        display: 'block'
                      }}
                    >
                      📌 Tipo: {aus.tipo}
                    </span>
                    <span style={{ color: '#fff', fontSize: '13px' }}>{aus.motivo}</span>
                    <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>
                      📅 Fecha: {aus.fecha}
                    </div>
                  </div>
                  <button
                    onClick={() => eliminarAusenciaDocente(aus.id)}
                    style={{
                      padding: '6px 10px',
                      backgroundColor: '#dc2626',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '4px',
                      fontSize: '11px',
                      cursor: 'pointer'
                    }}
                  >
                    Borrar
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {pestaña === 'calificaciones' && (
        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '15px'
            }}
          >
            <h3 style={{ color: '#93c5fd', margin: 0 }}>Calificaciones por Núcleos</h3>
            <button
              onClick={exportarPDF}
              style={{
                padding: '8px 12px',
                backgroundColor: '#2563eb',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: 'bold',
                cursor: 'pointer'
              }}
            >
              📥 Descargar PDF / Imprimir
            </button>
          </div>

          {alumnos.map((a) => (
            <div
              key={a.id}
              style={{
                backgroundColor: '#1e293b',
                padding: '15px',
                borderRadius: '10px',
                marginBottom: '15px',
                border: '1px solid #334155'
              }}
            >
              <h4 style={{ color: '#60a5fa', marginBottom: '10px' }}>
                {a.apellido}, {a.nombre}
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {[1, 2, 3, 4, 5, 6].map((nuc) => {
                  const reg = calificacionesCurso[a.id]?.[nuc] || {}
                  return (
                    <div
                      key={nuc}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        backgroundColor: '#0f172a',
                        padding: '8px',
                        borderRadius: '6px',
                        flexWrap: 'wrap',
                        gap: '6px'
                      }}
                    >
                      <span style={{ fontWeight: 'bold', color: '#cbd5e1' }}>Núcleo {nuc}</span>
                      <div
                        style={{
                          display: 'flex',
                          gap: '4px',
                          alignItems: 'center',
                          flexWrap: 'wrap'
                        }}
                      >
                        <span style={{ fontSize: '10px', color: '#94a3b8' }}>Reg:</span>
                        <input
                          type="number"
                          step="0.1"
                          value={reg.nota_regular ?? ''}
                          onChange={(e) =>
                            actualizarCalificacion(a.id, nuc, 'nota_regular', e.target.value)
                          }
                          onBlur={(e) =>
                            actualizarCalificacion(a.id, nuc, 'nota_regular', e.target.value)
                          }
                          style={{
                            width: '40px',
                            padding: '4px',
                            textAlign: 'center',
                            background: '#1e293b',
                            color: '#fff',
                            border: '1px solid #334155',
                            borderRadius: '4px'
                          }}
                        />
                        <span style={{ fontSize: '10px', color: '#94a3b8' }}>Rec1:</span>
                        <input
                          type="number"
                          step="0.1"
                          value={reg.recu_1 ?? ''}
                          onChange={(e) =>
                            actualizarCalificacion(a.id, nuc, 'recu_1', e.target.value)
                          }
                          onBlur={(e) =>
                            actualizarCalificacion(a.id, nuc, 'recu_1', e.target.value)
                          }
                          style={{
                            width: '40px',
                            padding: '4px',
                            textAlign: 'center',
                            background: '#1e293b',
                            color: '#fff',
                            border: '1px solid #334155',
                            borderRadius: '4px'
                          }}
                        />
                        <span style={{ fontSize: '10px', color: '#94a3b8' }}>Rec2:</span>
                        <input
                          type="number"
                          step="0.1"
                          value={reg.recu_2 ?? ''}
                          onChange={(e) =>
                            actualizarCalificacion(a.id, nuc, 'recu_2', e.target.value)
                          }
                          onBlur={(e) =>
                            actualizarCalificacion(a.id, nuc, 'recu_2', e.target.value)
                          }
                          style={{
                            width: '40px',
                            padding: '4px',
                            textAlign: 'center',
                            background: '#1e293b',
                            color: '#fff',
                            border: '1px solid #334155',
                            borderRadius: '4px'
                          }}
                        />
                        <span style={{ fontSize: '10px', color: '#60a5fa', fontWeight: 'bold' }}>
                          Final:
                        </span>
                        <input
                          type="number"
                          step="0.1"
                          value={reg.nota_final ?? ''}
                          onChange={(e) =>
                            actualizarCalificacion(a.id, nuc, 'nota_final', e.target.value)
                          }
                          onBlur={(e) =>
                            actualizarCalificacion(a.id, nuc, 'nota_final', e.target.value)
                          }
                          style={{
                            width: '45px',
                            padding: '4px',
                            textAlign: 'center',
                            background: '#2563eb',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '4px',
                            fontWeight: 'bold'
                          }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {pestaña === 'informeAlumno' && (
        <div
          style={{
            backgroundColor: '#1e293b',
            padding: '20px',
            borderRadius: '10px',
            border: '1px solid #334155'
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '15px'
            }}
          >
            <h3 style={{ color: '#60a5fa', margin: 0 }}>👤 Informe Individual por Alumno</h3>
            <button
              onClick={exportarPDF}
              style={{
                padding: '8px 12px',
                backgroundColor: '#2563eb',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: 'bold',
                cursor: 'pointer'
              }}
            >
              📥 Descargar PDF / Imprimir
            </button>
          </div>

          <select
            value={alumnoInformeId}
            onChange={(e) => setAlumnoInformeId(e.target.value)}
            style={{
              width: '100%',
              padding: '10px',
              borderRadius: '6px',
              backgroundColor: '#0f172a',
              color: '#fff',
              border: '1px solid #3b82f6',
              marginBottom: '15px'
            }}
          >
            {alumnos.map((a) => (
              <option key={a.id} value={a.id}>
                {a.apellido}, {a.nombre}
              </option>
            ))}
          </select>

          {alumnoInformeId && (
            <div>
              <div
                style={{
                  backgroundColor: '#0f172a',
                  padding: '12px',
                  borderRadius: '8px',
                  textAlign: 'center',
                  marginBottom: '15px',
                  border: '1px solid #334155'
                }}
              >
                <span style={{ color: '#94a3b8', fontSize: '12px' }}>
                  Asistencia Total Acumulada
                </span>
                <p style={{ fontSize: '18px', fontWeight: 'bold', margin: '5px 0 0 0' }}>
                  <span style={{ color: '#86efac' }}>
                    {historialAlumno.asistencias?.filter((a) => a.estado === 'PRESENTE').length || 0}{' '}
                    Presentes
                  </span>
                  {' / '}
                  <span style={{ color: '#fb923c' }}>
                    {historialAlumno.asistencias?.filter((a) => a.estado === 'TARDE').length || 0}{' '}
                    Tarde
                  </span>
                  {' / '}
                  <span style={{ color: '#fca5a5' }}>
                    {historialAlumno.asistencias?.filter((a) => a.estado === 'AUSENTE').length || 0}{' '}
                    Ausentes
                  </span>
                </p>
              </div>

              <div
                style={{
                  backgroundColor: '#0f172a',
                  padding: '15px',
                  borderRadius: '8px',
                  marginBottom: '15px',
                  border: '1px solid #334155'
                }}
              >
                <h4 style={{ color: '#93c5fd', fontSize: '13px', margin: '0 0 10px 0' }}>
                  ⭐ Puntos Acumulados por Núcleo:
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                  {[1, 2, 3, 4, 5, 6].map((nuc) => {
                    const ptsNucleo =
                      historialAlumno.puntos?.find((p) => p.nucleo_numero === nuc)?.puntos || 0
                    return (
                      <div
                        key={nuc}
                        style={{
                          backgroundColor: '#1e293b',
                          padding: '8px',
                          borderRadius: '6px',
                          textAlign: 'center',
                          border: '1px solid #334155'
                        }}
                      >
                        <span style={{ fontSize: '10px', color: '#cbd5e1', display: 'block' }}>
                          Núcleo {nuc}
                        </span>
                        <span style={{ fontSize: '14px', fontWeight: 'bold', color: '#60a5fa' }}>
                          {ptsNucleo} pts
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div
                style={{
                  backgroundColor: '#0f172a',
                  padding: '15px',
                  borderRadius: '8px',
                  border: '1px solid #334155'
                }}
              >
                <h4 style={{ color: '#93c5fd', fontSize: '13px', margin: '0 0 10px 0' }}>
                  📝 Estado de Calificaciones por Núcleo:
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {[1, 2, 3, 4, 5, 6].map((nuc) => {
                    const n = calificacionesCurso[alumnoInformeId]?.[nuc] || {}
                    return (
                      <div
                        key={nuc}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          backgroundColor: '#1e293b',
                          padding: '8px 12px',
                          borderRadius: '6px',
                          fontSize: '12px'
                        }}
                      >
                        <span style={{ fontWeight: 'bold', color: '#cbd5e1' }}>Núcleo {nuc}</span>
                        <div style={{ display: 'flex', gap: '10px', color: '#94a3b8' }}>
                          <span>
                            Reg: <strong style={{ color: '#fff' }}>{n.nota_regular ?? '-'}</strong>
                          </span>
                          <span>
                            R1: <strong style={{ color: '#fff' }}>{n.recu_1 ?? '-'}</strong>
                          </span>
                          <span>
                            R2: <strong style={{ color: '#fff' }}>{n.recu_2 ?? '-'}</strong>
                          </span>
                          <span style={{ color: '#60a5fa' }}>
                            Final: <strong style={{ color: '#86efac' }}>{n.nota_final ?? '-'}</strong>
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {pestaña === 'informeCurso' && (
        <div
          style={{
            backgroundColor: '#1e293b',
            padding: '20px',
            borderRadius: '10px',
            border: '1px solid #334155'
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '15px',
              flexWrap: 'wrap',
              gap: '10px'
            }}
          >
            <div>
              <h3 style={{ color: '#60a5fa', margin: 0 }}>📊 Informe General del Curso</h3>
              <span style={{ fontSize: '12px', color: '#94a3b8' }}>{nombreCursoActual}</span>
            </div>
            <button
              onClick={exportarPDF}
              style={{
                padding: '8px 12px',
                backgroundColor: '#2563eb',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: 'bold',
                cursor: 'pointer'
              }}
            >
              📥 Descargar PDF / Imprimir
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: '10px',
              marginBottom: '15px'
            }}
          >
            <div
              style={{
                backgroundColor: '#0f172a',
                padding: '12px',
                borderRadius: '8px',
                textAlign: 'center',
                border: '1px solid #334155'
              }}
            >
              <span style={{ color: '#94a3b8', fontSize: '12px' }}>Total Alumnos</span>
              <p
                style={{
                  fontSize: '20px',
                  fontWeight: 'bold',
                  color: '#3b82f6',
                  margin: '5px 0 0 0'
                }}
              >
                {alumnos.length}
              </p>
            </div>
            <div
              style={{
                backgroundColor: '#0f172a',
                padding: '12px',
                borderRadius: '8px',
                textAlign: 'center',
                border: '1px solid #334155'
              }}
            >
              <span style={{ color: '#94a3b8', fontSize: '12px' }}>Clases Impartidas</span>
              <p
                style={{
                  fontSize: '20px',
                  fontWeight: 'bold',
                  color: '#4ade80',
                  margin: '5px 0 0 0'
                }}
              >
                {informeCursoStats.clasesDesarrolladas}
              </p>
              <span style={{ fontSize: '10px', color: '#64748b' }}>
                ({informeCursoStats.diasConAsistencia} con lista / {informeCursoStats.totalClases}{' '}
                en libro)
              </span>
            </div>
            <div
              style={{
                backgroundColor: '#0f172a',
                padding: '12px',
                borderRadius: '8px',
                textAlign: 'center',
                border: '1px solid #334155'
              }}
            >
              <span style={{ color: '#94a3b8', fontSize: '12px' }}>Promedio General</span>
              <p
                style={{
                  fontSize: '20px',
                  fontWeight: 'bold',
                  color: '#fde047',
                  margin: '5px 0 0 0'
                }}
              >
                {informeCursoStats.promedioGeneral !== null
                  ? informeCursoStats.promedioGeneral
                  : '-'}
              </p>
              <span style={{ fontSize: '10px', color: '#64748b' }}>
                ({informeCursoStats.totalNotasFinales} notas finales)
              </span>
            </div>
            <div
              style={{
                backgroundColor: '#0f172a',
                padding: '12px',
                borderRadius: '8px',
                textAlign: 'center',
                border: '1px solid #334155'
              }}
            >
              <span style={{ color: '#94a3b8', fontSize: '12px' }}>Desaprobados (&lt; 6)</span>
              <p
                style={{
                  fontSize: '20px',
                  fontWeight: 'bold',
                  color: informeCursoStats.desaprobadosCount > 0 ? '#fca5a5' : '#86efac',
                  margin: '5px 0 0 0'
                }}
              >
                {informeCursoStats.desaprobadosCount}
              </p>
              <span style={{ fontSize: '10px', color: '#64748b' }}>(Notas finales bajo 6)</span>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '10px',
              marginBottom: '20px'
            }}
          >
            <div
              style={{
                backgroundColor: '#0f172a',
                padding: '12px',
                borderRadius: '8px',
                textAlign: 'center',
                border: '1px solid #334155'
              }}
            >
              <span style={{ color: '#94a3b8', fontSize: '12px' }}>% Asistencia del Curso</span>
              <p
                style={{
                  fontSize: '22px',
                  fontWeight: 'bold',
                  color: '#86efac',
                  margin: '5px 0 0 0'
                }}
              >
                {informeCursoStats.pctAsistencia}%
              </p>
              <span style={{ fontSize: '11px', color: '#cbd5e1' }}>
                {informeCursoStats.presentes} Pres · {informeCursoStats.tardes} Tarde ·{' '}
                {informeCursoStats.ausentes} Aus
              </span>
            </div>
            <div
              style={{
                backgroundColor: '#0f172a',
                padding: '12px',
                borderRadius: '8px',
                textAlign: 'center',
                border: '1px solid #334155'
              }}
            >
              <span style={{ color: '#94a3b8', fontSize: '12px' }}>% Aprobados (Notas &ge; 6)</span>
              <p
                style={{
                  fontSize: '22px',
                  fontWeight: 'bold',
                  color: '#60a5fa',
                  margin: '5px 0 0 0'
                }}
              >
                {informeCursoStats.pctAprobados}%
              </p>
              <span style={{ fontSize: '10px', color: '#64748b' }}>
                (Sobre {informeCursoStats.totalNotasFinales} notas finales registradas)
              </span>
            </div>
          </div>

          <div
            style={{
              backgroundColor: '#0f172a',
              padding: '18px',
              borderRadius: '10px',
              border: '1px solid #3b82f6'
            }}
          >
            <h4 style={{ color: '#60a5fa', margin: '0 0 12px 0', fontSize: '15px' }}>
              📑 Informe de Cierre Anual y Planificación
            </h4>

            <div
              className="no-print"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                gap: '10px',
                marginBottom: '15px',
                backgroundColor: '#1e293b',
                padding: '12px',
                borderRadius: '8px'
              }}
            >
              <div>
                <label
                  style={{ fontSize: '11px', color: '#cbd5e1', display: 'block', marginBottom: '4px' }}
                >
                  Clases planificadas (año)
                </label>
                <input
                  type="number"
                  min="1"
                  value={clasesPlanificadasPorCurso[cursoSeleccionado] ?? 100}
                  onChange={(e) =>
                    setClasesPlanificadasPorCurso((prev) => ({
                      ...prev,
                      [cursoSeleccionado]: e.target.value
                    }))
                  }
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '6px',
                    backgroundColor: '#0f172a',
                    color: '#fff',
                    border: '1px solid #334155',
                    fontSize: '13px'
                  }}
                />
              </div>

              <div>
                <label
                  style={{ fontSize: '11px', color: '#cbd5e1', display: 'block', marginBottom: '4px' }}
                >
                  Núcleos previstos
                </label>
                <input
                  type="number"
                  min="1"
                  max="20"
                  value={nucleosPrevistosPorCurso[cursoSeleccionado] ?? 6}
                  onChange={(e) =>
                    setNucleosPrevistosPorCurso((prev) => ({
                      ...prev,
                      [cursoSeleccionado]: e.target.value
                    }))
                  }
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '6px',
                    backgroundColor: '#0f172a',
                    color: '#fff',
                    border: '1px solid #334155',
                    fontSize: '13px'
                  }}
                />
              </div>

              <div>
                <label
                  style={{ fontSize: '11px', color: '#cbd5e1', display: 'block', marginBottom: '4px' }}
                >
                  Núcleos desarrollados (auto: {informeCursoStats.nucleosDesarrolladosDetectados})
                </label>
                <input
                  type="number"
                  min="0"
                  max="20"
                  placeholder={String(informeCursoStats.nucleosDesarrolladosDetectados)}
                  value={ajusteNucleosPorCurso[cursoSeleccionado] ?? ''}
                  onChange={(e) =>
                    setAjusteNucleosPorCurso((prev) => ({
                      ...prev,
                      [cursoSeleccionado]: e.target.value
                    }))
                  }
                  style={{
                    width: '100%',
                    padding: '8px',
                    borderRadius: '6px',
                    backgroundColor: '#0f172a',
                    color: '#fff',
                    border: '1px solid #334155',
                    fontSize: '13px'
                  }}
                />
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '10px',
                marginBottom: '15px',
                fontSize: '13px'
              }}
            >
              <div
                style={{
                  backgroundColor: '#1e293b',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: '1px solid #334155'
                }}
              >
                <div style={{ color: '#94a3b8', fontSize: '11px' }}>Clases planificadas</div>
                <div style={{ fontWeight: 'bold', fontSize: '16px' }}>{clasesPlanificadasVal}</div>
              </div>
              <div
                style={{
                  backgroundColor: '#1e293b',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: '1px solid #334155'
                }}
              >
                <div style={{ color: '#94a3b8', fontSize: '11px' }}>Clases desarrolladas</div>
                <div style={{ fontWeight: 'bold', fontSize: '16px', color: '#86efac' }}>
                  {clasesDesarrolladasVal}
                </div>
              </div>
              <div
                style={{
                  backgroundColor: '#1e293b',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: '1px solid #334155'
                }}
              >
                <div style={{ color: '#94a3b8', fontSize: '11px' }}>
                  Porcentaje de clases desarrolladas
                </div>
                <div style={{ fontWeight: 'bold', fontSize: '16px', color: '#60a5fa' }}>
                  {pctClasesDesarrolladas}%
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '10px',
                marginBottom: '15px',
                fontSize: '13px'
              }}
            >
              <div
                style={{
                  backgroundColor: '#1e293b',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: '1px solid #334155'
                }}
              >
                <div style={{ color: '#94a3b8', fontSize: '11px' }}>
                  Núcleos de aprendizaje previstos
                </div>
                <div style={{ fontWeight: 'bold', fontSize: '16px' }}>{nucleosPrevistosVal}</div>
              </div>
              <div
                style={{
                  backgroundColor: '#1e293b',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: '1px solid #334155'
                }}
              >
                <div style={{ color: '#94a3b8', fontSize: '11px' }}>Núcleos desarrollados</div>
                <div style={{ fontWeight: 'bold', fontSize: '16px', color: '#86efac' }}>
                  {nucleosDesarrolladosVal}
                </div>
              </div>
              <div
                style={{
                  backgroundColor: '#1e293b',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: '1px solid #334155'
                }}
              >
                <div style={{ color: '#94a3b8', fontSize: '11px' }}>
                  Porcentaje de aprendizajes desarrollados
                </div>
                <div style={{ fontWeight: 'bold', fontSize: '16px', color: '#60a5fa' }}>
                  {pctAprendizajesDesarrollados}%
                </div>
              </div>
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label
                style={{ fontSize: '12px', color: '#cbd5e1', display: 'block', marginBottom: '6px' }}
              >
                Observaciones:
              </label>
              <textarea
                value={observacionesCierreVal}
                onChange={(e) =>
                  setObservacionesCierrePorCurso((prev) => ({
                    ...prev,
                    [cursoSeleccionado]: e.target.value
                  }))
                }
                placeholder="Observaciones finales del ciclo, contenidos pendientes o seguimiento institucional..."
                style={{
                  width: '100%',
                  minHeight: '65px',
                  padding: '10px',
                  borderRadius: '6px',
                  backgroundColor: '#1e293b',
                  color: '#fff',
                  border: '1px solid #334155',
                  fontSize: '13px'
                }}
              />
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-end',
                flexWrap: 'wrap',
                gap: '20px',
                paddingTop: '12px',
                borderTop: '1px dashed #334155',
                fontSize: '13px',
                color: '#cbd5e1'
              }}
            >
              <div>
                <strong>Firma del docente:</strong> <span>{nombreVisibleDocente}</span>
              </div>
              <div>
                <strong>Fecha:</strong> <span>{fecha}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {pestaña === 'gestion' && (
        <div
          style={{
            backgroundColor: '#1e293b',
            padding: '20px',
            borderRadius: '10px',
            border: '1px solid #334155'
          }}
        >
          <h3 style={{ color: '#60a5fa', marginBottom: '15px' }}>
            ⚙️ Gestión de Cursos y Alumnos
          </h3>
          <div
            style={{
              marginBottom: '20px',
              backgroundColor: '#0f172a',
              padding: '15px',
              borderRadius: '8px'
            }}
          >
            <h4 style={{ color: '#cbd5e1', marginBottom: '8px' }}>Crear Nuevo Curso (Max 20)</h4>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
                value={nuevoCursoNombre}
                onChange={(e) => setNuevoCursoNombre(e.target.value)}
                placeholder="Ej: 4° B"
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '6px',
                  backgroundColor: '#1e293b',
                  color: '#fff',
                  border: '1px solid #334155'
                }}
              />
              <button
                onClick={crearCurso}
                style={{
                  padding: '10px 16px',
                  backgroundColor: '#16a34a',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '6px',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                Guardar
              </button>
            </div>
            {cursoSeleccionado && (
              <button
                onClick={() => eliminarCurso(cursoSeleccionado)}
                style={{
                  marginTop: '10px',
                  padding: '6px 12px',
                  backgroundColor: '#dc2626',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '4px',
                  fontSize: '12px',
                  cursor: 'pointer'
                }}
              >
                🗑️ Eliminar Curso Seleccionado
              </button>
            )}
          </div>

          {cursoSeleccionado && (
            <>
              <div
                style={{
                  marginBottom: '20px',
                  backgroundColor: '#0f172a',
                  padding: '15px',
                  borderRadius: '8px'
                }}
              >
                <h4 style={{ color: '#cbd5e1', marginBottom: '8px' }}>
                  Agregar Alumno Individual (Max 60)
                </h4>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    value={nuevoAlumnoApellido}
                    onChange={(e) => setNuevoAlumnoApellido(e.target.value)}
                    placeholder="Apellido"
                    style={{
                      flex: 1,
                      padding: '10px',
                      borderRadius: '6px',
                      backgroundColor: '#1e293b',
                      color: '#fff',
                      border: '1px solid #334155'
                    }}
                  />
                  <input
                    type="text"
                    value={nuevoAlumnoNombre}
                    onChange={(e) => setNuevoAlumnoNombre(e.target.value)}
                    placeholder="Nombre"
                    style={{
                      flex: 1,
                      padding: '10px',
                      borderRadius: '6px',
                      backgroundColor: '#1e293b',
                      color: '#fff',
                      border: '1px solid #334155'
                    }}
                  />
                  <button
                    onClick={agregarAlumnoIndividual}
                    style={{
                      padding: '10px 16px',
                      backgroundColor: '#2563eb',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '6px',
                      fontWeight: 'bold',
                      cursor: 'pointer'
                    }}
                  >
                    Agregar
                  </button>
                </div>
              </div>

              <div
                style={{
                  marginBottom: '20px',
                  backgroundColor: '#0f172a',
                  padding: '15px',
                  borderRadius: '8px'
                }}
              >
                <h4 style={{ color: '#cbd5e1', marginBottom: '8px' }}>
                  📋 Carga Masiva (Excel/WhatsApp)
                </h4>
                <textarea
                  value={textoCargaMasiva}
                  onChange={(e) => setTextoCargaMasiva(e.target.value)}
                  placeholder="Pérez, Juan&#10;García, María"
                  style={{
                    width: '100%',
                    height: '80px',
                    padding: '10px',
                    borderRadius: '6px',
                    backgroundColor: '#1e293b',
                    color: '#fff',
                    border: '1px solid #334155',
                    marginBottom: '8px'
                  }}
                />
                <button
                  onClick={procesarCargaMasiva}
                  style={{
                    padding: '10px 16px',
                    backgroundColor: '#16a34a',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '6px',
                    fontWeight: 'bold',
                    cursor: 'pointer'
                  }}
                >
                  Importar Lista Completa
                </button>
              </div>

              <h4 style={{ color: '#93c5fd', marginBottom: '10px' }}>
                Alumnos en este curso ({alumnos.length}/60):
              </h4>
              <ul style={{ listStyle: 'none', padding: 0 }}>
                {alumnos.map((a) => (
                  <li
                    key={a.id}
                    style={{
                      padding: '10px',
                      marginBottom: '6px',
                      backgroundColor: '#0f172a',
                      borderRadius: '6px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <span>
                      {a.apellido}, {a.nombre}
                    </span>
                    <button
                      onClick={() => eliminarAlumno(a.id)}
                      style={{
                        padding: '4px 8px',
                        backgroundColor: '#dc2626',
                        color: '#fff',
                        border: 'none',
                        borderRadius: '4px',
                        fontSize: '11px',
                        cursor: 'pointer'
                      }}
                    >
                      Eliminar
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      {pestaña === 'adminPanel' && esAdmin && (
        <div
          style={{
            backgroundColor: '#1e293b',
            padding: '20px',
            borderRadius: '10px',
            border: '1px solid #16a34a'
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '15px',
              flexWrap: 'wrap',
              gap: '8px'
            }}
          >
            <h3 style={{ color: '#4ade80', margin: 0 }}>
              👑 Panel de Control y Monetización
            </h3>
            <button
              onClick={cargarProfesAdmin}
              style={{
                padding: '6px 12px',
                backgroundColor: '#2563eb',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                fontWeight: 'bold',
                fontSize: '11px',
                cursor: 'pointer'
              }}
            >
              🔄 Actualizar Lista
            </button>
          </div>

          {/* KPIs Rápidos de Monetización */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
              gap: '8px',
              marginBottom: '16px'
            }}
          >
            <div
              style={{
                backgroundColor: '#0f172a',
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid #16a34a',
                textAlign: 'center'
              }}
            >
              <span style={{ fontSize: '11px', color: '#94a3b8', display: 'block' }}>
                💳 Activos Pagos
              </span>
              <strong style={{ fontSize: '20px', color: '#4ade80' }}>{kpiActivosPagos}</strong>
            </div>

            <div
              style={{
                backgroundColor: '#0f172a',
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid #3b82f6',
                textAlign: 'center'
              }}
            >
              <span style={{ fontSize: '11px', color: '#94a3b8', display: 'block' }}>
                🧪 En Prueba
              </span>
              <strong style={{ fontSize: '20px', color: '#60a5fa' }}>{kpiEnPrueba}</strong>
            </div>

            <div
              style={{
                backgroundColor: '#0f172a',
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid #eab308',
                textAlign: 'center'
              }}
            >
              <span style={{ fontSize: '11px', color: '#94a3b8', display: 'block' }}>
                ⏰ Por Vencer (≤5d)
              </span>
              <strong style={{ fontSize: '20px', color: '#fde047' }}>{kpiPorVencer}</strong>
            </div>

            <div
              style={{
                backgroundColor: '#0f172a',
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid #dc2626',
                textAlign: 'center'
              }}
            >
              <span style={{ fontSize: '11px', color: '#94a3b8', display: 'block' }}>
                ⚠️ Vencidos / Pausados
              </span>
              <strong style={{ fontSize: '20px', color: '#fca5a5' }}>{kpiVencidos}</strong>
            </div>

            <div
              style={{
                backgroundColor: '#0f172a',
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid #22c55e',
                textAlign: 'center'
              }}
            >
              <span style={{ fontSize: '11px', color: '#94a3b8', display: 'block' }}>
                💰 Caja Registrada
              </span>
              <strong style={{ fontSize: '18px', color: '#86efac' }}>
                ${totalIngresosAdmin.toLocaleString('es-AR')}
              </strong>
            </div>
          </div>

          <div
            style={{
              marginBottom: '20px',
              backgroundColor: '#0f172a',
              padding: '15px',
              borderRadius: '8px'
            }}
          >
            <h4 style={{ color: '#cbd5e1', marginBottom: '8px' }}>📢 Publicar Aviso Global</h4>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="text"
                value={nuevoAnuncioAdmin}
                onChange={(e) => setNuevoAnuncioAdmin(e.target.value)}
                placeholder="Aviso..."
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '6px',
                  backgroundColor: '#1e293b',
                  color: '#fff',
                  border: '1px solid #334155'
                }}
              />
              <button
                onClick={publicarAnuncioAdmin}
                style={{
                  padding: '10px 16px',
                  backgroundColor: '#2563eb',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '6px',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                Publicar
              </button>
            </div>
          </div>

          <h4 style={{ color: '#fde047', marginBottom: '10px' }}>
            ⏳ Pendientes de Aprobación ({pendientesAprobacionAdmin.length}):
          </h4>
          {pendientesAprobacionAdmin.length === 0 ? (
            <p style={{ color: '#94a3b8', fontSize: '13px', marginBottom: '20px' }}>
              No hay solicitudes pendientes en este momento.
            </p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, marginBottom: '20px' }}>
              {pendientesAprobacionAdmin.map((p) => (
                <li
                  key={p.id}
                  style={{
                    padding: '12px',
                    marginBottom: '8px',
                    backgroundColor: '#0f172a',
                    borderRadius: '8px',
                    border: '1px solid #eab308',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '10px'
                  }}
                >
                  <div>
                    <strong>{p.nombre_completo || 'Profe'}</strong>
                    <br />
                    <span style={{ fontSize: '12px', color: '#fde047' }}>
                      Estado: Pendiente de aprobación {p.whatsapp ? `| 📱 ${p.whatsapp}` : ''}
                    </span>
                  </div>
                  <button
                    onClick={() => aprobarPrueba15DiasAdmin(p.id)}
                    style={{
                      padding: '8px 14px',
                      backgroundColor: '#16a34a',
                      color: '#fff',
                      border: 'none',
                      borderRadius: '6px',
                      fontWeight: 'bold',
                      fontSize: '12px',
                      cursor: 'pointer'
                    }}
                  >
                    ✅ Aprobar (15 Días Gratis)
                  </button>
                </li>
              ))}
            </ul>
          )}

          {/* Buscador y Filtros de Profesores */}
          <div
            style={{
              backgroundColor: '#0f172a',
              padding: '12px',
              borderRadius: '8px',
              marginBottom: '12px',
              border: '1px solid #334155'
            }}
          >
            <input
              type="text"
              value={busquedaAdmin}
              onChange={(e) => setBusquedaAdmin(e.target.value)}
              placeholder="🔍 Buscar profe por nombre, plan o WhatsApp..."
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: '6px',
                backgroundColor: '#1e293b',
                color: '#fff',
                border: '1px solid #334155',
                fontSize: '13px',
                marginBottom: '10px'
              }}
            />

            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {[
                { key: 'todos', label: `Todos (${listaProfesAdmin.length})` },
                { key: 'pagos', label: `Pagos (${kpiActivosPagos})` },
                { key: 'por_vencer', label: `Por Vencer (${kpiPorVencer})` },
                { key: 'vencidos', label: `Vencidos (${kpiVencidos})` },
                { key: 'pendientes', label: `Pendientes (${pendientesAprobacionAdmin.length})` }
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setFiltroEstadoAdmin(tab.key)}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '6px',
                    border: '1px solid #334155',
                    backgroundColor: filtroEstadoAdmin === tab.key ? '#2563eb' : '#1e293b',
                    color: '#fff',
                    fontSize: '11px',
                    fontWeight: 'bold',
                    cursor: 'pointer'
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <h4 style={{ color: '#cbd5e1', marginBottom: '10px' }}>
            Profesores Registrados ({listaProfesFiltradaAdmin.length}):
          </h4>

          <ul style={{ listStyle: 'none', padding: 0 }}>
            {listaProfesFiltradaAdmin.map((p) => {
              const diasRest = calcularDiasRestantesFecha(p.vence_el)
              const wspNumero = (whatsappsAdmin[p.id] ?? p.whatsapp ?? '').replace(/\D/g, '')
              const mensajeCobro = encodeURIComponent(
                `Hola ${p.nombre_completo || 'Profe'}! Te escribo de Gestión para Profesores. Tu suscripción ${
                  p.vence_el ? `vence el ${p.vence_el}` : 'está pendiente de renovación'
                }. ¿Querés renovar el plan mensual o anual?`
              )

              return (
                <li
                  key={p.id}
                  style={{
                    padding: '12px',
                    marginBottom: '10px',
                    backgroundColor: '#0f172a',
                    borderRadius: '8px',
                    border:
                      p.rol === 'admin'
                        ? '1px solid #16a34a'
                        : p.estado_suscripcion === 'suspendido' || (diasRest !== null && diasRest <= 0)
                        ? '1px solid #dc2626'
                        : diasRest !== null && diasRest <= 5
                        ? '1px solid #eab308'
                        : '1px solid #334155'
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      flexWrap: 'wrap',
                      gap: '10px',
                      marginBottom: p.rol !== 'admin' ? '10px' : 0
                    }}
                  >
                    <div>
                      <strong>{p.nombre_completo || 'Profe'}</strong> ({p.rol || 'profe'})
                      {p.rol !== 'admin' && (
                        <span
                          style={{
                            marginLeft: '8px',
                            padding: '2px 7px',
                            borderRadius: '4px',
                            fontSize: '10px',
                            fontWeight: 'bold',
                            backgroundColor:
                              p.plan === 'anual'
                                ? '#7c3aed'
                                : p.plan === 'mensual'
                                ? '#2563eb'
                                : '#334155',
                            color: '#fff',
                            textTransform: 'uppercase'
                          }}
                        >
                          {p.plan || 'prueba'}
                        </span>
                      )}
                      <br />
                      <span style={{ fontSize: '12px', color: '#94a3b8' }}>
                        Estado:{' '}
                        <strong
                          style={{
                            color:
                              p.estado_suscripcion === 'suspendido'
                                ? '#fca5a5'
                                : p.estado_suscripcion === 'pendiente'
                                ? '#fde047'
                                : '#86efac'
                          }}
                        >
                          {p.estado_suscripcion || 'activo'}
                        </strong>{' '}
                        | Vence el: <strong>{p.vence_el || 'Sin fecha'}</strong>
                        {p.rol !== 'admin' && diasRest !== null && (
                          <span
                            style={{
                              marginLeft: '6px',
                              color: diasRest <= 0 ? '#fca5a5' : diasRest <= 5 ? '#fde047' : '#86efac'
                            }}
                          >
                            ({diasRest <= 0 ? `Vencido hace ${Math.abs(diasRest)}d` : `Quedan ${diasRest}d`})
                          </span>
                        )}
                      </span>
                      {p.rol !== 'admin' && Number(p.ultimo_pago || 0) > 0 && (
                        <div style={{ fontSize: '11px', color: '#86efac', marginTop: '2px' }}>
                          💵 Total abonado: ${Number(p.ultimo_pago).toLocaleString('es-AR')}
                        </div>
                      )}
                    </div>

                    {p.rol !== 'admin' && (
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <button
                          onClick={() => toggleSuspenderProfeAdmin(p)}
                          style={{
                            padding: '6px 10px',
                            backgroundColor:
                              p.estado_suscripcion === 'suspendido' ? '#16a34a' : '#dc2626',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '6px',
                            fontWeight: 'bold',
                            fontSize: '11px',
                            cursor: 'pointer'
                          }}
                        >
                          {p.estado_suscripcion === 'suspendido' ? '✅ Reactivar' : '⛔ Suspender'}
                        </button>
                      </div>
                    )}
                  </div>

                  {p.rol !== 'admin' && (
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                        paddingTop: '8px',
                        borderTop: '1px solid #1e293b'
                      }}
                    >
                      {/* Fila 1: WhatsApp del docente + Cobro directo */}
                      <div
                        style={{
                          display: 'flex',
                          gap: '6px',
                          alignItems: 'center',
                          flexWrap: 'wrap'
                        }}
                      >
                        <input
                          type="tel"
                          placeholder="WhatsApp (ej: 549351...)"
                          value={whatsappsAdmin[p.id] ?? p.whatsapp ?? ''}
                          onChange={(e) =>
                            setWhatsappsAdmin((prev) => ({
                              ...prev,
                              [p.id]: e.target.value
                            }))
                          }
                          style={{
                            flex: 1,
                            minWidth: '150px',
                            padding: '5px 8px',
                            borderRadius: '6px',
                            backgroundColor: '#1e293b',
                            color: '#fff',
                            border: '1px solid #334155',
                            fontSize: '12px'
                          }}
                        />
                        <button
                          onClick={() => guardarWhatsappProfeAdmin(p.id)}
                          style={{
                            padding: '5px 10px',
                            backgroundColor: '#475569',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '6px',
                            fontWeight: 'bold',
                            fontSize: '11px',
                            cursor: 'pointer'
                          }}
                        >
                          💾 Guardar Tel
                        </button>
                        {wspNumero && (
                          <a
                            href={`https://wa.me/${wspNumero}?text=${mensajeCobro}`}
                            target="_blank"
                            rel="noreferrer"
                            style={{
                              padding: '5px 10px',
                              backgroundColor: '#16a34a',
                              color: '#fff',
                              borderRadius: '6px',
                              fontWeight: 'bold',
                              fontSize: '11px',
                              textDecoration: 'none'
                            }}
                          >
                            💬 Cobrar / Recordar
                          </a>
                        )}
                      </div>

                      {/* Fila 2: Monto cobrado + Botones de Plan (+15d, +30d, +1 Año) */}
                      <div
                        style={{
                          display: 'flex',
                          gap: '6px',
                          alignItems: 'center',
                          flexWrap: 'wrap'
                        }}
                      >
                        <input
                          type="number"
                          min="0"
                          placeholder="Monto $ (opcional)"
                          value={montosPagoAdmin[p.id] ?? ''}
                          onChange={(e) =>
                            setMontosPagoAdmin((prev) => ({
                              ...prev,
                              [p.id]: e.target.value
                            }))
                          }
                          style={{
                            width: '130px',
                            padding: '5px 8px',
                            borderRadius: '6px',
                            backgroundColor: '#1e293b',
                            color: '#fff',
                            border: '1px solid #334155',
                            fontSize: '12px'
                          }}
                        />
                        <button
                          onClick={() => extenderSuscripcionAdmin(p.id, 15, 'prueba')}
                          style={{
                            padding: '6px 10px',
                            backgroundColor: '#0d9488',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '6px',
                            fontWeight: 'bold',
                            fontSize: '11px',
                            cursor: 'pointer'
                          }}
                        >
                          +15 Días
                        </button>
                        <button
                          onClick={() => extenderSuscripcionAdmin(p.id, 30, 'mensual')}
                          style={{
                            padding: '6px 10px',
                            backgroundColor: '#2563eb',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '6px',
                            fontWeight: 'bold',
                            fontSize: '11px',
                            cursor: 'pointer'
                          }}
                        >
                          +30 Días (Mensual)
                        </button>
                        <button
                          onClick={() => extenderSuscripcionAdmin(p.id, 365, 'anual')}
                          style={{
                            padding: '6px 10px',
                            backgroundColor: '#7c3aed',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '6px',
                            fontWeight: 'bold',
                            fontSize: '11px',
                            cursor: 'pointer'
                          }}
                        >
                          +1 Año (Anual)
                        </button>
                      </div>

                      {/* Fila 3: Fecha exacta manual */}
                      <div
                        style={{
                          display: 'flex',
                          gap: '8px',
                          alignItems: 'center',
                          flexWrap: 'wrap'
                        }}
                      >
                        <label style={{ fontSize: '11px', color: '#cbd5e1' }}>Fecha exacta:</label>
                        <input
                          type="date"
                          value={fechasManualesAdmin[p.id] ?? p.vence_el ?? ''}
                          onChange={(e) =>
                            setFechasManualesAdmin((prev) => ({
                              ...prev,
                              [p.id]: e.target.value
                            }))
                          }
                          style={{
                            padding: '5px 8px',
                            borderRadius: '6px',
                            backgroundColor: '#1e293b',
                            color: '#fff',
                            border: '1px solid #334155',
                            fontSize: '12px'
                          }}
                        />
                        <button
                          onClick={() => guardarFechaManualAdmin(p.id)}
                          style={{
                            padding: '5px 10px',
                            backgroundColor: '#475569',
                            color: '#fff',
                            border: 'none',
                            borderRadius: '6px',
                            fontWeight: 'bold',
                            fontSize: '11px',
                            cursor: 'pointer'
                          }}
                        >
                          Aplicar Fecha
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
