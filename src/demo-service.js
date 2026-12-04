export const items = {
  chair: { name: '의자', title: '의자류', description: '식탁의자, 사무용의자, 원목스툴 등', fee: 2000, max: 4000, sizes: [['일반 식탁의자', '원목 또는 플라스틱 1인용', 2000], ['사무용 의자', '바퀴 또는 팔걸이 포함', 3000], ['대형 의자', '등받이와 팔걸이가 큰 규격', 4000]] },
  desk: { name: '책상', title: '책상 / 테이블', description: '1인용·2인용 일반 책상, 서랍·유리 유무', fee: 4000, max: 6000, sizes: [['1인용 일반 책상', '가로 120cm 이하 · 서랍 없음', 4000], ['1~2인용 서랍형 책상', '서랍 1~2개 포함 일반 규격', 5000], ['대형 / 사무용 책상', '가로 140cm 이상 또는 양수책상', 6000], ['식탁 / 원목 테이블', '4인용 이하 식탁', 5000], ['대형 식탁', '6인용 이상 또는 대형 테이블', 7000]] },
  drawer: { name: '서랍장', title: '서랍장 / 수납장', description: '3단 이하, 4~5단 대형 서랍장 및 장식장', fee: 5000, max: 8000, sizes: [['소형 서랍장', '3단 이하', 5000], ['중형 서랍장', '4~5단', 6000], ['대형 수납장', '6단 이상', 8000]] },
}

export const applicationStages = ['simulated-call', 'call-result', 'payment-check', 'registration-check']

const storageKey = 'byebulky-react-v1'
const defaultAddresses = [
  { id: 'home', label: '자택', address: '충남 아산시 배방읍 배방로 123', place: '101동 앞 분리수거장 옆' },
  { id: 'parents', label: '부모님 댁', address: '충남 아산시 온양2동 온천대로 1500', place: '단독주택 대문 앞 우측 벽면' },
]
const defaultSettings = { name: '김아산', phone: '010-1234-5678', kakao: true, sms: false, addressId: 'home', addresses: defaultAddresses }
const sampleRecords = [
  { code: 'DEMO-20250515-001', item: 'chair', title: '일반 식탁의자', quantity: 1, unitFee: 3000, date: '2025-05-15', address: defaultAddresses[0].address, place: defaultAddresses[0].place, phone: defaultSettings.phone, status: 'pending', sample: true },
  { code: 'DEMO-20250503-001', item: 'desk', title: '1인용 원목 책상', quantity: 1, unitFee: 5000, date: '2025-05-03', address: defaultAddresses[0].address, place: defaultAddresses[0].place, phone: defaultSettings.phone, status: 'completed', sample: true },
]

export const money = (value) => new Intl.NumberFormat('ko-KR').format(value) + '원'
export const feeOf = (entry) => entry.unitFee * entry.quantity
export const itemTitle = (entry) => entry.title || items[entry.item]?.name || '가구'

export function seoulDate(offset = 0) {
  const date = new Date(Date.now() + offset * 86400000)
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', dateStyle: 'short' }).format(date)
}

export function formatDate(value, options = { dateStyle: 'long' }) {
  if (!value) return '미정'
  const date = new Date(value + 'T12:00:00+09:00')
  return new Intl.DateTimeFormat('ko-KR', { ...options, timeZone: 'Asia/Seoul' }).format(date)
}

export function readDemoState() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey))
    return {
      settings: { ...defaultSettings, ...stored?.settings },
      records: stored?.records ?? sampleRecords,
      applications: stored?.applications ?? [],
      activeId: stored?.activeId ?? null,
    }
  } catch {
    return { settings: defaultSettings, records: sampleRecords, applications: [], activeId: null }
  }
}

export function saveDemoState(state) {
  try { localStorage.setItem(storageKey, JSON.stringify(state)) } catch { /* Keep the active session usable. */ }
}

export function createDraft(settings, patch = {}) {
  const saved = settings.addresses.find(({ id }) => id === settings.addressId) || settings.addresses[0]
  return { item: '', title: '', quantity: 1, unitFee: 0, photo: '', photoItem: '', address: saved?.address ?? '', place: saved?.place ?? '', date: seoulDate(1), phone: settings.phone, ...patch }
}

export const demoService = {
  async submitApplication(draft) {
    const { photo, photoItem, ...application } = draft
    return { ...application, id: 'TMP-' + crypto.randomUUID().slice(0, 8).toUpperCase(), stage: applicationStages[0], status: 'in_progress' }
  },
  async issuePermit(application) {
    const { id, stage, ...entry } = application
    return { ...entry, code: id.replace('TMP-', 'DEMO-'), status: 'pending' }
  },
}
