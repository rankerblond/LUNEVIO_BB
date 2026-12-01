"use strict";

const byId = (id) => document.getElementById(id);
const stages = [...document.querySelectorAll(".stage")];
const steps = [...document.querySelectorAll(".steps li")];
const photo = byId("photo");
const preview = byId("preview");
const items = { chair: "의자", desk: "책상", dresser: "서랍장", other: "기타 가구" };
const fields = { chair: byId("chair-type"), desk: byId("desk-width"), dresser: byId("drawer-count"), other: byId("other-name") };
const money = new Intl.NumberFormat("ko-KR");
let photoUrl;
let application;
let phase;
let events = [];
let demoFee;

function showStage(index) {
  stages.forEach((stage, i) => { stage.hidden = i !== index; });
  steps.forEach((step, i) => {
    if (i === index) step.setAttribute("aria-current", "step");
    else step.removeAttribute("aria-current");
    step.classList.toggle("done", i < index);
  });
  stages[index].querySelector("h2").focus();
}

function showPhoto(isSample) {
  preview.src = isSample ? "sample-chair.jpg" : photoUrl;
  preview.alt = isSample ? "예시 사진 속 원목 의자" : "사용자가 올린 가구 사진";
  byId("photo-tag").textContent = isSample ? "예시 사진" : "올린 사진";
  byId("photo-message").textContent = isSample
    ? "샘플 사진에는 Grounding DINO 추천 흐름을 시연하기 위한 예시 후보가 표시됩니다."
    : "올린 사진은 이 브라우저에서 미리 볼 수 있습니다. 아래에서 품목을 직접 선택하세요.";
  byId("candidate-message").textContent = isSample ? "Grounding DINO 시연 후보 · 의자" : "";
  const chair = document.querySelector('input[value="chair"]').closest("label");
  chair.toggleAttribute("data-candidate", isSample);
}

const fileTypes = ["image/jpeg", "image/png", "image/webp"];
let photoSelection = 0;
photo.addEventListener("change", async () => {
  const file = photo.files[0];
  const selection = ++photoSelection;
  if (!file) return;

  if (!fileTypes.includes(file.type) || file.size > 10 * 1024 * 1024) {
    byId("photo-message").textContent = "10MB 이하의 JPG, PNG, WebP 사진을 선택해 주세요.";
    photo.value = "";
    return;
  }

  const nextUrl = URL.createObjectURL(file);
  const testImage = new Image();
  testImage.src = nextUrl;
  try {
    await testImage.decode();
  } catch {
    URL.revokeObjectURL(nextUrl);
    if (selection === photoSelection) {
      byId("photo-message").textContent = "사진을 열 수 없어요. 다른 파일을 선택해 주세요.";
      photo.value = "";
    }
    return;
  }
  if (selection !== photoSelection) {
    URL.revokeObjectURL(nextUrl);
    return;
  }
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  photoUrl = nextUrl;
  showPhoto(false);
});

function useSample() {
  ++photoSelection;
  if (photoUrl) {
    URL.revokeObjectURL(photoUrl);
    photoUrl = undefined;
  }
  photo.value = "";
  showPhoto(true);
}
byId("sample").addEventListener("click", () => {
  useSample();
  itemForm.querySelector('input[value="chair"]').checked = true;
  fields.chair.value = "standard";
  byId("quantity").value = "1";
  unknown.checked = false;
  updateItemFields();
});

const itemForm = byId("item-form");
const unknown = byId("unknown");
const quantity = byId("quantity");

function selectedItem() {
  return new FormData(itemForm).get("item");
}

