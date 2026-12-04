import { useEffect, useMemo, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from 'firebase/auth'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  updateDoc
} from 'firebase/firestore'
import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytes
} from 'firebase/storage'
import {
  Activity, AlertCircle, ArrowDownToLine, ArrowLeft, ArrowRight,
  CalendarDays, Camera, Check, ChevronLeft, ChevronRight,
  Clipboard, Clock3, Filter, Gauge, ImagePlus, LogOut,
  Plus, Search, Settings2, ShieldCheck, Trash2, Wrench, X
} from 'lucide-react'
import { auth, db, isFirebaseConfigured, storage } from './firebase.js'

const ENGINE_MODELS = [
  'CFM56-7B', 'CFM56-3C', 'CF34-10E', 'CF6-80E1', 'Trent 700',
  'PW4000', 'LEAP-1B', '131-9B (131B)', '331-350', '4505001B (APS5000)', 'Otro'
]
const STATUSES = ['Pendiente', 'En Proceso', 'Esperando Repuestos / Inspección', 'Finalizado']
const STATUS_CLASS = ['pending', 'active', 'waiting', 'done']

function localDate(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDate(value, options = { day: '2-digit', month: 'long', year: 'numeric' }) {
  if (!value) return 'Sin fecha'
  return new Intl.DateTimeFormat('es-AR', options).format(new Date(`${value}T12:00:00`))
}

function monthLabel(date) {
  return new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' }).format(date)
}

function getCalendarDays(date, weekOnly = false) {
  const start = weekOnly ? new Date(date) : new Date(date.getFullYear(), date.getMonth(), 1)
  if (!weekOnly) start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  else start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  const count = weekOnly ? 7 : 42
  return Array.from({ length: count }, (_, index) => {
    const day = new Date(start)
    day.setDate(start.getDate() + index)
    return day
  })
}

function statusClass(status) {
  const index = STATUSES.indexOf(status)
  return STATUS_CLASS[index] || 'pending'
}

function firebaseMessage(error) {
  const code = error?.code || ''
  if (code.includes('invalid-credential') || code.includes('wrong-password')) return 'Email o contraseña incorrectos.'
  if (code.includes('email-already-in-use')) return 'Ya existe una cuenta con ese email.'
  if (code.includes('weak-password')) return 'La contraseña debe tener al menos 6 caracteres.'
  if (code.includes('network-request-failed')) return 'No se pudo conectar. Verificá tu conexión.'
  return error?.message || 'Ocurrió un error inesperado.'
}

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [register, setRegister] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (register) await createUserWithEmailAndPassword(auth, email.trim(), password)
      else await signInWithEmailAndPassword(auth, email.trim(), password)
    } catch (issue) {
      setError(firebaseMessage(issue))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-screen">
      <div className="login-visual" aria-hidden="true">
        <div className="blueprint-grid" />
        <div className="engine-mark"><Gauge size={58} strokeWidth={1.2} /></div>
        <div className="visual-caption"><span>PLANTA DE PODER</span><strong>BITÁCORA<br />TÉCNICA</strong><small>CONTROL DE MANTENIMIENTO · 2026</small></div>
        <div className="visual-index">AR / PP / 01</div>
      </div>
      <section className="login-panel">
        <div className="login-brand"><span className="brand-icon"><Wrench size={17} /></span><span>AEROLÍNEAS ARGENTINAS <b>/</b> TALLER DE MOTORES</span></div>
        <div className="login-copy">
          <div className="eyebrow"><span className="live-dot" /> SISTEMA DE REGISTRO OPERATIVO</div>
          <h1>Tu turno,<br /><em>en orden.</em></h1>
          <p>Accedé a la bitácora de trabajos y novedades de Planta de Poder.</p>
        </div>
        <form className="login-form" onSubmit={submit}>
          <label>Email de usuario<input autoComplete="username" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nombre@aerolineas.com.ar" required /></label>
          <label>Contraseña<input autoComplete={register ? 'new-password' : 'current-password'} type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="••••••••••" minLength="6" required /></label>
          {error && <div className="inline-error"><AlertCircle size={16} />{error}</div>}
          <button className="button button-primary login-submit" disabled={loading}>{loading ? 'Conectando…' : register ? 'Crear cuenta' : 'Ingresar a la bitácora'}<ArrowRight size={17} /></button>
        </form>
        <button className="text-button register-toggle" onClick={() => { setRegister(!register); setError('') }}>
          {register ? 'Ya tengo una cuenta. Iniciar sesión' : '¿Primera vez? Crear una cuenta'}
        </button>
        <div className="login-foot"><ShieldCheck size={15} /> Acceso privado · Datos sincronizados en la nube</div>
      </section>
    </main>
  )
}

