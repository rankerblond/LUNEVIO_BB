"use strict";
const $ = (id) => document.getElementById(id);
const items = { desk: "책상", chair: "의자", dresser: "서랍장", other: "기타 가구" };
const questions = {
  desk: ["바퀴가 있나요?", "상판이 유리인가요?", "서랍장이 붙어 있나요?"],
  chair: ["바퀴가 있나요?", "팔걸이가 있나요?", "등받이가 있나요?"],
  dresser: ["바퀴가 있나요?", "유리 부분이 있나요?"],
  other: ["유리 부분이 있나요?"]
};
const money = new Intl.NumberFormat("ko-KR");
const answers = ["O · 있어요", "X · 없어요", "잘 모르겠어요"];
let state = freshState();
let stream;
let mediaVersion = 0;
let photoUrl;
let isSample = true;

function freshState() {
  return { item: null, candidate: null, question: 0, responses: [], quantity: 1, spec: "", details: {}, phase: "camera", id: null, fee: null, events: [] };
}
function node(tag, text, className) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
}
function button(text, action, style = "primary") {
  const el = node("button", text, "button " + style);
  el.type = "button";
  el.addEventListener("click", action);
  return el;
}
function actions(...buttons) {
  const row = node("div", "", "actions");
  row.append(...buttons);
  $("screen").append(row);
}
function stopCamera() {
  mediaVersion++;
  if (stream) stream.getTracks().forEach((track) => track.stop());
  stream = null;
}
function show(phase, title, text, step) {
  stopCamera();
  state.phase = phase;
  $("screen").replaceChildren();
  $("message").textContent = "";
  const heading = node("h2", title);
  heading.tabIndex = -1;
  const head = node("div", "", "section-head");
  head.append(heading, node("p", text));
  $("screen").append(head);
  document.querySelectorAll(".steps li").forEach((el, index) => {
    if (index === step) el.setAttribute("aria-current", "step");
    else el.removeAttribute("aria-current");
    el.classList.toggle("done", index < step);
  });
  $("summary-item").textContent = state.item ? items[state.item] + " × " + state.quantity : "확인 전";
  $("summary-fee").textContent = state.fee === null ? "통화 후 안내" : money.format(state.fee) + "원 · 시연";
  $("summary-id-row").hidden = !state.id;
  $("summary-id").textContent = state.id || "";
  heading.focus();
}
function photo(src, sample) {
  isSample = sample;
  $("preview").src = src;
  $("preview").alt = sample ? "시연용 원목 의자 사진" : "촬영하거나 선택한 가구 사진";
  $("photo-tag").textContent = sample ? "예시 사진" : "선택한 사진";
}
function clearItem() {
  state.item = null;
  state.candidate = null;
  state.responses = [];
  state.question = 0;
  state.spec = "";
  state.quantity = 1;
}
function choice() {
  stopCamera();
  if (!$("choice-dialog").open) $("choice-dialog").showModal();
}
$("retake").addEventListener("click", () => {
  $("choice-dialog").close();
  clearItem();
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  photoUrl = undefined;
  photo("sample-chair.jpg", true);
  camera();
});
$("manual").addEventListener("click", () => {
  $("choice-dialog").close();
  clearItem();
  manual();
});

