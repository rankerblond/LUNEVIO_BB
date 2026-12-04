import { useState } from 'react'
import { BellRing, Check, ChevronRight, CircleHelp, Info, MapPin, MessageSquare, Pencil, Plus, ShieldCheck, Trash2, Truck, UserRound } from 'lucide-react'
import { Button, IconButton, Modal, Notice, Panel, Shell } from './ui'

function SettingRow({ icon: Icon, title, subtitle, action, children }) {
  const content = <><Icon size={19} aria-hidden="true" /><span className="grow"><strong>{title}</strong><small>{subtitle}</small></span>{children || (action && <ChevronRight size={16} />)}</>
  return action ? <button className="setting-row" type="button" onClick={action}>{content}</button> : <div className="setting-row">{content}</div>
}

export function Profile({ nav, settings, updateSettings, notify }) {
  const [edit, setEdit] = useState(false)
  const [name, setName] = useState(settings.name)
  const address = settings.addresses.find(({ id }) => id === settings.addressId)
  return <Shell {...nav} title="내 정보">
    <Panel className="media-row">
      <span className="icon-tile"><UserRound size={23} /></span><div className="grow"><h2>{settings.name} 님</h2><p className="muted">{settings.phone}</p></div><IconButton icon={Pencil} label="이름 수정" onClick={() => { setName(settings.name); setEdit(true) }} />
    </Panel>
    <section className="stack compact"><h3>배출 및 알림 설정</h3><Panel className="flush">
      <SettingRow icon={MessageSquare} title="알림톡 수신 연락처" subtitle={settings.phone} action={() => nav.go('notifications')} />
      <SettingRow icon={MapPin} title="기본 배출 주소" subtitle={address?.address || '등록된 주소 없음'} action={() => nav.go('saved-addresses')} />
      <SettingRow icon={BellRing} title="카카오 알림톡 안내" subtitle="신청 접수 및 수거 진행 안내"><input className="switch" type="checkbox" role="switch" aria-label="카카오 알림톡 안내" checked={settings.kakao} onChange={(event) => updateSettings({ kakao: event.target.checked })} /></SettingRow>
    </Panel></section>
    <section className="stack compact"><h3>고객지원 및 지자체 안내</h3><Panel className="flush">
      <SettingRow icon={Truck} title="관할 수거업체" subtitle="수거 가능 품목과 문의 안내" action={() => nav.go('special-item')} />
      <SettingRow icon={ShieldCheck} title="아산시 대형폐기물 기준" subtitle="수수료 부과 기준 및 배출 규정" action={() => nav.go('fees')} />
      <SettingRow icon={CircleHelp} title="자주 묻는 질문" subtitle="촬영과 품목 선택 방법" action={() => nav.go('camera-permission')} />
      <SettingRow icon={Info} title="앱 버전 정보" subtitle="ByeBulky 시연" />
    </Panel></section>
    {edit && <Modal title="이름 수정" onClose={() => setEdit(false)}>
      <label className="field-title" htmlFor="profile-name">이름</label><input id="profile-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={25} />
      <Button disabled={!name.trim()} onClick={() => { updateSettings({ name: name.trim() }); setEdit(false); notify('이름을 저장했어요.') }}>저장</Button>
    </Modal>}
  </Shell>
}

export function Notifications({ nav, settings, updateSettings, notify }) {
  const [phone, setPhone] = useState(settings.phone)
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [verified, setVerified] = useState(false)
  const [kakao, setKakao] = useState(settings.kakao)
  const [sms, setSms] = useState(settings.sms)
  const valid = /^01[016789]-?\d{3,4}-?\d{4}$/.test(phone.trim())
  const canSave = valid && (phone === settings.phone || verified)
  return <Shell {...nav} title="연락처 수정" actions={<Button disabled={!canSave} onClick={() => { updateSettings({ phone: phone.trim(), kakao, sms }); notify('알림 설정을 저장했어요.'); nav.go('profile') }}>저장하기</Button>}>
    <Panel>
      <label className="field-title" htmlFor="phone">휴대폰 번호 <b>*</b></label>
      <div className="field-row"><input id="phone" type="tel" value={phone} onChange={(event) => { setPhone(event.target.value); setVerified(false); setSent(false); setCode('') }} maxLength={13} /><Button tone="secondary" disabled={!valid} onClick={() => { setSent(true); setCode(''); setVerified(false) }}>{sent ? '인증번호 재전송' : '인증번호 받기'}</Button></div>
      <label className="field-title spaced" htmlFor="verification">인증번호 6자리</label>
      <div className="field-row"><input id="verification" value={code} inputMode="numeric" maxLength={6} disabled={!sent} onChange={(event) => { setCode(event.target.value); setVerified(false) }} /><Button tone="secondary" icon={verified ? Check : undefined} disabled={!sent || code.length !== 6} onClick={() => { setVerified(code === '849201'); if (code !== '849201') notify('시연용 인증번호를 확인해 주세요.') }}>{verified ? '인증 완료' : '인증 확인'}</Button></div>
      {sent && <p className="caption">시연용 인증번호는 849201입니다.</p>}
    </Panel>
    <Panel className="stack compact"><h3>알림톡 수신 동의</h3><label className="checkbox tone-card"><input type="checkbox" checked={kakao} onChange={(event) => setKakao(event.target.checked)} /> 카카오톡 알림톡 우선 수신</label><label className="checkbox tone-card"><input type="checkbox" checked={sms} onChange={(event) => setSms(event.target.checked)} /> 카카오톡 미설치 시 SMS 수신</label></Panel>
  </Shell>
}

