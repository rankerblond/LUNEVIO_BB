import { useCallback, useEffect, useRef, useState } from 'react'
import { ApplicationReview, CallResult, DisposalDetails, PaymentCheck, Permit, RegistrationCheck, SimulatedCall } from './application'
import { CameraPermission, CameraScreen, Home, ItemConfirmation, ItemSelection, PhotoPreview, RecognitionFailed, SpecialItem } from './capture'
import { FeeDetails, Fees, History, RecordDetail } from './explore'
import { Notifications, Profile, SavedAddresses } from './profile'
import { applicationStages, createDraft, demoService, items, readDemoState, saveDemoState } from './demo-service'
import { demoPhotos, matchDemoPhoto } from './demo-photos'

const routes = new Set([
  'home', 'camera', 'photo-preview', 'item-confirmation', 'item-selection', 'disposal-details',
  'application-review', 'simulated-call', 'call-result', 'payment-check', 'permit', 'fees',
  'fee-details', 'history', 'pending-disposal', 'completed-disposal', 'profile', 'notifications',
  'saved-addresses', 'camera-permission', 'recognition-failed', 'special-item', 'registration-check',
])

function routeFromUrl() {
  const preview = new URLSearchParams(location.search).get('screen')
  const hash = location.hash.slice(1)
  return { route: routes.has(hash) ? hash : routes.has(preview) ? preview : 'home', preview: !hash && routes.has(preview) }
}