function camera() {
  show("camera", "버릴 가구를 촬영해 주세요", "가구 전체가 보이도록 정면 또는 사선에서 찍어주세요.", 0);
  const video = node("video", "", "camera-view");
  video.autoplay = true;
  video.muted = true;
  video.playsInline = true;
  video.hidden = true;
  $("screen").append(video);
  const snap = button("이 장면 촬영", () => {
    if (!video.videoWidth) {
      $("message").textContent = "카메라 화면이 준비될 때까지 기다려 주세요.";
      return;
    }
    const canvas = document.createElement("canvas");
    const ratio = Math.min(1, 1600 / video.videoWidth);
    canvas.width = Math.round(video.videoWidth * ratio);
    canvas.height = Math.round(video.videoHeight * ratio);
    canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
    photo(canvas.toDataURL("image/jpeg", 0.85), false);
    confirmation();
  });
  snap.hidden = true;
  const enable = button("카메라 켜기", async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      $("message").textContent = "이 환경에서는 카메라를 사용할 수 없어요. 사진 선택 또는 직접입력을 이용하세요.";
      choice();
      return;
    }
    enable.disabled = true;
    const version = mediaVersion;
    try {
      const capture = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      if (state.phase !== "camera" || version !== mediaVersion) {
        capture.getTracks().forEach((track) => track.stop());
        return;
      }
      stream = capture;
      video.srcObject = stream;
      video.hidden = false;
      snap.hidden = false;
      await video.play();
    } catch {
      if (version !== mediaVersion || state.phase !== "camera") return;
      stopCamera();
      video.hidden = true;
      snap.hidden = true;
      enable.disabled = false;
      $("message").textContent = "카메라를 열지 못했어요. 권한을 확인하고 재촬영하거나 직접입력해 주세요.";
      choice();
    }
  });
  const file = node("input");
  file.type = "file";
  file.accept = "image/jpeg,image/png,image/webp";
  file.setAttribute("capture", "environment");
  file.id = "photo";
  const upload = node("label", "사진 촬영·선택", "button secondary upload");
  upload.htmlFor = "photo";
  upload.append(file);
  file.addEventListener("cancel", choice);
  file.addEventListener("change", async () => {
    const image = file.files[0];
    if (!image) return choice();
    if (!["image/jpeg", "image/png", "image/webp"].includes(image.type) || image.size > 10 * 1024 * 1024) {
      $("message").textContent = "10MB 이하 JPG, PNG, WebP 사진을 선택해 주세요.";
      file.value = "";
      return;
    }
    const version = mediaVersion;
    const url = URL.createObjectURL(image);
    const check = new Image();
    check.src = url;
    try { await check.decode(); }
    catch {
      URL.revokeObjectURL(url);
      if (state.phase === "camera") $("message").textContent = "사진을 열 수 없어요. 다른 사진을 선택해 주세요.";
      return;
    }
    if (state.phase !== "camera" || version !== mediaVersion) {
      URL.revokeObjectURL(url);
      return;
    }
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    photoUrl = url;
    photo(url, false);
    confirmation();
  });
  const controls = node("div", "", "image-controls");
  controls.append(enable, upload, snap);
  $("screen").append(controls);
  $("screen").append(node("p", "시연에서는 선택한 사진을 의자로 판단한 예시 결과를 보여줍니다. 책상·서랍장 결과도 아래에서 체험할 수 있어요.", "feedback"));
  actions(
    button("의자 예시로 체험", () => { photo("sample-chair.jpg", true); confirmation("chair"); }, "quiet"),
    button("책상 판단 시연", () => confirmation("desk"), "quiet"),
    button("서랍장 판단 시연", () => confirmation("dresser"), "quiet")
  );
}
function confirmation(candidate = "chair") {
  state.candidate = candidate;
  show("confirmation", items[candidate] + (candidate === "chair" ? "가 맞나요?" : "이 맞나요?"), "품목 판단 시연 · 실제 모델 추론 연결 전의 예시 결과입니다.", 0);
  if (isSample && candidate !== "chair") $("screen").append(node("p", "오른쪽 사진은 의자 예시이며, 지금은 " + items[candidate] + " 판단 화면만 시연합니다.", "feedback"));
  actions(button("아니요", choice, "secondary"), button("예", () => choose(candidate)));
}
function manual() {
  show("manual", "버릴 품목을 직접 골라주세요", "선택한 가구에 맞는 질문으로 이어집니다.", 0);
  for (const [key, value] of Object.entries(items)) $("screen").append(button(value, () => choose(key), "secondary item-option"));
}
function choose(item) {
  clearItem();
  state.item = item;
  question();
}
function question() {
  const list = questions[state.item];
  show("question", list[state.question], items[state.item] + " 확인 · " + (state.question + 1) + " / " + list.length, 1);
  if (state.responses[state.question] !== undefined) $("screen").append(node("p", "이전 응답 · " + answers[state.responses[state.question]], "feedback"));
  const options = node("div", "", "question-options");
  answers.forEach((text, answer) => options.append(button(text, () => {
    state.responses[state.question] = answer;
    if (state.question + 1 === list.length) specification();
    else { state.question++; question(); }
  }, answer === 2 ? "quiet" : "secondary")));
  $("screen").append(options);
  actions(button("이전", () => {
    if (state.question > 0) { state.question--; question(); }
    else choice();
  }, "quiet"));
}
function field(label, id, type = "text", value = "", required = true) {
  const wrapper = node("label", label, "field");
  const input = node("input");
  input.id = id;
  input.name = id;
  input.type = type;
  input.value = value;
  input.required = required;
  input.maxLength = 100;
  wrapper.append(input);
  return wrapper;
}
function formSubmit(form, callback) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (form.reportValidity()) callback();
  });
}
function specification() {
  show("spec", "규격과 수량을 알려주세요", "필요한 치수는 직접 확인한 값을 입력해 주세요.", 1);
  const form = node("form");
  const grid = node("div", "", "form-grid");
  const labels = { desk: "책상 너비 (cm)", chair: "의자 종류 (예: 일반의자)", dresser: "서랍 단수", other: "가구 이름·특징" };
  const numeric = ["desk", "dresser"].includes(state.item);
  grid.append(field(labels[state.item], "spec", numeric ? "number" : "text", state.spec, false));
  grid.append(field("수량", "quantity", "number", state.quantity));
  form.append(grid, node("p", "규격을 모르면 비워두세요. 업체에 확인할 항목으로 전달됩니다.", "feedback"));
  $("screen").append(form);
  if (numeric) { $("spec").min = "1"; $("spec").max = state.item === "dresser" ? "100" : "1000"; $("spec").step = state.item === "dresser" ? "1" : "any"; }
  $("quantity").min = "1"; $("quantity").max = "99"; $("quantity").step = "1";
  const next = node("button", "배출 정보 입력", "button primary"); next.type = "submit";
  const row = node("div", "", "actions");
  row.append(button("이전", question, "secondary"), next);
  form.append(row);
  formSubmit(form, () => { state.spec = $("spec").value.trim(); state.quantity = Number($("quantity").value); details(); });
}
function dateAfter(days) {
  const date = new Date(); date.setDate(date.getDate() + days);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}
