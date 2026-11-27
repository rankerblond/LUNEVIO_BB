# BB 가구 품목 추천 모델 검증

BB 신고 화면에서 의자·책상·서랍장 후보를 추천하기 위해 **OWLv2 Base Patch16 Ensemble**과 **Cube R-CNN DLA34-FPN(Omni3D)**을 비교했다. Open Images에서는 2D 박스 탐지를, 국내 AI-Hub 폐기물 사진에서는 사진별 대표 품목 추천을 평가했다. [재현용 코랩 노트북](../notebooks/bb_omni3d_vs_owlv2_colab.ipynb)

## AI-Hub 생활 폐기물 사진 검증

`2. Validation → 원천데이터 → 가구류`의 의자·책상·서랍장 ZIP에서 품목별 10장씩 총 30장을 추출했다. 각 사진의 대표 품목 정답은 ZIP 분류명을 사용했다. 동일한 물건을 여러 각도에서 찍은 사진이 포함될 수 있다. [AI-Hub 생활 폐기물 이미지](https://aihub.or.kr/aihubdata/data/view.do?aihubDataSe=data&currMenu=511&dataSetSn=140)

사진마다 최소 점수 이상인 탐지 결과를 점수순으로 정렬하고 같은 품목은 한 번만 후보에 넣었다. **1순위 정답률**은 첫 후보가 대표 품목과 일치한 비율이다. **정답 후보 포함률**은 후보 목록에 대표 품목이 한 번이라도 들어간 비율이다. OWLv2는 `a chair`, `a desk`, `a chest of drawers`를 입력받았다. Cube R-CNN은 `chair`와 `desk`를 그대로 쓰고 `cabinet`을 서랍장 후보로 매핑했다. [OWLv2 모델 카드](https://huggingface.co/google/owlv2-base-patch16-ensemble) · [Omni3D 공식 클래스 목록](https://github.com/facebookresearch/omni3d/blob/main/cubercnn/data/builtin.py)

| 모델 | 후보 최소 점수 | 1순위 정답 | 정답 후보 포함 | 중앙 처리 시간 | p95 처리 시간 |
| --- | ---: | ---: | ---: | ---: | ---: |
| OWLv2 | 0.12 | **19/30 (63.33%)** | **22/30 (73.33%)** | 1,044.59 ms | 1,360.95 ms |
| Cube R-CNN | 0.25 | 15/30 (50.00%) | 17/30 (56.67%) | **90.80 ms** | **143.92 ms** |

이 표본에서 OWLv2는 1순위에서 4장, 후보 목록에서 5장을 더 맞혔다. Cube R-CNN의 중앙 처리 시간은 OWLv2의 약 1/11.5였다. 정답 박스가 0개여서 2D 탐지 AP는 산출하지 않았다. 대상 품목이 없는 사진도 0장이어서 빈 사진에 후보를 잘못 표시하는 비율은 평가하지 못했다. 모델별로 다른 최소 점수를 적용한 결과다.

## Open Images 예비 비교

Open Images 테스트 분할에서 세 품목을 기준으로 표본을 뽑고 중복 사진을 제거해 총 30장을 사용했다. 공개 2D 정답 박스로 COCO 방식의 AP50과 AP50:95를 계산했다. 이미지마다 검증된 품목 범위가 달라 표의 수치는 이 표본에 대한 예비 결과다. [Open Images 데이터와 정답 박스](https://storage.googleapis.com/openimages/web/download_v7.html)

| 모델 | AP50:95 | AP50 | 의자 AP | 책상 AP | 서랍장 AP | 중앙 처리 시간 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| OWLv2 | **42.48%** | **56.66%** | **33.36%** | **27.19%** | **66.90%** | 747.95 ms |
| Cube R-CNN | 24.87% | 50.53% | 21.18% | 11.55% | 41.90% | **56.30 ms** |

## BB 적용 판단

**MVP에서는 OWLv2로 품목 후보를 먼저 보여주고 사용자가 확정하도록 한다.** AI-Hub 표본에서 OWLv2도 8장에서는 정답이 후보에 없었다. 후보가 없거나 원하는 품목이 보이지 않으면 직접 선택할 수 있어야 한다. 신고 품목은 사용자 선택 후 지역 품목표에 대조하고, 요금에 필요한 규격과 수량은 사용자에게 확인한다. [BB 모델 로직 제안 PR](https://github.com/rankerblond/LUNEVIO/pull/4)

다음 검증에는 팀이 신고 상황처럼 촬영한 사진을 사용한다. 한 장에 가구가 여러 개 잡힌 경우, 대상이 가려진 경우, 대상 품목이 없는 경우를 포함한다. 사진마다 실제 배출할 물건을 지정하고, 1순위 정답률과 후보 포함률 외에 대상이 없는 사진에서 후보를 낸 비율과 사용자가 추천을 수정한 비율을 기록한다.

## 재현 방법

1. [노트북](../notebooks/bb_omni3d_vs_owlv2_colab.ipynb)을 Colab에서 열고 T4 GPU를 선택한다.
2. AI-Hub 검증은 Drive의 `내 드라이브/bb-aihub`에 `의자.zip`, `책상.zip`, `서랍장.zip`을 두고 사진 입력 셀에서 `INPUT_MODE = "aihub"`로 설정한다. Open Images 비교는 `INPUT_MODE = "open_images"`를 사용한다. 두 모드 모두 표본 추출 시드는 `42`다.
3. 설치, 사진 입력, 모델 실행, 결과표 셀 순서로 실행한다. 속도는 `summary.csv`에 저장된다. AI-Hub 품목 추천 집계는 `candidate_summary.csv`, 사진별 결과는 `candidate_checks.csv`에 저장된다. 출력 경로는 `/content/bb_benchmark/`다.

속도는 모델별 워밍업 3회 이후 이미지당 3회씩, 배치 1과 FP32로 측정했다. 전처리·추론·후처리·CPU 결과 회수 시간을 포함하며 파일 읽기와 모델 로딩 시간은 제외했다. 위 수치는 Colab T4에서 측정한 모델 처리 시간이다.