function updateItemFields() {
  const item = selectedItem();
  const measurable = item === "desk" || item === "dresser";
  for (const [key, field] of Object.entries(fields)) {
    const active = key === item;
    field.closest("label").hidden = !active;
    field.disabled = !active || (measurable && unknown.checked);
    field.required = !field.disabled;
  }

  byId("unknown-field").hidden = !measurable;
  const selected = items[item];
  const amount = Number(quantity.value);
  const quantityText = quantity.validity.valid ? " × " + amount : "";
  byId("summary-item").textContent = selected ? selected + quantityText : "선택 전";
  byId("summary-fee").textContent = item === "chair" && fields.chair.value === "standard" && quantity.validity.valid
    ? money.format(3000 * amount) + "원 · 시연"
    : selected ? "규격·접수처 확인 필요" : "품목 확인 후 안내";
}

itemForm.addEventListener("change", (event) => {
  if (event.target.name === "item") unknown.checked = false;
  updateItemFields();
});
quantity.addEventListener("input", updateItemFields);
itemForm.addEventListener("submit", (event) => {
  event.preventDefault();
  showStage(1);
});
for (const button of document.querySelectorAll("[data-back]")) {
  button.addEventListener("click", () => showStage(Number(button.dataset.back)));
}

function localDate(offset) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, "0")).join("-");
}

const detailsForm = byId("details-form");
const dateField = byId("date");
dateField.min = localDate(0);
byId("fill-details").addEventListener("click", () => {
  byId("address").value = "아산시 배방읍 샘플로 12";
  byId("location").value = "정문 옆 분리배출 구역";
  dateField.value = localDate(1);
  byId("contact").value = "010-0000-0000";
  for (const field of detailsForm.querySelectorAll("input")) field.setCustomValidity("");
});
for (const field of [byId("address"), byId("location"), byId("contact"), fields.other]) {
  field.addEventListener("input", () => field.setCustomValidity(""));
}
itemForm.addEventListener("input", () => {
  if (selectedItem() === "other") fields.other.setCustomValidity(fields.other.value.trim() ? "" : "품목 이름을 입력해 주세요.");
});

function specification(item) {
  if (item === "chair") return fields.chair.value === "standard" ? "일반의자" : "종류 확인 필요";
  if (item === "desk") return unknown.checked ? "너비 확인 필요" : "너비 " + fields.desk.value + " cm";
  if (item === "dresser") return unknown.checked ? "단수 확인 필요" : fields.dresser.value + "단";
  return fields.other.value.trim();
}

function itemDescription() {
  return items[application.item] + " · " + application.spec + " · " + application.quantity + "개";
}

detailsForm.addEventListener("submit", (event) => {
  event.preventDefault();
  for (const field of [byId("address"), byId("location")]) {
    field.setCustomValidity(field.value.trim() ? "" : "내용을 입력해 주세요.");
  }
  const contact = byId("contact");
  const digitCount = contact.value.replace(/\D/g, "").length;
  const validContact = /^[0-9 +()-]+$/.test(contact.value) && digitCount >= 8 && digitCount <= 15;
  contact.setCustomValidity(validContact ? "" : "전화번호를 확인해 주세요.");
  if (!detailsForm.reportValidity()) return;

  const item = selectedItem();
  const route = item === "chair" && fields.chair.value === "standard" ? "online" : "phone";
  application = {
    item,
    spec: specification(item),
    quantity: Number(quantity.value),
    address: byId("address").value.trim(),
    location: byId("location").value.trim(),
    date: dateField.value,
    contact: contact.value.trim(),
    route
  };
  byId("review-item").textContent = itemDescription();
  byId("review-location").textContent = application.address + " · " + application.location;
  byId("review-contact").textContent = application.date + " · " + application.contact;
  byId("route-name").textContent = route === "online" ? "온라인 신고 시연" : "AI 전화 문의 시연";
  byId("route-copy").textContent = route === "online"
    ? "일반의자 1개당 3,000원 예시로 온라인 양식을 준비합니다. 본인인증과 신고 결과 확인을 이어서 시연합니다."
    : "시연 품목표로 규격이나 금액을 확정하기 어려운 경우, 같은 신청 정보를 관할 수거업체에 문의하는 흐름을 체험합니다.";
  byId("start").textContent = route === "online" ? "온라인 신고 시연 시작" : "전화 문의 시연 시작";
  byId("consent").checked = false;
  showStage(2);
});