function details() {
  show("details", "어디에 내놓으시나요?", "시연에는 예시 주소와 연락처를 사용하세요.", 2);
  const form = node("form");
  const grid = node("div", "", "form-grid");
  for (const [key, label, type] of [["address", "배출 주소", "text"], ["place", "상세 배출장소", "text"], ["date", "희망 배출일", "date"], ["phone", "연락처", "tel"]]) grid.append(field(label, key, type, state.details[key] || ""));
  form.append(grid);
  $("screen").append(form);
  $("date").min = dateAfter(0);
  form.append(button("예시 정보 채우기", () => {
    for (const [key, value] of Object.entries({ address: "아산시 배방읍 샘플로 12", place: "정문 옆 분리배출 구역", date: dateAfter(1), phone: "010-0000-0000" })) $(key).value = value;
  }, "quiet example"));
  const next = node("button", "신청 내용 확인", "button primary"); next.type = "submit";
  const row = node("div", "", "actions"); row.append(button("이전", specification, "secondary"), next); form.append(row);
  formSubmit(form, () => {
    const values = Object.fromEntries(new FormData(form));
    if (!values.address.trim() || !values.place.trim() || !/^[0-9+ ()-]{8,18}$/.test(values.phone) || values.phone.replace(/\D/g, "").length < 8) {
      $("message").textContent = "주소·배출장소·연락처를 확인해 주세요."; return;
    }
    state.details = values;
    review();
  });
}
function review() {
  show("review", "이 정보로 전화할게요", "품목과 응답, 배출 정보를 마지막으로 확인하세요.", 2);
  const list = node("dl", "", "review");
  const responses = questions[state.item].map((text, index) => text + " " + answers[state.responses[index]]).join(" / ");
  for (const [key, value] of [["품목", items[state.item] + " · " + (state.spec || "규격 확인 필요") + " · " + state.quantity + "개"], ["특징", responses], ["장소", state.details.address + " " + state.details.place], ["희망일", state.details.date], ["연락처", state.details.phone]]) {
    const row = node("div"); row.append(node("dt", key), node("dd", value)); list.append(row);
  }
  const form = node("form");
  const label = node("label", "", "check");
  const consent = node("input"); consent.type = "checkbox"; consent.required = true;
  label.append(consent, node("span", "입력 내용을 확인했고, 전화 대리 접수에 필요한 정보 전달에 동의합니다. (시연)"));
  form.append(label);
  const next = node("button", "AI 통화 시연 시작", "button primary"); next.type = "submit";
  const row = node("div", "", "actions"); row.append(button("이전", details, "secondary"), next); form.append(row);
  $("screen").append(list, form);
  formSubmit(form, () => {
    if (state.id) return;
    state.id = "DEMO-" + Math.random().toString(36).slice(2, 8).toUpperCase();
    state.events = ["신청 내용·동의 기록"];
    progress("calling");
  });
}
const phases = {
  calling: ["AI가 업체와 통화하고 있어요", "품목별 답변과 배출 정보를 바탕으로 문의하는 모의 통화입니다."],
  unclear: ["접수 여부 확인 중", "결과가 불명확해 통화를 다시 진행하기 전에 기존 접수 여부를 확인합니다."],
  result: ["통화 결과를 확인하세요", "업체가 접수와 납부 방법을 안내한 상황을 시연합니다."],
  payment: ["납부 확인 중", "납부 완료 선택은 확인 요청으로 기록됩니다. 업체의 납부 확인 결과를 기다립니다."],
  number: ["납부 확인 · 배출번호 대기", "납부를 확인했습니다. 공식 채널의 번호 발급 결과를 확인합니다."],
  complete: ["배출 안내가 준비됐어요", "아래 번호는 시연 전용 배출번호입니다."],
  cancel: ["취소·환불 확인 중", "업체의 취소와 필요한 환불 결과를 확인하는 단계를 시연합니다."],
  cancelled: ["시연 취소 확인", "모의 취소·환불 결과를 확인했습니다."]
};
function progress(phase) {
  const [title, text] = phases[phase];
  show(phase, title, text, 3);
  if (["result", "payment", "number", "complete"].includes(phase)) {
    const box = node("div", "", "route-box");
    box.append(node("strong", money.format(state.fee) + "원 · 시연 금액"));
    box.append(node("p", "은행 · 시연은행 / 계좌 · DEMO-ACCOUNT / 예금주 · BB 시연업체"));
    box.append(node("p", "테스트용 계좌 정보 · 실제 송금할 수 없습니다."));
    $("screen").append(box);
  }
  if (phase === "calling") actions(
    button("통화 종료 시연", () => {
      state.fee = (state.item === "chair" ? 3000 : 5000) * state.quantity;
      state.events.push("모의 통화 결과·접수·금액·계좌 확인");
      progress("result");
    }),
    button("통화 불명확 시연", () => progress("unclear"), "secondary")
  );
  if (phase === "unclear") actions(button("기존 접수 없음 확인 후 재시도", () => progress("calling")), button("처음으로", reset, "secondary"));
  if (phase === "result") actions(button("납부했어요 · 시연", () => {
    state.events.push("납부 확인 요청"); progress("payment");
  }), button("취소 요청", () => progress("cancel"), "secondary"));
  if (phase === "payment") actions(button("업체 납부 확인 시연", () => {
    state.events.push("업체의 모의 납부 결과 확인"); progress("number");
  }));
  if (phase === "number") actions(button("공식 번호 수신 시연", () => {
    state.events.push("모의 번호 발급 결과 수신"); progress("complete");
  }));
  if (phase === "complete") {
    const box = node("div", "", "status-box");
    box.append(node("strong", state.id + "-W"), node("p", state.details.date + " · " + state.details.address + " " + state.details.place), node("p", "실제 신고에서는 공식 번호를 적거나 배출증을 부착해 배출하세요."));
    $("screen").append(box);
    actions(button("새 신청", reset), button("취소·환불 요청", () => progress("cancel"), "secondary"));
  }
  if (phase === "cancel") actions(button("취소·환불 확인 시연", () => progress("cancelled")));
  if (phase === "cancelled") actions(button("새 신청", reset));
  const log = node("ol", "", "events"); state.events.forEach((event) => log.append(node("li", event)));
  $("screen").append(log);
}
function reset() {
  stopCamera();
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  photoUrl = undefined;
  photo("sample-chair.jpg", true);
  state = freshState();
  camera();
}
window.addEventListener("pagehide", stopCamera);
camera();
