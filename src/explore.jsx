import { useState } from 'react'
import { Archive, BedDouble, Check, ChevronRight, CircleCheck, Copy, Download, Refrigerator, Search, Share2, ShieldCheck, Shapes, X } from 'lucide-react'
import { itemIcons } from './capture'
import { Button, IconButton, Notice, Panel, Photo, Rows, Shell } from './ui'
import { feeOf, formatDate, itemTitle, items, money } from './demo-service'
import deskPhoto from './assets/desk.jpg'
import deskSize from './assets/desk-size.jpg'
import chairPhoto from './assets/chair.jpg'
import collection from './assets/collection.jpg'

const categories = [
  ['침대 / 매트리스', '싱글 · 퀸 · 프레임', '6,000원부터', BedDouble],
  ['장롱 / 수납가구', '옷장 · 붙박이 · 신발장', '7,000원부터', Archive],
  ['대소형 가전', '냉장고 · 세탁기 · TV', '무상수거 연계', Refrigerator],
  ['주방 · 생활잡화', '거울 · 자전거 · 빨래대', '1,000원부터', Shapes],
]
const tags = ['식탁의자', '원목책상', '서랍장', '매트리스', '소파']
const normalize = (value) => value.toLowerCase().replaceAll(' ', '')
const keywords = { chair: '식탁의자 사무용 의자', desk: '원목책상 일반 책상 식탁', drawer: '3단 서랍장 수납장' }

export function Fees({ nav, openFee }) {
  const [query, setQuery] = useState('')
  const term = normalize(query.trim())
  const filtered = Object.entries(items).filter(([key, item]) => normalize(item.title + item.description + keywords[key]).includes(term))
  const filteredCategories = categories.filter(([title, description]) => normalize(title + description).includes(term))
  return <Shell {...nav} title="수수료 조회">
    <Panel className="media-row"><span className="icon-tile"><ShieldCheck size={23} /></span><div><h3>대형폐기물 수수료 기준표</h3><p className="caption">아산시 대형폐기물의 품목별 예시 수수료를 확인하세요.</p></div></Panel>
    <div className="search"><Search size={19} /><input type="search" aria-label="배출 품목 검색" placeholder="버리실 품목 검색" value={query} onChange={(event) => setQuery(event.target.value)} />{query && <IconButton icon={X} label="검색어 지우기" onClick={() => setQuery('')} />}</div>
    <div className="chips">{tags.map((tag) => <button type="button" key={tag} aria-pressed={query === tag} onClick={() => setQuery(query === tag ? '' : tag)}>{tag}</button>)}</div>
    {!!filtered.length && <section className="stack compact"><h3>주요 가구 수수료</h3>{filtered.map(([id, item]) => {
      const Icon = itemIcons[id]
      return <button type="button" className="panel link-row" key={id} onClick={() => openFee(id)}>
        <span className="icon-tile"><Icon size={20} /></span><span className="grow"><strong>{item.title}</strong><small>{item.description}</small><small className="accent">{money(item.fee)} ~ {money(item.max)}</small></span><ChevronRight size={17} />
      </button>
    })}</section>}
    {!!filteredCategories.length && <section className="stack compact"><h3>품목별 전체 카테고리</h3><div className="category-grid">{filteredCategories.map(([title, description, fee, Icon]) => <Panel key={title}><span className="icon-tile"><Icon size={20} /></span><strong>{title}</strong><small>{description}</small><small className="accent">{fee}</small></Panel>)}</div></section>}
    {!filtered.length && !filteredCategories.length && <Panel><strong>해당 품목의 기준표가 없어요.</strong><p className="caption">특수 규격이나 기준표에 없는 품목은 수거업체 확인이 필요해요.</p><Button tone="secondary" onClick={() => nav.go('special-item')}>수거업체 확인 안내</Button></Panel>}
    <Notice>표시된 수수료는 시연용 예시이며 실제 수수료는 지자체 기준으로 확인합니다.</Notice>
  </Shell>
}

export function FeeDetails({ nav, feeItem, start, notify }) {
  const [selected, setSelected] = useState(0)
  const item = items[feeItem]
  const Icon = itemIcons[feeItem]
  const [title, , fee] = item.sizes[selected]
  return <Shell {...nav} title={item.name + ' 수수료'} toolbar={<IconButton icon={Share2} label="수수료 공유" onClick={() => notify('시연용 기준표입니다.')} />} actions={<>
    <div className="spread caption"><span>{title}</span><strong className="accent">{money(fee)}</strong></div>
    <Button onClick={() => start('disposal-details', { item: feeItem, title, unitFee: fee })}>이 품목으로 신청하기</Button>
  </>}>
    <Panel className="link-row"><span className="icon-tile"><Icon size={25} /></span><div className="grow"><p className="caption">가구류</p><h2>{item.title}</h2></div><strong className="accent">{money(item.fee)}~</strong></Panel>
    {feeItem === 'desk' && <section className="stack compact"><h3>규격 예시 미리보기</h3><div className="category-grid"><Panel className="photo-panel"><Photo src={deskSize} alt="1인용 일반 책상" /><p className="caption">120cm 이하 단품</p></Panel><Panel className="photo-panel"><Photo src={deskPhoto} alt="서랍형 책상 예시" /><p className="caption">서랍 1~2개 포함</p></Panel></div></section>}
    <section className="stack compact">
      <h3>세부 규격 선택</h3>
      {item.sizes.map(([name, description, price], i) => <button key={name} type="button" className={'panel choice ' + (selected === i ? 'selected' : '')} aria-pressed={selected === i} onClick={() => setSelected(i)}><span className="radio-mark">{selected === i && <Check size={13} />}</span><span className="grow"><strong>{name}</strong><small>{description}</small></span><strong>{money(price)}</strong></button>)}
    </section>
    {feeItem === 'desk' && <Notice>강화유리 상판과 의자를 함께 배출하는 경우 별도 규격을 확인해 주세요.</Notice>}
  </Shell>
}

