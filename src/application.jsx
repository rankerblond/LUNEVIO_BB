import { useEffect, useState } from 'react'
import { CalendarDays, CircleAlert, Copy, MapPin, RefreshCw } from 'lucide-react'
import { Button, Notice, Panel, Rows, Shell, Steps } from './ui'
import { feeOf, formatDate, itemTitle, seoulDate, money } from './demo-service'

const quickPlaces = ['1동 공동현관 옆', '아파트 분리수거장 옆', '빌라 주차장 진입로']
const quickDates = ['1일 뒤', '2일 뒤', '3일 뒤']
const itemLine = (entry) => itemTitle(entry) + ' ' + entry.quantity + '개'
const dateLine = (entry) => formatDate(entry.date) + ' 저녁'

export function DisposalDetails({ nav, draft, update }) {
  const formId = 'disposal-form'
  return <Shell {...nav} title="배출 정보 입력" actions={<Button type="submit" form={formId}>신청 내용 확인하기</Button>}>
    <Steps active={1} />
    <form id={formId} className="stack" onSubmit={(event) => { event.preventDefault(); nav.go('application-review') }}>
      <Panel>
        <label className="field-title" htmlFor="address">배출 주소 <b>*</b></label>
        <div className="input-with-icon"><MapPin size={17} /><input id="address" value={draft.address} onChange={(event) => update({ address: event.target.value })} required pattern={'.*\\S.*'} maxLength={100} /></div>
        <p className="caption">아산시 관할 주소를 입력해 주세요.</p>
      </Panel>
      <Panel>
        <label className="field-title" htmlFor="place">상세 장소 <b>*</b></label>
        <input id="place" value={draft.place} onChange={(event) => update({ place: event.target.value })} required pattern={'.*\\S.*'} maxLength={100} />
        <div className="chips">{quickPlaces.map((place) => <button type="button" key={place} aria-pressed={draft.place === place} onClick={() => update({ place })}>{place}</button>)}</div>
        <p className="caption">수거 차량이 직접 접근 가능한 장소를 입력해 주세요.</p>
      </Panel>
      <Panel>
        <label className="field-title" htmlFor="disposal-date">희망 배출일 <b>*</b></label>
        <div className="input-with-icon"><CalendarDays size={17} /><input id="disposal-date" type="date" value={draft.date} min={seoulDate(1)} required onChange={(event) => update({ date: event.target.value })} /></div>
        <div className="date-options">{quickDates.map((label, index) => {
          const day = seoulDate(index + 1)
          return <button type="button" key={label} aria-pressed={draft.date === day} onClick={() => update({ date: day })}>{label}<strong>{formatDate(day, { month: 'numeric', day: 'numeric' })} 저녁</strong></button>
        })}</div>
        <p className="caption">배출일 저녁에 지정 장소에 내놓아 주세요.</p>
      </Panel>
    </form>
  </Shell>
}

export function ApplicationReview({ nav, draft, submit, busy }) {
  const [agent, setAgent] = useState(false)
  const [notice, setNotice] = useState(false)
  const details = [['품목 및 수량', itemLine(draft), 'item-selection'], ['배출 주소', draft.address, 'disposal-details'], ['상세 장소', draft.place, 'disposal-details'], ['희망 배출일', dateLine(draft), 'disposal-details']]
  return <Shell {...nav} title="신청 내용 확인" actions={<><Button onClick={submit} disabled={!agent || !notice || busy}>{busy ? '신청 중…' : '신청하기'}</Button><p className="center caption">시연용 화면에서 접수와 납부를 체험할 수 있어요.</p></>}>
    <Steps active={2} />
    <p className="muted">입력하신 배출 내역을 확인해 주세요. 수정이 필요한 항목은 오른쪽 버튼을 눌러 변경할 수 있습니다.</p>
    <Panel>
      <h3>배출 신청서</h3>
      <dl className="review-list">{details.map(([label, value, target]) => <div key={label}><div><dt>{label}</dt><dd>{value}</dd></div><button type="button" className="text-link" aria-label={label + ' 수정'} onClick={() => nav.go(target)}>수정</button></div>)}</dl>
      <div className="spread fee-line"><div><strong>예상 수수료</strong><p className="caption">시연용 기준</p></div><strong>{money(feeOf(draft))}</strong></div>
    </Panel>
    <Panel className="stack compact">
      <label className="checkbox"><input type="checkbox" checked={agent} onChange={(event) => setAgent(event.target.checked)} /> [필수] 관할 수거업체 접수 동의</label>
      <label className="checkbox"><input type="checkbox" checked={notice} onChange={(event) => setNotice(event.target.checked)} /> [필수] 알림톡 안내 수신 동의</label>
    </Panel>
  </Shell>
}

