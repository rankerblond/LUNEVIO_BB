# ByeBulky React 프론트엔드

`npm run dev`로 화면을 띄웁니다. 특정 화면은 주소에 `?screen=application-review`처럼 화면 이름을 붙여 확인할 수 있습니다. 예시 입력으로 열리며, 통화 대기 화면은 바로가기에서 자동으로 넘어가지 않습니다.

| 디자인 | 화면 이름 |
| --- | --- |
| 01~04 | `home`, `camera`, `photo-preview`, `item-confirmation` |
| 06, 08, 09 | `item-selection`, `disposal-details`, `application-review` |
| 10~13, 25 | `simulated-call`, `call-result`, `payment-check`, `permit`, `registration-check` |
| 14~18 | `fees`, `fee-details`, `history`, `pending-disposal`, `completed-disposal` |
| 19~24 | `profile`, `notifications`, `saved-addresses`, `camera-permission`, `recognition-failed`, `special-item` |

- [App.jsx](../src/App.jsx)에 화면 전환과 신청 상태를 모았습니다. 화면 컴포넌트는 [촬영·품목](../src/capture.jsx), [신청·납부](../src/application.jsx), [수수료·내역](../src/explore.jsx), [내 정보](../src/profile.jsx)로 나뉩니다.
- [ui.jsx](../src/ui.jsx)와 [styles.css](../src/styles.css)는 공통 버튼, 상하단 탐색, 카드, 폼과 색상을 관리합니다.
- [demo-service.js](../src/demo-service.js)는 시연용 응답과 기기 내 기록을 관리합니다.

## 백엔드 연동 지점

| 기능 | 현재 호출 | 연결 시 필요한 데이터 |
| --- | --- | --- |
| 품목 추천 | `matchDemoPhoto(file)`로 등록 사진 원본 대조 | 향후 서버 연동 시 사진 파일을 업로드하고 `chair`, `desk`, `drawer` 중 추천 품목을 받습니다. 현재 사진은 화면 미리보기용 JPEG 데이터 URL입니다. |
| 신청 | `demoService.submitApplication(draft)` | 품목, 규격명, 수량, 배출 주소, 상세 장소, 배출일, 연락처를 전달하고 접수 ID와 상태를 받습니다. 배출일은 `YYYY-MM-DD`입니다. 실제 수수료는 서버에서 결정해야 합니다. |
| 통화 및 납부 상태 | 신청 화면의 시연 타이머와 버튼 | 접수 ID로 상태와 확정 금액을 조회합니다. |
| 배출번호 | `demoService.issuePermit(application)` | 접수 ID로 공식 발급 여부와 번호를 확인합니다. |
| 내역·설정 | `readDemoState`, `saveDemoState` | 신청 내역, 연락처, 주소, 알림 설정을 조회하고 저장합니다. |

현재 시연에서는 실제 API를 호출하지 않습니다. 등록 사진 대조, 모의 접수·납부·발급, 진행 상태와 내역 저장을 기기에서 처리합니다. 기기 내 기록에는 사진을 포함하지 않습니다. [시연 흐름과 사진 원본 안내](fronted.md)