export function History({ nav, records, openRecord }) {
  const [filter, setFilter] = useState('all')
  const isPending = (record) => record.status !== 'completed'
  const choices = [['all', '전체', records.length], ['pending', '진행 중', records.filter(isPending).length], ['completed', '완료', records.filter((r) => !isPending(r)).length]]
  const visible = records.filter((record) => filter === 'all' || (filter === 'pending' ? isPending(record) : !isPending(record)))
  return <Shell {...nav} title="배출 내역">
    <div className="chips filters" aria-label="내역 필터">{choices.map(([value, label, count]) => <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>{label} {count}</button>)}</div>
    {visible.map((record) => <button className="panel record-card" key={record.id || record.code} type="button" onClick={() => openRecord(record)}>
      <div className="spread caption"><span className={isPending(record) ? 'accent' : ''}>{record.status === 'in_progress' ? '이어서 진행' : isPending(record) ? '수거 대기' : '수거 완료'}{record.sample && ' · 예시'}</span><time dateTime={record.date}>{formatDate(record.date)}</time></div>
      <div className="spread"><strong>{itemTitle(record)}</strong><strong>{money(feeOf(record))}</strong></div>
    </button>)}
    {!visible.length && <Panel><p className="muted">표시할 신청이 없어요.</p></Panel>}
  </Shell>
}

function saveCertificate(record, notify) {
  const canvas = document.createElement('canvas')
  canvas.width = 960
  canvas.height = 560
  const context = canvas.getContext('2d')
  context.fillStyle = '#fff9ef'
  context.fillRect(0, 0, 960, 560)
  context.fillStyle = '#1d1b16'
  context.font = 'bold 42px sans-serif'
  context.fillText('ByeBulky 시연용 배출증', 68, 95)
  context.fillStyle = '#ad321f'
  context.font = 'bold 62px sans-serif'
  context.fillText(record.code, 68, 230)
  context.fillStyle = '#1d1b16'
  context.font = '34px sans-serif'
  context.fillText(itemTitle(record) + ' ' + record.quantity + '개', 68, 320)
  context.fillText('실제 배출에 사용할 수 없는 예시입니다.', 68, 465)
  canvas.toBlob(async (blob) => {
    if (!blob) { notify('배출증 이미지를 만들 수 없어요.'); return }
    const file = new File([blob], record.code + '.png', { type: 'image/png' })
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }) } catch (error) { if (error.name !== 'AbortError') notify('이미지를 공유할 수 없어요.') }
      return
    }
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = file.name
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  })
}

export function RecordDetail({ nav, record, completed, copy, notify }) {
  return <Shell {...nav} title={completed ? '배출 완료 영수증' : '배출 내역 상세'} toolbar={<IconButton icon={Share2} label="배출번호 공유" onClick={() => copy(record.code)} />} actions={completed ? <Button onClick={() => nav.go('home')}>홈으로 돌아가기</Button> : <Button icon={Download} onClick={() => saveCertificate(record, notify)}>배출증 이미지 저장</Button>}>
    {completed ? <>
      <Panel className="status-panel"><CircleCheck size={25} /><div><p className="accent caption">수거 완료 · 예시</p><h2>수거가 정상적으로 완료되었습니다</h2><p className="caption">{formatDate(record.date)}</p></div></Panel>
      <Panel className="photo-panel"><h3>현장 수거 사진</h3><Photo src={collection} alt="시연용 수거 장소 사진" /><p className="caption">시연용 수거 완료 사진입니다.</p></Panel>
    </> : <Panel>
      <p className="accent caption">수거 대기 중</p>
      <div className="code-line spread tone-card"><div><p className="caption">시연용 배출번호</p><strong>{record.code}</strong></div><Button tone="secondary" icon={Copy} onClick={() => copy(record.code)}>번호 복사</Button></div>
      <p className="caption">이 번호를 종이에 적어 배출 품목에 붙이는 예시입니다.</p>
    </Panel>}
    <Panel>
      <h3>{completed ? '납부영수증 · 시연용' : '신청 내역'}</h3>
      {!completed && <div className="media-row item-thumb"><Photo src={record.item === 'chair' ? chairPhoto : deskPhoto} alt="신청 품목 예시 사진" /><strong>{itemTitle(record)} {record.quantity}개</strong></div>}
      <Rows rows={[[ '배출번호', record.code ], ['배출일', formatDate(record.date)], ['배출 주소', record.address + ' ' + record.place], ['수수료', money(feeOf(record))], ['연락처', record.phone]]} />
    </Panel>
  </Shell>
}
