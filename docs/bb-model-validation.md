# BB 가구 품목 추천 모델 검증

BB 신고 화면에서 의자·책상·서랍장 후보를 추천하기 위해 OWLv2 Base와 Cube R-CNN을 예비 비교했고, 후속 검증에는 OWLv2 Large와 Grounding DINO Swin-B를 추가했다. Open Images에서는 2D 박스 탐지를 평가했고, AI-Hub 생활 폐기물 사진에서는 사진별 대표 품목 추천을 평가했다. [예비 비교용 코랩 노트북](../notebooks/bb_omni3d_vs_owlv2_colab.ipynb)

## 최종 결과

**AI-Hub 3,026장 검증에서 Grounding DINO Swin-B가 1순위 정답률(86.68%)과 상위 3개 후보 내 정답 포함률(96.60%)이 가장 높았다.** BB의 다음 MVP 검증에서는 Grounding DINO로 후보를 제시하고 사용자가 최종 품목을 선택하는 흐름을 우선 시험한다.

- **Colab T4 중간 검증**에서 OWLv2 Base는 Cube R-CNN보다 1순위 정답률이 3.27%p, 후보 포함률이 0.99%p 높았다. Cube R-CNN의 중앙 모델 처리 시간은 91.30 ms, OWLv2 Base는 1,088.95 ms였다. [중간 결과 댓글](https://github.com/rankerblond/LUNEVIO/pull/5#issuecomment-7236346341)
- **RTX 5070 Ti 후속 검증**에서 Grounding DINO는 OWLv2 Large보다 1순위 정답률이 3.30%p, 후보 포함률이 11.57%p 높았다. 정답을 후보에 포함한 사진이 350장 더 많았고, 중앙 모델 처리 시간은 906.88 ms에서 281.85 ms로 줄었다. [후속 결과 댓글](https://github.com/rankerblond/LUNEVIO/pull/5#issuecomment-7239527699)
- **서랍장**은 OWLv2 Large가 1순위 정답률에서 앞섰다(73.16% 대 63.27%). Grounding DINO는 서랍장에서도 후보 포함률이 더 높았다(92.78% 대 74.57%). 첫 후보를 자동 선택할 때와 후보 목록을 사용자에게 보여줄 때의 결과가 달라질 수 있다.

## AI-Hub 후속 검증 3,026장

AI-Hub Validation의 의자 ZIP 2,169장, 책상 ZIP 220장, 서랍장 ZIP 637장 전체를 사용했다. 사진별 대표 정답은 ZIP 품목명이며, 후보 최소 점수를 넘긴 품목을 점수순으로 최대 3개까지 표시했다. 전체 정답률은 사진 단위로 집계했으므로, 전체의 약 72%를 차지하는 의자 결과의 영향을 크게 받는다. [후속 검증 리뷰](https://github.com/rankerblond/LUNEVIO/pull/5#pullrequestreview-6095073093)

| 모델 | 후보 최소 점수 | 1순위 정답률 | 정답 후보 포함률 | 측정 GPU | 중앙 처리 시간 | p95 처리 시간 |
| --- | ---: | ---: | ---: | --- | ---: | ---: |
| OWLv2 Base | 0.12 | 81.06% | 83.08% | Colab T4 | 1,088.95 ms | 1,355.88 ms |
| Cube R-CNN | 0.25 | 77.79% | 82.09% | Colab T4 | 91.30 ms | 133.28 ms |
| OWLv2 Large | 0.12 | 83.38% | 85.03% | RTX 5070 Ti | 906.88 ms | 929.76 ms |
| Grounding DINO Swin-B | 0.25 | **86.68%** | **96.60%** | RTX 5070 Ti | **281.85 ms** | **313.97 ms** |

속도 비교는 같은 GPU에서 실행한 모델끼리 해석한다. 표의 시간은 모델 처리 측정값이며, 업로드·네트워크·서버 대기를 포함한 전체 사용자 응답 시간은 별도 측정이 필요하다. 전량 검증은 배치 1, FP32, 모델별 워밍업 3회, 사진당 측정 1회 조건이었다. 후보 최소 점수는 모델마다 다르며, 모델 점수를 정답 확률로 해석하지 않는다. 대상이 없는 사진과 정답 박스가 없어 오탐률과 2D AP는 산출하지 않았다. [T4 중간 결과](https://github.com/rankerblond/LUNEVIO/pull/5#issuecomment-7236346341) · [RTX 5070 Ti 후속 결과](https://github.com/rankerblond/LUNEVIO/pull/5#issuecomment-7239527699)

### RTX 5070 Ti 품목별 결과

| 품목 | 사진 수 | OWLv2 Large 1순위 | Grounding DINO 1순위 | OWLv2 Large 후보 포함 | Grounding DINO 후보 포함 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 의자 | 2,169 | 88.34% | **95.62%** | 89.44% | **98.62%** |
| 책상 | 220 | 64.09% | **66.36%** | 71.82% | **87.73%** |
| 서랍장 | 637 | **73.16%** | 63.27% | 74.57% | **92.78%** |

Grounding DINO는 2,923장에 정답을 포함해 OWLv2 Large의 2,573장보다 350장 더 맞혔다. 서랍장 1순위는 OWLv2 Large가 63장 더 맞혔다. 최소 점수를 넘는 후보가 하나도 없었던 사진은 OWLv2 Large 316장, Grounding DINO 30장이었다.

후속 검증의 `image_manifest.csv`에는 ZIP 이름, 내부 경로, 사진 SHA-256을 기록했고, `run_metadata.json`에는 모델 revision과 실행 환경을 기록했다. 집계는 `summary.csv`, `candidate_summary.csv`, `candidate_by_class.csv`, `candidate_checks.csv`에 저장했다. [OWLv2 Large 검증 revision](https://huggingface.co/google/owlv2-large-patch14-ensemble/tree/95e26936e865f87db1742128404b3c035d47d89d) · [Grounding DINO 검증 revision](https://huggingface.co/IDEA-Research/grounding-dino-base/tree/12bdfa3120f3e7ec7b434d90674b3396eccf88eb)

## AI-Hub 예비 검증 30장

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

**다음 MVP 검증에서는 Grounding DINO로 품목 후보를 보여주고 사용자가 확정하는 흐름을 우선 평가한다.** Grounding DINO는 세 품목 모두에서 OWLv2 Large보다 후보 포함률이 높았고, 서랍장에서는 첫 후보를 그대로 선택할 경우의 오류가 더 많았다. 원하는 품목이 없으면 직접 선택할 수 있어야 한다. 신고 품목은 사용자 선택 후 지역 품목표에 대조하고, 요금에 필요한 규격과 수량은 사용자에게 확인한다. [BB 모델 로직 제안 PR](https://github.com/rankerblond/LUNEVIO/pull/4)

다음 검증에는 팀이 신고 상황처럼 촬영한 사진을 사용한다. 한 장에 가구가 여러 개 잡힌 경우, 대상이 가려진 경우, 대상 품목이 없는 경우를 포함한다. 사진마다 실제 배출할 물건을 지정하고, 1순위 정답률과 후보 포함률을 품목별로 기록한다. 대상이 없는 사진에서 후보를 낸 비율, 사용자가 추천을 수정한 비율, 업로드부터 결과 표시까지의 전체 응답 시간도 측정한다. 같은 가구의 다른 촬영본은 조정용과 최종 평가용에 나뉘지 않도록 가구 단위로 묶는다.

## 30장 예비 검증 재현 방법

1. [노트북](../notebooks/bb_omni3d_vs_owlv2_colab.ipynb)을 Colab에서 열고 T4 GPU를 선택한다.
2. AI-Hub 검증은 Drive의 `내 드라이브/bb-aihub`에 `의자.zip`, `책상.zip`, `서랍장.zip`을 두고 사진 입력 셀에서 `INPUT_MODE = "aihub"`로 설정한다. Open Images 비교는 `INPUT_MODE = "open_images"`를 사용한다. 두 모드 모두 표본 추출 시드는 `42`다.
3. 설치, 사진 입력, 모델 실행, 결과표 셀 순서로 실행한다. 속도는 `summary.csv`에 저장된다. AI-Hub 품목 추천 집계는 `candidate_summary.csv`, 사진별 결과는 `candidate_checks.csv`에 저장된다. 출력 경로는 `/content/bb_benchmark/`다.

속도는 모델별 워밍업 3회 이후 이미지당 3회씩, 배치 1과 FP32로 측정했다. 전처리·추론·후처리·CPU 결과 회수 시간을 포함하며 파일 읽기와 모델 로딩 시간은 제외했다. 위 수치는 Colab T4에서 측정한 모델 처리 시간이다.
