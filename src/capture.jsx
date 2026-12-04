import { useState } from 'react'
import { Armchair, Camera, Check, ChevronRight, CircleAlert, Grid3X3, Images, List, MapPin, Phone, Table2, Archive, X } from 'lucide-react'
import { Button, CameraAction, IconButton, Modal, Notice, Panel, Photo, Rows, Shell, Steps } from './ui'
import { items, itemTitle, money, formatDate } from './demo-service'
import { demoPhotos } from './demo-photos'
import deskDetail from './assets/desk-detail.jpg'
import unrecognized from './assets/unrecognized.jpg'
import special from './assets/special.jpg'

const deskPhoto = demoPhotos.desk

export const itemIcons = { chair: Armchair, desk: Table2, drawer: Archive }

export function Home({ nav, activeRecord, choosePhoto, start, openRecord }) {
  return <Shell {...nav} title="ByeBulky">
    <section className="intro home-intro">
      <h2>대형폐기물 배출 신청</h2>
      <p>버릴 물건의 사진을 찍거나 품목을 직접 선택하세요.</p>
    </section>
    <div className="stack home-actions">
      <CameraAction onClick={() => start('camera')} />
      <Button icon={List} tone="secondary" onClick={() => start('item-selection')}>품목 직접 선택</Button>
      <Button icon={Images} tone="plain" onClick={() => choosePhoto('gallery', true)}>앨범에서 선택</Button>
    </div>
    <section className="section">
      <h3>진행 중인 신청</h3>
      {activeRecord ? <button type="button" className="panel record-card" onClick={() => openRecord(activeRecord)}>
        <div className="spread"><strong>{itemTitle(activeRecord)} {activeRecord.quantity}개</strong><span>{activeRecord.status === 'in_progress' ? '이어서 진행' : activeRecord.sample ? '수거 대기 · 예시' : '수거 대기'} <ChevronRight size={15} /></span></div>
        <div className="spread record-meta"><span>수거 예정일</span><time dateTime={activeRecord.date}>{formatDate(activeRecord.date)}</time></div>
      </button> : <Panel><p className="muted">진행 중인 신청이 없어요.</p></Panel>}
    </section>
  </Shell>
}

export function CameraScreen({ nav, choosePhoto, loadExample }) {
  const [grid, setGrid] = useState(true)
  const [showExamples, setShowExamples] = useState(false)
  return <Shell {...nav} title="사진 찍기" toolbar={<IconButton icon={X} label="촬영 닫기" onClick={() => nav.go('home')} />}>
    <Panel className="camera-directions">
      <div><strong>배출할 물품 전체가 보이게 촬영해 주세요</strong><p>밝은 곳에서 정면으로 찍으면 품목 확인이 쉬워요.</p></div>
      <IconButton icon={Grid3X3} label="격자 표시" aria-pressed={grid} onClick={() => setGrid(!grid)} />
    </Panel>
    <div className="viewfinder"><Photo src={deskPhoto} alt="촬영 구도를 보여주는 책상 예시" />{grid && <div className="camera-grid" aria-hidden="true" />}<span className="label">촬영 예시</span></div>
    <div className="camera-controls">
      <Button icon={List} tone="secondary" onClick={() => nav.go('item-selection')}>품목 직접 선택</Button>
      <button type="button" className="shutter" aria-label="사진 촬영" onClick={() => choosePhoto('camera')}><Camera size={26} aria-hidden="true" /></button>
      <Button icon={Images} tone="secondary" onClick={() => choosePhoto('gallery')}>앨범에서 선택</Button>
    </div>
    <Button tone="plain" onClick={() => setShowExamples(true)}>예시 사진으로 체험</Button>
    {showExamples && <Modal title="예시 사진 선택" onClose={() => setShowExamples(false)}>
      {Object.entries(demoPhotos).map(([key, photo]) => <button key={key} type="button" className="panel link-row media-row" onClick={() => {
        setShowExamples(false)
        loadExample(key)
      }}><Photo src={photo} alt="" /><strong>{items[key].name} 예시 사진</strong><ChevronRight size={16} className="example-arrow" /></button>)}
    </Modal>}
  </Shell>
}

export function PhotoPreview({ nav, draft, classify }) {
  return <Shell {...nav} title="촬영한 사진 확인" actions={<>
    <Button onClick={classify}>이 사진 사용하기</Button>
    <Button tone="secondary" onClick={() => nav.go('camera')}>다시 찍기</Button>
  </>}>
    <p className="intro-line">이 사진으로 품목을 확인할까요?</p>
    <Panel className="photo-panel"><Photo src={draft.photo || deskPhoto} alt="선택한 가구 사진" /></Panel>
  </Shell>
}

export function ItemConfirmation({ nav, draft, selectItem }) {
  const [showChoices, setShowChoices] = useState(false)
  const key = draft.item || 'desk'
  const item = items[key]
  return <Shell {...nav} title="품목 확인" actions={<>
    <Button onClick={() => selectItem(key, 'disposal-details')}>{item.name} 맞아요</Button>
    <Button tone="secondary" onClick={() => setShowChoices(true)}>다른 품목 선택</Button>
  </>}>
    <Steps active={0} />
    <Panel className="center photo-panel"><Photo src={draft.photo || deskDetail} alt="품목 확인용 사진" /><h2>{item.name === '책상' ? '책상으로 보입니다. 맞나요?' : '추천 품목은 ' + item.name + '입니다. 맞나요?'}</h2><p className="muted">등록된 시연 사진의 품목이에요.</p></Panel>
    <Panel><Rows rows={[[ '품목', item.name ], [ '예상 수수료', money(item.fee) + ' ~ ' + money(item.max) ]]} /><p className="caption">규격에 따라 수수료가 달라질 수 있습니다.</p></Panel>
    {showChoices && <Modal title="다른 품목 선택" onClose={() => setShowChoices(false)}>
      <Button icon={List} tone="secondary" onClick={() => nav.go('item-selection')}>품목 목록에서 직접 선택</Button>
      <Button icon={Camera} tone="secondary" onClick={() => nav.go('camera')}>사진 다시 촬영하기</Button>
    </Modal>}
  </Shell>
}