export function App() {
  const [{ route, preview }, setLocation] = useState(routeFromUrl)
  const [state, setState] = useState(readDemoState)
  const { settings, records, applications, activeId } = state
  const application = preview ? null : applications.find((entry) => entry.id === activeId)
  const [draft, setDraft] = useState(() => createDraft(settings, preview ? { item: 'desk', unitFee: items.desk.fee, photoItem: 'desk' } : {}))
  const [record, setRecord] = useState(null)
  const [feeItem, setFeeItem] = useState('desk')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const fileInput = useRef(null)
  const galleryStartsDraft = useRef(false)
  const pending = useRef(false)
  const toastTimer = useRef(null)
  const currentSettings = useRef(settings)
  currentSettings.current = settings

  useEffect(() => {
    const handleLocation = () => setLocation(routeFromUrl())
    window.addEventListener('popstate', handleLocation)
    window.addEventListener('hashchange', handleLocation)
    return () => {
      window.removeEventListener('popstate', handleLocation)
      window.removeEventListener('hashchange', handleLocation)
      clearTimeout(toastTimer.current)
    }
  }, [])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [route])
  useEffect(() => {
    saveDemoState(state)
  }, [state])

  const navigate = useCallback((target, replace = false) => {
    const current = routeFromUrl()
    if (!routes.has(target) || (current.route === target && !current.preview)) return
    const stageIndex = applicationStages.indexOf(target)
    if (!current.preview && stageIndex > 0) {
      setState((value) => {
        const entry = value.applications.find(({ id }) => id === value.activeId)
        if (!entry || applicationStages.indexOf(entry.stage) >= stageIndex) return value
        return { ...value, applications: value.applications.map((item) => item.id === entry.id ? { ...item, stage: target } : item) }
      })
    }
    const depth = history.state?.byebulkyDepth ?? 0
    const url = new URL(location.href)
    url.searchParams.delete('screen')
    url.hash = target
    const method = replace ? 'replaceState' : 'pushState'
    history[method]({ byebulkyDepth: replace ? depth : depth + 1 }, '', url)
    setLocation(routeFromUrl())
  }, [])
  const replace = useCallback((target) => navigate(target, true), [navigate])
  const nav = { route, preview, go: navigate, replace, back: () => history.state?.byebulkyDepth ? history.back() : replace('home') }
  const update = (patch) => setDraft((value) => ({ ...value, ...patch }))
  const updateSettings = (patch) => setState((value) => ({ ...value, settings: { ...value.settings, ...patch } }))
  const notify = (text) => {
    clearTimeout(toastTimer.current)
    setMessage(text)
    toastTimer.current = setTimeout(() => setMessage(''), 3200)
  }

  function start(target, patch) {
    setDraft(createDraft(currentSettings.current, patch))
    setState((value) => ({ ...value, activeId: null }))
    setRecord(null)
    navigate(target)
  }
  function selectItem(key, target) {
    if (draft.item !== key || !draft.unitFee) update({ item: key, title: '', unitFee: items[key].fee })
    if (target) navigate(target)
  }
  function choosePhoto(source, reset = false) {
    const input = fileInput.current
    galleryStartsDraft.current = reset
    input.value = ''
    if (source === 'camera') input.setAttribute('capture', 'environment')
    else input.removeAttribute('capture')
    input.click()
  }
  async function loadPhoto(event) {
    const file = event.target.files?.[0]
    if (!file) return
    if ((file.type && !file.type.startsWith('image/')) || file.size > 20 * 1024 * 1024) {
      notify('20MB 이하의 이미지 파일을 선택해 주세요.')
      return
    }
    const reset = galleryStartsDraft.current
    const url = URL.createObjectURL(file)
    try {
      const image = new Image()
      image.src = url
      const [, photoItem] = await Promise.all([image.decode(), matchDemoPhoto(file)])
      const canvas = document.createElement('canvas')
      const scale = Math.min(1, 1400 / Math.max(image.naturalWidth, image.naturalHeight))
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
      const photo = canvas.toDataURL('image/jpeg', 0.85)
      if (reset) start('photo-preview', { photo, photoItem })
      else { update({ photo, photoItem, item: '', title: '', unitFee: 0 }); navigate('photo-preview') }
    } catch {
      notify('사진을 열 수 없어요. 다른 사진을 선택해 주세요.')
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  async function runDemo(operation) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    try { await operation() } catch { notify('처리할 수 없어요. 다시 시도해 주세요.') }
    finally { pending.current = false; setBusy(false) }
  }
  function classify() {
    if (!draft.photoItem) { navigate('recognition-failed'); return }
    selectItem(draft.photoItem, 'item-confirmation')
  }
  function submit() {
    return runDemo(async () => {
      if (!draft.item) { navigate('item-selection'); return }
      if (!draft.address.trim() || !draft.place.trim() || !draft.date) { navigate('disposal-details'); return }
      const request = await demoService.submitApplication({ ...draft, address: draft.address.trim(), place: draft.place.trim() })
      setState((value) => ({ ...value, applications: [request, ...value.applications], activeId: request.id }))
      navigate('simulated-call')
    })
  }
  function finish() {
    return runDemo(async () => {
      if (!application && !preview) { navigate('application-review'); return }
      const result = application ? await demoService.issuePermit(application) : { ...entry, code: 'DEMO-예시' }
      setRecord(result)
      if (application) setState((value) => ({
        ...value,
        activeId: value.activeId === application.id ? null : value.activeId,
        applications: value.applications.filter(({ id }) => id !== application.id),
        records: value.records.some(({ code }) => code === result.code) ? value.records : [result, ...value.records],
      }))
      replace('permit')
    })
  }
  async function copy(value) {
    try { await navigator.clipboard.writeText(value); notify('배출번호를 복사했어요.') }
    catch { notify('길게 눌러 번호를 복사해 주세요.') }
  }
  function openRecord(entry) {
    if (entry.status === 'in_progress') {
      setDraft(createDraft(settings, entry))
      setState((value) => ({ ...value, activeId: entry.id }))
      navigate(applicationStages.includes(entry.stage) ? entry.stage : applicationStages[0])
      return
    }
    setRecord(entry)
    navigate(entry.status === 'completed' ? 'completed-disposal' : 'pending-disposal')
  }
  const entry = application || (draft.item ? draft : { ...draft, item: 'desk', unitFee: items.desk.fee })
  const pendingRecord = records.find(({ status }) => status === 'pending')
  const completedRecord = records.find(({ status }) => status === 'completed')
  const placeholder = { ...entry, code: 'DEMO-예시' }
  const views = {
    home: <Home nav={nav} activeRecord={applications[0] || pendingRecord} choosePhoto={choosePhoto} start={start} openRecord={openRecord} />,
    camera: <CameraScreen nav={nav} choosePhoto={choosePhoto} loadExample={(key) => { update({ photo: demoPhotos[key], photoItem: key, item: '', title: '', unitFee: 0 }); navigate('photo-preview') }} />,
    'photo-preview': <PhotoPreview nav={nav} draft={draft} classify={classify} />,
    'item-confirmation': <ItemConfirmation nav={nav} draft={draft} selectItem={selectItem} />,
    'item-selection': <ItemSelection nav={nav} draft={draft} selectItem={selectItem} update={update} />,
    'disposal-details': <DisposalDetails nav={nav} draft={draft} update={update} />,
    'application-review': <ApplicationReview nav={nav} draft={draft} submit={submit} busy={busy} />,
    'simulated-call': <SimulatedCall nav={nav} entry={entry} />,
    'call-result': <CallResult nav={nav} entry={entry} />,
    'payment-check': <PaymentCheck nav={nav} entry={entry} />,
    'registration-check': <RegistrationCheck nav={nav} entry={entry} finish={finish} busy={busy} />,
    permit: <Permit nav={nav} record={record || pendingRecord || placeholder} copy={copy} />,
    fees: <Fees nav={nav} openFee={(key) => { setFeeItem(key); navigate('fee-details') }} />,
    'fee-details': <FeeDetails nav={nav} feeItem={feeItem} start={start} notify={notify} />,
    history: <History nav={nav} records={[...applications, ...records]} openRecord={openRecord} />,
    'pending-disposal': <RecordDetail nav={nav} record={record?.status === 'pending' ? record : pendingRecord || placeholder} copy={copy} notify={notify} />,
    'completed-disposal': <RecordDetail nav={nav} record={record?.status === 'completed' ? record : completedRecord || placeholder} completed copy={copy} notify={notify} />,
    profile: <Profile nav={nav} settings={settings} updateSettings={updateSettings} notify={notify} />,
    notifications: <Notifications nav={nav} settings={settings} updateSettings={updateSettings} notify={notify} />,
    'saved-addresses': <SavedAddresses nav={nav} settings={settings} updateSettings={updateSettings} notify={notify} />,
    'camera-permission': <CameraPermission nav={nav} choosePhoto={choosePhoto} />,
    'recognition-failed': <RecognitionFailed nav={nav} draft={draft} />,
    'special-item': <SpecialItem nav={nav} start={start} notify={notify} />,
  }
  return <>
    <input ref={fileInput} type="file" accept="image/*" hidden onChange={loadPhoto} />
    {views[route]}
    {message && <div className="toast" role="status">{message}</div>}
  </>
}