export function SavedAddresses({ nav, settings, updateSettings, notify }) {
  const [addresses, setAddresses] = useState(settings.addresses)
  const [selected, setSelected] = useState(settings.addressId)
  const [editor, setEditor] = useState(null)
  const [remove, setRemove] = useState(null)
  const choose = (id) => setSelected(id)
  function saveAddress(event) {
    event.preventDefault()
    const address = { ...editor, label: editor.label.trim(), address: editor.address.trim(), place: editor.place.trim() }
    if (!address.label || !address.address || !address.place) return
    const existing = addresses.some(({ id }) => id === address.id)
    setAddresses(existing ? addresses.map((item) => item.id === address.id ? address : item) : [...addresses, address])
    if (!selected) choose(address.id)
    setEditor(null)
  }
  return <Shell {...nav} title="배출 주소 관리" actions={<Button disabled={!selected} onClick={() => { updateSettings({ addresses, addressId: selected }); notify('기본 배출 주소를 저장했어요.'); nav.go('profile') }}>선택한 주소로 설정</Button>}>
    <div className="spread"><h3>등록된 배출 장소</h3><span className="caption">총 {addresses.length}건</span></div>
    {addresses.map((address) => <Panel key={address.id} className={selected === address.id ? 'selected' : ''}>
      <div className="spread"><span className={'label ' + (selected === address.id ? 'filled' : '')}>{selected === address.id ? '기본 주소 · ' : ''}{address.label}</span>{selected === address.id && <Check size={20} className="accent" />}</div>
      <h3 className="spaced">{address.address}</h3><p className="tone-card caption"><MapPin size={16} /> {address.place}</p>
      <div className="address-actions">
        {selected !== address.id && <Button tone="secondary" onClick={() => choose(address.id)}>기본 주소로 설정</Button>}
        <Button tone="plain" icon={Pencil} onClick={() => setEditor(address)}>수정</Button>
        {addresses.length > 1 && <Button tone="plain" icon={Trash2} onClick={() => setRemove(address)}>삭제</Button>}
      </div>
    </Panel>)}
    <Button tone="secondary" icon={Plus} disabled={addresses.length >= 5} onClick={() => setEditor({ id: crypto.randomUUID(), label: '', address: '', place: '' })}>새 주소 추가</Button>
    <Notice>아산시 관할 배출 장소를 등록할 수 있어요.</Notice>
    {editor && <Modal title="배출 주소 입력" onClose={() => setEditor(null)}>
      <form className="stack" onSubmit={saveAddress}>{[['label', '주소 별칭'], ['address', '배출 주소'], ['place', '상세 장소']].map(([key, label]) => <label className="stack compact" key={key}>{label}<input value={editor[key]} onChange={(event) => setEditor({ ...editor, [key]: event.target.value })} required maxLength={100} /></label>)}<Button type="submit">주소 저장</Button></form>
    </Modal>}
    {remove && <Modal title="배출 주소를 삭제할까요?" onClose={() => setRemove(null)}>
      <p className="muted">{remove.address}</p>
      <Button onClick={() => {
        const next = addresses.filter(({ id }) => id !== remove.id)
        setAddresses(next)
        if (selected === remove.id) choose(next[0]?.id)
        setRemove(null)
      }}>삭제</Button>
    </Modal>}
  </Shell>
}
