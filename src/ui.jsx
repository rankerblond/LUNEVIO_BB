import { useEffect, useRef } from 'react'
import { Bell, Calculator, Camera, ChevronLeft, CircleHelp, ClipboardList, House, UserRound } from 'lucide-react'

export function Button({ icon: Icon, tone = 'primary', children, ...props }) {
  return <button type="button" className={'button ' + tone} {...props}>{Icon && <Icon size={19} aria-hidden="true" />}{children}</button>
}

export function IconButton({ icon: Icon, label, ...props }) {
  return <button type="button" className="icon-button" aria-label={label} title={label} {...props}><Icon size={21} aria-hidden="true" /></button>
}

const tabs = [ ['home', '홈', House], ['fees', '수수료 조회', Calculator], ['history', '배출 내역', ClipboardList], ['profile', '내 정보', UserRound] ]

export function Shell({ route, title, back, go, demo, help, toolbar, children, actions }) {
  const isTab = tabs.some(([tab]) => tab === route)
  return <div className="shell">
    <header className="topbar">
      {!isTab && <IconButton icon={ChevronLeft} label="뒤로" onClick={back} />}
      <h1>{route === 'home' ? <>ByeBulky <small>아산시</small></> : title}</h1>
      {demo && <span className="label">시연용</span>}
      {toolbar || (isTab ? <IconButton icon={Bell} label="알림 설정" onClick={() => go('notifications')} /> : help && <IconButton icon={CircleHelp} label="도움말" onClick={help} />)}
    </header>
    <main className="content" id="main-content">{children}</main>
    {actions && <footer className="action-bar">{actions}</footer>}
    {isTab && <nav className="tabs" aria-label="주 메뉴">{tabs.map(([tab, label, Icon]) => <button key={tab} type="button" aria-current={tab === route ? 'page' : undefined} onClick={() => go(tab)}><Icon size={21} aria-hidden="true" />{label}</button>)}</nav>}
  </div>
}

export function Panel({ children, className = '' }) {
  return <section className={'panel ' + className}>{children}</section>
}

export function Rows({ rows }) {
  return <dl className="rows">{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
}

export function Notice({ icon: Icon = CircleHelp, children }) {
  return <aside className="notice"><Icon size={18} aria-hidden="true" /><div>{children}</div></aside>
}

export function Steps({ active }) {
  return <ol className="steps" aria-label="신청 진행 단계">{['품목 확인', '배출 정보', '신청서 확인', '납부·완료'].map((step, index) => <li key={step} className={index <= active ? 'reached' : ''} aria-current={index === active ? 'step' : undefined}><span />{step}</li>)}</ol>
}

export function Modal({ title, onClose, children }) {
  const dialog = useRef(null)
  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])
  return <dialog ref={dialog} onCancel={onClose} onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <div className="modal-content"><h2>{title}</h2>{children}<Button tone="plain" onClick={onClose}>닫기</Button></div>
  </dialog>
}

export function Photo({ src, alt = '배출할 가구 사진', className = '' }) {
  return <img className={'photo ' + className} src={src} alt={alt} />
}

export const CameraAction = ({ onClick }) => <Button icon={Camera} onClick={onClick}>사진 찍기</Button>