export function ItemSelection({ nav, draft, selectItem, update }) {
  return <Shell {...nav} title="품목 직접 선택" help={() => nav.go('fees')} actions={<>
    {draft.item && <div className="spread caption"><span>선택된 품목</span><strong className="accent">{items[draft.item].title} · {money(draft.unitFee)}~</strong></div>}
    <Button disabled={!draft.item} onClick={() => nav.go('disposal-details')}>선택한 품목으로 계속하기</Button>
  </>}>
    <Steps active={0} />
    <section className="intro"><h2>배출하실 가구 품목을 선택해주세요</h2><p>아산시 시범 서비스에서 지원하는 품목이에요.</p></section>
    <div className="stack" role="group" aria-label="지원 가구 품목">
      {Object.entries(items).map(([key, item]) => {
        const Icon = itemIcons[key]
        return <button type="button" key={key} className={'panel choice ' + (draft.item === key ? 'selected' : '')} aria-pressed={draft.item === key} onClick={() => selectItem(key)}>
          <span className="icon-tile"><Icon size={22} /></span><span className="grow"><strong>{item.title}</strong><small>{item.description}</small></span><span className="choice-price">{money(item.fee)}~</span><span className="radio-mark">{draft.item === key && <Check size={13} />}</span>
        </button>
      })}
    </div>
    {draft.item && <Panel className="spread"><label htmlFor="quantity"><strong>배출 수량</strong></label><input className="quantity" id="quantity" type="number" min="1" max="10" value={draft.quantity} onChange={(event) => update({ quantity: Math.max(1, Math.min(10, Number(event.target.value) || 1)) })} /></Panel>}
    <Notice icon={CircleAlert}>기본 수수료는 규격에 따라 달라질 수 있어요. <button className="text-link" type="button" onClick={() => nav.go('fees')}>수수료 조회</button></Notice>
  </Shell>
}

export function CameraPermission({ nav, choosePhoto }) {
  return <Shell {...nav} title="카메라 권한 안내" actions={<><Button icon={Camera} onClick={() => choosePhoto('camera')}>카메라로 촬영하기</Button><Button tone="plain" onClick={() => nav.go('item-selection')}>품목 직접 선택하기</Button></>}>
    <Panel className="center vertical-room"><span className="icon-tile"><Camera size={25} /></span><h2>카메라 권한 안내</h2><p className="muted">사진으로 품목을 확인하려면 카메라가 필요해요.</p></Panel>
    <Panel><h3>권한 허용 방법</h3><ol className="instruction-list"><li>아래 촬영하기 버튼을 누릅니다.</li><li>기기에 권한 안내가 표시되면 카메라 사용을 허용합니다.</li><li>촬영이 어려우면 품목을 직접 선택할 수 있습니다.</li></ol></Panel>
  </Shell>
}

export function RecognitionFailed({ nav, draft }) {
  return <Shell {...nav} title="대형폐기물 배출 신청" actions={<><Button icon={Camera} onClick={() => nav.go('camera')}>다시 찍기</Button><Button icon={List} tone="secondary" onClick={() => nav.go('item-selection')}>품목 직접 선택하기</Button></>}>
    <Panel><h2>사진 인식 실패</h2><p className="muted">등록된 시연 사진을 선택하거나 품목을 직접 선택해 주세요.</p></Panel>
    <Panel className="photo-panel"><Photo src={draft.photo || unrecognized} alt="인식에 실패한 가구 사진" /><p className="caption">선택한 파일과 일치하는 시연 사진이 없어요.</p></Panel>
    <Notice>앨범에서는 팀에서 준비한 원본 사진을 선택해 주세요. 예시 사진은 촬영 화면에서 바로 고를 수 있어요.</Notice>
  </Shell>
}

export function SpecialItem({ nav, start, notify }) {
  return <Shell {...nav} title="아산시 대형폐기물 배출" actions={<><Button onClick={() => start('disposal-details', { item: 'desk', title: '대리석 원형 식탁', unitFee: 7000 })}>전화 문의 요청하기</Button><Button tone="secondary" icon={Phone} onClick={() => notify('시연 중에는 수거업체에 전화하지 않아요.')}>수거업체 직접 문의 안내</Button></>}>
    <section className="intro"><h2>수거업체 확인 필요</h2><p>특수 규격 가구의 수거 가능 여부와 수수료는 관할 업체 확인 후 결정됩니다.</p></section>
    <Panel className="media-row"><Photo src={special} alt="특수 규격 원형 식탁 예시" /><div><h3>대리석 원형 식탁</h3><p className="caption">상판 분리 불가 추정 · 120cm 이상</p><p className="caption"><MapPin size={14} /> 충남 아산시 배방읍</p></div></Panel>
    <Panel><h3>관할 수거업체 안내</h3><Rows rows={[[ '담당 업체', '아산환경' ], [ '문의 경로', '아산시 대형폐기물 안내' ]]} /></Panel>
  </Shell>
}