function compressImage(file) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    const objectUrl = URL.createObjectURL(file)
    image.onload = () => {
      const maxSide = 1800
      const ratio = Math.min(1, maxSide / Math.max(image.width, image.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(image.width * ratio)
      canvas.height = Math.round(image.height * ratio)
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
      canvas.toBlob((blob) => {
        URL.revokeObjectURL(objectUrl)
        if (blob) resolve(blob)
        else reject(new Error('No se pudo procesar una imagen.'))
      }, 'image/jpeg', 0.82)
    }
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error(`No se pudo abrir ${file.name}.`))
    }
    image.src = objectUrl
  })
}

function JobForm({ user, existing, onClose, onSaved }) {
  const [form, setForm] = useState(() => ({
    orderType: existing?.orderType || 'WO',
    orderNumber: existing?.orderNumber || '',
    model: ENGINE_MODELS.includes(existing?.model) ? existing.model : existing?.model ? 'Otro' : ENGINE_MODELS[0],
    otherModel: existing?.otherModel || (existing?.model && !ENGINE_MODELS.includes(existing.model) ? existing.model : ''),
    serial: existing?.serial || '',
    date: existing?.date || localDate(),
    shift: existing?.shift || 'Mañana',
    status: existing?.status || 'Pendiente',
    description: existing?.description || ''
  }))
  const [files, setFiles] = useState([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  function change(key, value) { setForm((current) => ({ ...current, [key]: value })) }

  async function save(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    const jobsRef = collection(db, 'users', user.uid, 'jobs')
    let createdId = existing?.id
    try {
      const record = {
        ...form,
        model: form.model === 'Otro' ? form.otherModel.trim() || 'Otro' : form.model,
        orderNumber: form.orderNumber.trim().toUpperCase(),
        serial: form.serial.trim().toUpperCase(),
        description: form.description.trim(),
        updatedAt: new Date().toISOString()
      }
      if (existing) await updateDoc(doc(db, 'users', user.uid, 'jobs', existing.id), record)
      else {
        const created = await addDoc(jobsRef, { ...record, photos: [], createdAt: new Date().toISOString() })
        createdId = created.id
      }
      if (files.length && createdId) {
        const uploads = await Promise.all(files.map(async (file, index) => {
          const blob = await compressImage(file)
          const path = `users/${user.uid}/jobs/${createdId}/${Date.now()}-${index}.jpg`
          const imageRef = ref(storage, path)
          await uploadBytes(imageRef, blob, { contentType: 'image/jpeg' })
          return { url: await getDownloadURL(imageRef), path, name: file.name }
        }))
        const oldPhotos = existing?.photos || []
        await updateDoc(doc(db, 'users', user.uid, 'jobs', createdId), { photos: [...oldPhotos, ...uploads] })
      }
      onSaved()
    } catch (issue) {
      setError(firebaseMessage(issue))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && !busy && onClose()}>
      <section className="job-modal" role="dialog" aria-modal="true" aria-labelledby="form-title">
        <header className="modal-header"><div><div className="eyebrow">REGISTRO DE ACTIVIDAD</div><h2 id="form-title">{existing ? 'Editar trabajo' : 'Nuevo trabajo'}</h2></div><button className="icon-button" onClick={onClose} aria-label="Cerrar" disabled={busy}><X size={19} /></button></header>
        <form className="job-form" onSubmit={save}>
          <div className="form-grid">
            <label>Tipo de orden<select value={form.orderType} onChange={(event) => change('orderType', event.target.value)}><option>WO</option><option>CM</option></select></label>
            <label>Número de orden<input value={form.orderNumber} onChange={(event) => change('orderNumber', event.target.value)} placeholder={form.orderType === 'WO' ? 'WO-123456' : 'CM-7890'} required /></label>
            <label className="wide-field">Modelo de motor / APU<select value={form.model} onChange={(event) => change('model', event.target.value)}>{ENGINE_MODELS.map((model) => <option key={model}>{model}</option>)}</select></label>
            {form.model === 'Otro' && <label className="wide-field">Especificar modelo<input value={form.otherModel} onChange={(event) => change('otherModel', event.target.value)} required /></label>}
            <label>Número de serie<input value={form.serial} onChange={(event) => change('serial', event.target.value)} placeholder="ESN / S/N" required /></label>
            <label>Fecha<input type="date" value={form.date} onChange={(event) => change('date', event.target.value)} required /></label>
            <label>Turno<select value={form.shift} onChange={(event) => change('shift', event.target.value)}><option>Mañana</option><option>Tarde</option><option>Noche</option><option>Otro</option></select></label>
            <label>Estado<select value={form.status} onChange={(event) => change('status', event.target.value)}>{STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label>
            <label className="wide-field">Descripción técnica<textarea value={form.description} onChange={(event) => change('description', event.target.value)} placeholder="Novedades, mediciones, boroscopías o intervenciones…" rows="4" required /></label>
          </div>
          <div className="evidence-block">
            <div className="evidence-title"><span><ImagePlus size={17} /> Evidencia fotográfica</span><small>JPEG · se comprime antes de subir</small></div>
            {existing?.photos?.length > 0 && <div className="existing-photo-count">{existing.photos.length} foto(s) ya vinculada(s)</div>}
            <div className="upload-actions">
              <label className="upload-button"><Camera size={16} /> Cámara<input type="file" accept="image/*" capture="environment" onChange={(event) => setFiles((current) => [...current, ...Array.from(event.target.files || [])])} /></label>
              <label className="upload-button"><ImagePlus size={16} /> Galería<input type="file" accept="image/*" multiple onChange={(event) => setFiles((current) => [...current, ...Array.from(event.target.files || [])])} /></label>
              <span className="selected-files">{files.length ? `${files.length} seleccionada(s)` : 'Sin archivos nuevos'}</span>
            </div>
          </div>
          {error && <div className="inline-error"><AlertCircle size={16} />{error}</div>}
          <footer className="modal-footer"><button type="button" className="button button-quiet" onClick={onClose} disabled={busy}>Cancelar</button><button className="button button-primary" disabled={busy}>{busy ? 'Guardando…' : existing ? 'Guardar cambios' : 'Registrar trabajo'}<Check size={16} /></button></footer>
        </form>
      </section>
    </div>
  )
}

function JobCard({ job, user, onEdit, onPhoto }) {
  const [copied, setCopied] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [status, setStatus] = useState(job.status)

  async function copySummary() {
    const summary = `${job.orderType} ${job.orderNumber} | ${job.model} | ESN ${job.serial}\n${formatDate(job.date)} · Turno ${job.shift}\nEstado: ${status}\n${job.description}`
    try {
      await navigator.clipboard.writeText(summary)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch { setCopied(false) }
  }

  async function updateStatus(value) {
    setStatus(value)
    try {
      await updateDoc(doc(db, 'users', user.uid, 'jobs', job.id), { status: value, updatedAt: new Date().toISOString() })
    } catch (error) {
      setStatus(job.status)
      window.alert(firebaseMessage(error))
    }
  }

  async function remove() {
    if (!window.confirm(`¿Eliminar ${job.orderType} ${job.orderNumber}? Esta acción no se puede deshacer.`)) return
    setRemoving(true)
    try {
      await Promise.all((job.photos || []).map((photo) => photo.path ? deleteObject(ref(storage, photo.path)).catch(() => {}) : Promise.resolve()))
      await deleteDoc(doc(db, 'users', user.uid, 'jobs', job.id))
    } finally { setRemoving(false) }
  }

  return (
    <article className="job-card">
      <div className={`order-rail ${job.orderType.toLowerCase()}`} />
      <div className="job-card-main">
        <div className="job-card-top"><div className="order-ident"><span className={`order-badge ${job.orderType.toLowerCase()}`}>{job.orderType}</span><strong>{job.orderNumber}</strong></div><div className="job-actions"><button className="icon-button" title="Copiar resumen" onClick={copySummary} aria-label="Copiar resumen">{copied ? <Check size={16} /> : <Clipboard size={16} />}</button><button className="icon-button" title="Editar" onClick={() => onEdit(job)} aria-label="Editar trabajo"><Settings2 size={16} /></button><button className="icon-button danger-icon" title="Eliminar" onClick={remove} disabled={removing} aria-label="Eliminar trabajo"><Trash2 size={16} /></button></div></div>
        <div className="job-equipment"><Gauge size={15} /><strong>{job.model}</strong><span>·</span><span>ESN {job.serial}</span></div>
        <p className="job-description">{job.description}</p>
        <div className="job-card-bottom"><div className="job-meta"><span><CalendarDays size={14} />{formatDate(job.date, { day: '2-digit', month: 'short' })}</span><span><Clock3 size={14} />{job.shift}</span>{job.photos?.length > 0 && <button className="photo-count" onClick={() => onPhoto(job.photos, 0)}><ImagePlus size={14} />{job.photos.length}</button>}</div><select className={`status-select ${statusClass(status)}`} value={status} onChange={(event) => updateStatus(event.target.value)} aria-label="Cambiar estado">{STATUSES.map((item) => <option key={item}>{item}</option>)}</select></div>
        {job.photos?.length > 0 && <div className="photo-strip">{job.photos.slice(0, 3).map((photo, index) => <button key={photo.path || photo.url} className="photo-thumb" onClick={() => onPhoto(job.photos, index)}><img src={photo.url} alt={`Evidencia ${index + 1}`} /></button>)}{job.photos.length > 3 && <button className="photo-more" onClick={() => onPhoto(job.photos, 3)}>+{job.photos.length - 3}</button>}</div>}
      </div>
    </article>
  )
}

function CalendarView({ jobs, selectedDate, setSelectedDate, month, setMonth, weekOnly, setWeekOnly }) {
  const days = getCalendarDays(weekOnly ? new Date(`${selectedDate}T12:00:00`) : month, weekOnly)
  const weekdayNames = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM']
  return (
    <section className="calendar-panel">
      <div className="calendar-toolbar"><div><div className="eyebrow">AGENDA DE TALLER</div><h2>{monthLabel(month)}</h2></div><div className="calendar-controls"><button className="icon-button" onClick={() => { const next = new Date(month); next.setMonth(next.getMonth() - 1); setMonth(next) }} aria-label="Mes anterior"><ChevronLeft size={18} /></button><button className="button button-quiet today-button" onClick={() => { const today = new Date(); setMonth(today); setSelectedDate(localDate(today)) }}>Hoy</button><button className="icon-button" onClick={() => { const next = new Date(month); next.setMonth(next.getMonth() + 1); setMonth(next) }} aria-label="Mes siguiente"><ChevronRight size={18} /></button><div className="view-toggle"><button className={!weekOnly ? 'selected' : ''} onClick={() => setWeekOnly(false)}>Mes</button><button className={weekOnly ? 'selected' : ''} onClick={() => setWeekOnly(true)}>Semana</button></div></div></div>
      <div className={`calendar-grid ${weekOnly ? 'week-view' : ''}`}>
        {weekdayNames.map((day) => <div key={day} className="weekday-label">{day}</div>)}
        {days.map((day) => {
          const key = localDate(day)
          const dayJobs = jobs.filter((job) => job.date === key)
          const types = [...new Set(dayJobs.map((job) => job.orderType.toLowerCase()))]
          const isSelected = selectedDate === key
          const outside = !weekOnly && day.getMonth() !== month.getMonth()
          return <button key={key} className={`calendar-day ${isSelected ? 'selected-day' : ''} ${outside ? 'outside-day' : ''} ${key === localDate() ? 'is-today' : ''}`} onClick={() => { setSelectedDate(key); if (!weekOnly && day.getMonth() !== month.getMonth()) setMonth(new Date(day.getFullYear(), day.getMonth(), 1)) }}>
            <span className="day-number">{day.getDate()}</span>
            {dayJobs.length > 0 && <span className="day-count">{dayJobs.length} {dayJobs.length === 1 ? 'trabajo' : 'trabajos'}</span>}
            <span className="day-markers">{types.map((type) => <i key={type} className={type} />)}</span>
            {dayJobs.length > 0 && <span className="day-preview">{dayJobs.slice(0, 2).map((job) => <span key={job.id} className={`mini-order ${job.orderType.toLowerCase()}`}>{job.orderType} · {job.orderNumber}</span>)}</span>}
          </button>
        })}
      </div>
      <div className="calendar-legend"><span><i className="wo-dot" />WO · Work Order</span><span><i className="cm-dot" />CM · Component Maintenance</span><span className="calendar-zone">Hora local · ART</span></div>
    </section>
  )
}

function HistoryFilters({ filters, setFilters }) {
  return <div className="filter-grid">
    <label className="filter-search"><Search size={16} /><input placeholder="Orden, ESN o descripción…" value={filters.text} onChange={(event) => setFilters({ ...filters, text: event.target.value })} /></label>
    <label><span>Tipo</span><select value={filters.type} onChange={(event) => setFilters({ ...filters, type: event.target.value })}><option value="">Todos</option><option>WO</option><option>CM</option></select></label>
    <label><span>Modelo</span><select value={filters.model} onChange={(event) => setFilters({ ...filters, model: event.target.value })}><option value="">Todos</option>{ENGINE_MODELS.map((model) => <option key={model}>{model}</option>)}</select></label>
    <label><span>Estado</span><select value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}><option value="">Todos</option>{STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label>
    <label><span>Desde</span><input type="date" value={filters.from} onChange={(event) => setFilters({ ...filters, from: event.target.value })} /></label>
    <label><span>Hasta</span><input type="date" value={filters.to} onChange={(event) => setFilters({ ...filters, to: event.target.value })} /></label>
  </div>
}

function exportCsv(jobs) {
  const header = ['Tipo', 'Orden', 'Modelo', 'ESN', 'Fecha', 'Turno', 'Estado', 'Descripción']
  const rows = jobs.map((job) => [job.orderType, job.orderNumber, job.model, job.serial, job.date, job.shift, job.status, job.description])
  const csv = [header, ...rows].map((row) => row.map((field) => `"${String(field || '').replaceAll('"', '""')}"`).join(';')).join('\r\n')
  const blob = new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `bitacora-mantenimiento-${localDate()}.csv`
  link.click()
  URL.revokeObjectURL(link.href)
}

function PhotoViewer({ photos, index, close, setIndex }) {
  useEffect(() => {
    function onKey(event) {
      if (event.key === 'Escape') close()
      if (event.key === 'ArrowRight') setIndex((current) => (current + 1) % photos.length)
      if (event.key === 'ArrowLeft') setIndex((current) => (current - 1 + photos.length) % photos.length)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close, photos.length, setIndex])
  return <div className="photo-viewer" onClick={close}><button className="icon-button viewer-close" onClick={close} aria-label="Cerrar"><X /></button>{photos.length > 1 && <button className="icon-button viewer-prev" onClick={(event) => { event.stopPropagation(); setIndex((index - 1 + photos.length) % photos.length) }} aria-label="Foto anterior"><ArrowLeft /></button>}<img src={photos[index]?.url} alt={`Evidencia fotográfica ${index + 1}`} onClick={(event) => event.stopPropagation()} />{photos.length > 1 && <button className="icon-button viewer-next" onClick={(event) => { event.stopPropagation(); setIndex((index + 1) % photos.length) }} aria-label="Foto siguiente"><ArrowRight /></button>}<span className="viewer-count">{index + 1} / {photos.length}</span></div>
}

function Dashboard({ user }) {
  const [jobs, setJobs] = useState([])
  const [view, setView] = useState('calendar')
  const [selectedDate, setSelectedDate] = useState(localDate())
  const [month, setMonth] = useState(() => new Date())
  const [weekOnly, setWeekOnly] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [photoSet, setPhotoSet] = useState(null)
  const [photoIndex, setPhotoIndex] = useState(0)
  const [filters, setFilters] = useState({ text: '', type: '', model: '', status: '', from: '', to: '' })
  const [syncError, setSyncError] = useState('')

  useEffect(() => {
    const jobsQuery = query(collection(db, 'users', user.uid, 'jobs'), orderBy('date', 'desc'))
    return onSnapshot(jobsQuery, (snapshot) => {
      setJobs(snapshot.docs.map((item) => ({ ...item.data(), id: item.id })))
      setSyncError('')
    }, (error) => setSyncError(firebaseMessage(error)))
  }, [user.uid])

  const selectedJobs = useMemo(() => jobs.filter((job) => job.date === selectedDate), [jobs, selectedDate])
  const filteredJobs = useMemo(() => jobs.filter((job) => {
    const haystack = `${job.orderNumber} ${job.serial} ${job.description} ${job.model}`.toLowerCase()
    return (!filters.text || haystack.includes(filters.text.toLowerCase()))
      && (!filters.type || job.orderType === filters.type)
      && (!filters.model || (filters.model === 'Otro' ? !ENGINE_MODELS.includes(job.model) : job.model === filters.model))
      && (!filters.status || job.status === filters.status)
      && (!filters.from || job.date >= filters.from)
      && (!filters.to || job.date <= filters.to)
  }), [jobs, filters])
  const inProgress = jobs.filter((job) => job.status === 'En Proceso').length
  const waiting = jobs.filter((job) => job.status === 'Esperando Repuestos / Inspección').length
  const completed = jobs.filter((job) => job.status === 'Finalizado').length

  function openCreate(date = selectedDate) {
    setEditing(null)
    setSelectedDate(date)
    setFormOpen(true)
  }
  function openEdit(job) { setEditing(job); setFormOpen(true) }
  function openPhotos(photos, index) { setPhotoSet(photos); setPhotoIndex(index) }

  return <div className="app-shell">
    <header className="topbar">
      <a className="app-brand" href="#inicio" onClick={() => setView('calendar')}><span className="brand-icon"><Wrench size={17} /></span><span>PLANTA DE PODER<small>BITÁCORA DE MANTENIMIENTO</small></span></a>
      <nav className="main-nav"><button className={view === 'calendar' ? 'nav-active' : ''} onClick={() => setView('calendar')}><CalendarDays size={16} />Calendario</button><button className={view === 'history' ? 'nav-active' : ''} onClick={() => setView('history')}><Activity size={16} />Historial</button></nav>
      <div className="user-tools"><span className="connection-state"><i /> En línea</span><span className="user-avatar">{user.email?.slice(0, 1).toUpperCase()}</span><span className="user-email">{user.email}</span><button className="icon-button logout-button" title="Cerrar sesión" aria-label="Cerrar sesión" onClick={() => signOut(auth)}><LogOut size={17} /></button></div>
    </header>
    <main className="workspace">
      <section className="page-heading"><div><div className="eyebrow">TALLER DE MOTORES <span>/</span> AEROLÍNEAS ARGENTINAS</div><h1>{view === 'calendar' ? 'Agenda de trabajo' : 'Historial técnico'}</h1><p>{view === 'calendar' ? 'Planificación y seguimiento diario de motores y APU.' : 'Consultá, filtrá y exportá los registros de mantenimiento.'}</p></div><button className="button button-primary add-job" onClick={() => openCreate()}><Plus size={17} />Nuevo trabajo</button></section>
      <section className="stats-row"><div className="stat-unit"><span className="stat-icon stat-blue"><Wrench size={16} /></span><div><small>REGISTROS</small><strong>{jobs.length}</strong></div></div><div className="stat-unit"><span className="stat-icon stat-amber"><Activity size={16} /></span><div><small>EN PROCESO</small><strong>{inProgress}</strong></div></div><div className="stat-unit"><span className="stat-icon stat-red"><Clock3 size={16} /></span><div><small>EN ESPERA</small><strong>{waiting}</strong></div></div><div className="stat-unit"><span className="stat-icon stat-green"><Check size={17} /></span><div><small>FINALIZADOS</small><strong>{completed}</strong></div></div><div className="stats-caption"><span className="live-dot" />SINCRONIZACIÓN ACTIVA</div></section>
      {syncError && <div className="sync-error"><AlertCircle size={16} />{syncError}</div>}
      {view === 'calendar' ? <div className="calendar-layout">
        <CalendarView jobs={jobs} selectedDate={selectedDate} setSelectedDate={setSelectedDate} month={month} setMonth={setMonth} weekOnly={weekOnly} setWeekOnly={setWeekOnly} />
        <aside className="day-panel"><div className="day-panel-head"><div><div className="eyebrow">DETALLE DEL DÍA</div><h2>{formatDate(selectedDate, { weekday: 'long', day: 'numeric', month: 'long' })}</h2></div><button className="icon-button" onClick={() => openCreate(selectedDate)} title="Agregar trabajo" aria-label="Agregar trabajo"><Plus size={18} /></button></div><div className="day-panel-summary"><span>{selectedJobs.length} {selectedJobs.length === 1 ? 'registro' : 'registros'}</span><span className="day-panel-date">{selectedDate}</span></div><div className="day-jobs">{selectedJobs.length ? selectedJobs.map((job) => <JobCard key={job.id} job={job} user={user} onEdit={openEdit} onPhoto={openPhotos} />) : <div className="empty-day"><span className="empty-icon"><CalendarDays size={21} /></span><strong>Sin trabajos registrados</strong><p>Este día todavía no tiene actividad en la bitácora.</p><button className="text-button" onClick={() => openCreate(selectedDate)}><Plus size={15} />Registrar trabajo</button></div>}</div></aside>
      </div> : <section className="history-panel"><div className="history-tools"><div className="filter-heading"><div className="eyebrow"><Filter size={13} /> FILTROS DE BÚSQUEDA</div><button className="button button-quiet export-button" onClick={() => exportCsv(filteredJobs)} disabled={!filteredJobs.length}><ArrowDownToLine size={16} />Exportar CSV</button><button className="icon-button print-button" onClick={() => window.print()} title="Imprimir / guardar PDF" aria-label="Imprimir o guardar como PDF"><Clipboard size={16} /></button></div><HistoryFilters filters={filters} setFilters={setFilters} /></div><div className="history-results-heading"><div><strong>{filteredJobs.length}</strong> {filteredJobs.length === 1 ? 'trabajo encontrado' : 'trabajos encontrados'}</div><span>Ordenados por fecha más reciente</span></div><div className="history-results">{filteredJobs.length ? filteredJobs.map((job) => <JobCard key={job.id} job={job} user={user} onEdit={openEdit} onPhoto={openPhotos} />) : <div className="empty-history"><Search size={25} /><strong>No hay resultados para estos filtros</strong><span>Probá modificar los criterios de búsqueda.</span></div>}</div></section>}
      <footer className="app-footer"><span><ShieldCheck size={14} />REGISTROS PRIVADOS DE USUARIO</span><span>BITÁCORA PLANTA DE PODER <b>·</b> ART</span></footer>
    </main>
    {formOpen && <JobForm key={editing?.id || 'new'} user={user} existing={editing} onClose={() => setFormOpen(false)} onSaved={() => { setFormOpen(false); setEditing(null) }} />}
    {photoSet && <PhotoViewer photos={photoSet} index={photoIndex} close={() => setPhotoSet(null)} setIndex={setPhotoIndex} />}
  </div>
}

export default function App() {
  const [user, setUser] = useState(undefined)
  useEffect(() => {
    if (!isFirebaseConfigured) { setUser(null); return undefined }
    return onAuthStateChanged(auth, setUser)
  }, [])

  if (!isFirebaseConfigured) return <div className="config-error"><div className="config-mark"><AlertCircle size={24} /></div><div className="eyebrow">CONFIGURACIÓN PENDIENTE</div><h1>Conectá tu proyecto Firebase</h1><p>Copiá <code>.env.example</code> como <code>.env.local</code>, completá las credenciales de tu proyecto y habilitá Authentication (Email/Password), Firestore y Storage.</p><span>Las credenciales se leen desde variables de entorno VITE_FIREBASE_*.</span></div>
  if (user === undefined) return <div className="loading-screen"><span className="loader-mark"><Wrench size={22} /></span><span>Conectando con Planta de Poder…</span></div>
  return user ? <Dashboard user={user} /> : <Login />
}