byId("route-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (application.id) return;
  application.id = "DEMO-" + Math.random().toString(36).slice(2, 8).padEnd(6, "0").toUpperCase();
  events = ["시연 신청 및 대리 진행 동의 기록"];
  demoFee = application.route === "online" ? 3000 * application.quantity : null;
  byId("summary-id").textContent = application.id;
  byId("summary-id-row").hidden = false;
  enter(application.route === "online" ? "onlineAuth" : "callReady");
  showStage(3);
});

function startPhoneFallback() {
  application.route = "phone";
  demoFee = null;
  enter("callReady", "전화 문의 전환 동의 기록");
}

const status = {
  onlineAuth: {
    title: "온라인 양식 준비 · 주민 본인인증",
    description: "입력한 품목과 배출 정보를 모의 양식에 반영했습니다. 실제 신고에서는 주민이 직접 휴대전화 본인인증을 합니다.",
    actions: [
      ["인증·제출 시연", "payment", "온라인 모의 접수 확인"],
      ["제출 결과가 불명확한 경우", "onlineUnknown", "온라인 제출 결과 확인 필요"]
    ]
  },
  onlineUnknown: {
    title: "기존 접수 여부 확인",
    description: "접수 여부가 확인될 때까지 같은 신청을 전화로 다시 접수할 수 없습니다.",
    attention: true,
    actions: [
      ["기존 접수 있음", "payment", "조회 결과 기존 모의 접수 확인"],
      ["기존 접수 없음 확인", "fallbackConsent", "기존 온라인 접수 없음 확인"],
      ["아직 확인되지 않음", null, null, () => {
        byId("progress-note").textContent = "접수 여부가 불명확한 동안에는 전화 문의로 전환할 수 없습니다.";
      }]
    ]
  },
  fallbackConsent: {
    title: "같은 신청을 전화로 이어가기",
    description: "기존 온라인 접수가 없는 것으로 확인했습니다. 전화 문의에 동의하면 같은 신청번호와 입력 정보로 진행합니다.",
    actions: [["동의하고 전화 문의로 전환", null, null, startPhoneFallback]]
  },
  callReady: {
    title: "AI 전화 문의 대기",
    description: "관할 수거업체에 AI 비서임을 밝히고 품목·규격·수수료를 문의하는 모의 통화입니다. 실제 연동 우선 실증 후보는 KAT Cloud입니다.",
    actions: [["모의 통화 시작", "callActive", "모의 통화 시작"]]
  },
  callActive: {
    title: "AI 전화 문의 중",
    description: "업체가 품목과 사용자가 입력한 규격을 확인하는 장면입니다.",
    actions: [
      ["업체 안내 받기", "callReview", "모의 통화 종료 · 수수료 안내 수신", () => {
        demoFee = (application.item === "chair" && application.spec === "일반의자" ? 3000 : 5000) * application.quantity;
      }],
      ["통화 불명확 시연", "callUnknown", "모의 통화 종료 · 접수 결과 불명확"],
    ]
  },
  callUnknown: {
    title: "추가 확인 필요",
    description: "통화가 끊기거나 답이 불명확하면 접수로 기록하기 전에 업체에 기존 처리 여부를 확인합니다.",
    attention: true,
    actions: [
      ["기존 접수 없음 확인 후 재시도", "callReady", "기존 전화 접수 없음 확인"],
      ["사용자 직접 확인으로 전환", "handoff", "사용자에게 업체 확인 인계"]
    ]
  },
  handoff: {
    title: "사용자 확인 대기",
    description: "관할 업체에 접수 여부를 확인한 뒤 진행하세요. 시연에서 확인이 끝나지 않으면 신청 상태도 여기서 멈춥니다.",
    attention: true,
    actions: [["새 신청 시작", null, null, reset]]
  },
  callReview: {
    title: "통화 종료 · 업체 안내 확인",
    description: () => "시연 업체 안내 금액은 " + money.format(demoFee) + "원입니다. 사용자 확인 후 모의 접수를 진행합니다.",
    actions: [
      ["안내 확인 및 모의 접수", "payment", "전화 모의 접수 확인"],
      ["사용자 직접 확인으로 전환", "handoff", "사용자에게 업체 확인 인계"]
    ]
  },
  payment: {
    title: "모의 접수 확인 · 납부 대기",
    description: () => "시연 안내 금액 " + money.format(demoFee) + "원. " +
      (application.route === "phone" ? "사용자 직접 가상계좌 납부" : "사용자 직접 온라인 납부") + " 단계를 체험합니다.",
    actions: [
      ["납부 확인 시연", "numberReady", "사용자 직접 납부 모의 확인"],
      ["취소 요청 시연", "cancelPending", "모의 취소 요청"]
    ]
  },
  numberReady: {
    title: "모의 납부 확인 · 배출번호 확인 대기",
    description: "시연에서 신고 채널이 반환한 배출번호를 확인합니다.",
    actions: [["시연 배출번호 확인", "complete", "모의 배출번호 확인 및 배출 안내"]],
  },
  complete: {
    title: "배출 안내 완료 · 시연",
    description: () => "시연 전용 배출번호 " + application.id + "-W. " + application.date + "에 " +
      application.address + " " + application.location + "에 배출하세요. 실제 신고에서는 발급된 배출번호를 적거나 배출증을 붙이세요.",
    actions: [
      ["새 신청 시작", null, null, reset],
      ["취소·환불 요청 시연", "cancelPending", "모의 취소·환불 요청"]
    ]
  },
  cancelPending: {
    title: "취소·환불 확인 대기",
    description: "공식 채널에서 취소 가능 여부와 필요한 환불 처리 결과를 확인하는 단계입니다.",
    attention: true,
    actions: [["취소 결과 확인 시연", "cancelled", "채널의 모의 취소 결과 확인"]]
  },
  cancelled: {
    title: "시연 취소 확인",
    description: "모의 취소가 확인됐습니다.",
    actions: [["새 신청 시작", null, null, reset]]
  }
};

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function enter(next, event) {
  phase = next;
  if (event) events.push(event);
  const current = status[next];
  const box = element("div", "", current.attention ? "status-box attention" : "status-box");
  const description = typeof current.description === "function" ? current.description() : current.description;
  box.append(element("strong", current.title), element("p", description));
  const list = element("ol", "", "events");
  for (const entry of events) list.append(element("li", entry));
  byId("progress-content").replaceChildren(box, list);
  byId("progress-note").textContent = "";
  const actions = byId("progress-actions");
  const hadActionFocus = actions.contains(document.activeElement);
  actions.replaceChildren();
  current.actions.forEach(([label, target, record, before], index) => {
    const button = element("button", label, "button " + (index === 0 ? "primary" : "secondary"));
    button.type = "button";
    button.addEventListener("click", () => {
      if (phase !== next) return;
      if (before) before();
      if (target) enter(target, record);
    });
    actions.append(button);
  });
  if (hadActionFocus) actions.querySelector("button")?.focus();
  const acceptedFee = ["payment", "numberReady", "complete", "cancelPending", "cancelled"].includes(next);
  byId("summary-fee-label").textContent = acceptedFee ? "시연 안내 금액" : "예상 수수료";
  byId("summary-fee").textContent = demoFee != null && (acceptedFee || application.route === "online")
    ? money.format(demoFee) + "원 · 시연"
    : "업체 확인 필요";
}

function reset() {
  application = undefined;
  phase = undefined;
  events = [];
  demoFee = undefined;
  itemForm.reset();
  detailsForm.reset();
  byId("route-form").reset();
  byId("summary-fee-label").textContent = "예상 수수료";
  byId("summary-id-row").hidden = true;
  useSample();
  updateItemFields();
  showStage(0);
}

showPhoto(true);
updateItemFields();