export function SimulatedCall({ nav, entry }) {
  useEffect(() => {
    if (nav.preview) return
    const timer = setTimeout(() => nav.replace('call-result'), 3500)
    return () => clearTimeout(timer)
  }, [nav.preview, nav.replace])
  return <Shell {...nav} demo title="대형폐기물 배출 신청" actions={<><Button onClick={() => nav.replace('call-result')}>협의 결과 확인하기</Button><Button tone="secondary" onClick={() => nav.go('home')}>홈으로 이동</Button></>}>
    <section className="intro"><p className="accent">접수 확인 진행 중</p><h2>수거업체에 확인하고 있어요</h2><p>품목과 배출 장소를 바탕으로 수거 가능 여부를 확인하는 단계입니다.</p></section>
    <Panel><Rows rows={[[ '담당 수거업체', '아산환경 수거접수처' ]]} /><Notice icon={CircleAlert}>시연에서는 실제 전화나 알림이 발송되지 않습니다.</Notice></Panel>
    <Panel><h3>신청 내역 요약</h3><Rows rows={[[ '신청 품목', itemLine(entry) ], [ '배출 지정 장소', entry.address + ' ' + entry.place ]]} /></Panel>
  </Shell>
}

export function CallResult({ nav, entry }) {
  return <Shell {...nav} demo title="수수료 납부 안내" actions={<Button onClick={() => nav.go('payment-check')}>모의 납부 완료했어요</Button>}>
    <Steps active={3} />
    <Panel><div className="spread"><h3>확정 배출 수수료</h3><strong className="fee-large">{money(feeOf(entry))}</strong></div><p className="caption">수거업체가 수수료를 안내하는 시연 화면이에요.</p></Panel>
    <Panel><h3>수거업체 협의 결과</h3><Rows rows={[[ '담당 업체', '아산환경' ], [ '배출 품목', itemLine(entry) ], [ '희망 배출일', dateLine(entry) ]]} /></Panel>
    <Panel><h3>납부 안내</h3><Rows rows={[[ '납부 금액', money(feeOf(entry)) ], [ '가상계좌', '시연용 · 입금 불가' ]]} /><p className="caption">아래 버튼을 눌러 납부 확인 단계로 진행해 주세요.</p></Panel>
  </Shell>
}

export function PaymentCheck({ nav, entry }) {
  return <Shell {...nav} demo title="아산시 대형폐기물" actions={<Button icon={RefreshCw} onClick={() => nav.go('registration-check')}>배출번호 확인하기</Button>}>
    <Steps active={3} />
    <Panel className="center vertical-room"><span className="icon-tile"><RefreshCw size={24} /></span><h2>입금을 확인하고 있어요</h2><p className="muted">모의 납부 결과를 확인하면 배출번호를 발급합니다.</p></Panel>
    <Panel><h3>접수 내역</h3><Rows rows={[[ '신청 품목', itemLine(entry) ], ['납부 금액', money(feeOf(entry))], ['진행 상태', '모의 입금 확인 중']]} /></Panel>
  </Shell>
}

export function RegistrationCheck({ nav, entry, finish, busy }) {
  return <Shell {...nav} demo title="아산시 대형폐기물 배출" actions={<>
    <Button icon={RefreshCw} onClick={finish} disabled={busy}>다시 조회하기</Button>
    <Button tone="secondary" onClick={() => nav.go('home')}>홈으로 이동</Button>
  </>}>
    <Panel className="status-panel"><RefreshCw size={22} /><div><h2>접수 여부를 확인하고 있어요</h2><p className="muted">시연 접수 상태를 확인해 주세요.</p></div></Panel>
    <Panel><h3>접수 상세 내역</h3><Rows rows={[[ '임시 접수번호', entry.id || 'TMP-예시' ], [ '신청 품목', itemLine(entry) ], [ '관할 행정구역', '충남 아산시' ]]} /></Panel>
  </Shell>
}

export function Permit({ nav, record, copy }) {
  return <Shell {...nav} demo title="아산시 대형폐기물 배출 안내" actions={<Button onClick={() => nav.go('home')}>홈으로 돌아가기</Button>}>
    <section className="intro"><p>신고 및 수수료 납부 완료</p><h2>배출번호가 발급되었습니다</h2></section>
    <Panel>
      <p className="caption">시연용 배출번호</p>
      <div className="spread code-line"><strong>{record.code}</strong><Button tone="secondary" icon={Copy} onClick={() => copy(record.code)}>번호 복사</Button></div>
      <p className="divider">발급된 번호를 종이에 적어 배출 품목에 붙이는 흐름을 체험할 수 있어요.</p>
    </Panel>
    <Panel><h3>배출 정보</h3><Rows rows={[[ '품목', itemLine(record) ], [ '배출일', dateLine(record) ], [ '장소', record.address + ' ' + record.place ]]} /></Panel>
  </Shell>
}
