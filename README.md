# 연산 연습장 (math-practice)

초등 수학 연산 문제지를 골라서 **A4로 인쇄**하고, 문제지 오른쪽 위 **QR을 폰 카메라로 찍으면
그 문제의 정답지가 바로 열리는** 웹앱입니다. 서버 없이 브라우저에서만 동작하고, 한 번 열면
오프라인에서도 쓸 수 있습니다(PWA).

- 주소: https://jamsusim.github.io/math/
- 아이폰 사파리에서 열고 **공유 → 홈 화면에 추가** 하면 앱처럼 쓸 수 있습니다.

## 무엇이 들어 있나

| 탭 | 내용 |
| --- | --- |
| 진단테스트 | 초3-1 / 초3-2 단원별·전체 (전체는 32문항·30문항, 잠수네식 구성) |
| 학년별 연산 | 초3-1(1·3·4·5·6단원), 초3-2(1·2·4·5단원) 모든 유형, 세로셈/가로셈 구분 |
| 영역별 연산 | 10×10칸(한 자리 덧셈·20 미만 뺄셈·곱셈), 분수와 소수, 덧셈과 뺄셈, 곱셈과 나눗셈, 시간과 단위 |
| 초등도형 | 초4-1 2단원 각도 → 시계 긴바늘·짧은바늘로 예각·직각·둔각 분류 (12문항) |
| QR 정답확인 | 문제번호 + 유형을 직접 넣어 정답 보기 |

초4·초5·초6과 중등은 자리만 만들어 두었습니다(`목차 추가 예정`).

## 문제번호와 QR

- 문제지마다 `YYMMDD-NNNNN` 형식의 문제번호가 붙습니다(예: `260102-29806`).
- QR에는 `https://jamsusim.github.io/math/#ans=<문제번호>&type=<유형>&count=<문항수>` 가 들어갑니다(열려 있는 주소를 그대로 씁니다).
- 그 주소를 열면 **시드에서 같은 문제를 다시 만들어** 정답지만 보여 줍니다. 정답을 서버에 저장하지 않습니다.
- 문제는 `문제번호 + 유형`으로만 결정되므로, 같은 번호를 넣으면 언제 어디서든 같은 문제가 나옵니다.
- QR은 `assets/qr.js` 의 자체 인코더(byte 모드, 오류정정 M, 버전 1~10)로 **오프라인에서** 만듭니다. 외부 API를 쓰지 않습니다.

## 파일 구조

```
index.html              화면 뼈대
assets/styles.css       화면 + 인쇄(@media print, A4) 스타일
assets/qr.js            QR 인코더 (외부 라이브러리 없음)
assets/generators.js    문제 생성기 100종 (시드 기반, DOM 없이 동작)
assets/renderer.js      문제 조각 → HTML (분수·세로셈·시계 SVG·10×10칸)
assets/app.js           화면 조립, 인쇄, 기록(localStorage), QR 정답 보기
sw.js                   서비스 워커 (오프라인 캐시)
manifest.webmanifest    PWA 설정
tests/run_tests.py      생성기·QR 자동 테스트
tools/shoot.py          로컬 390px 스크린샷 + A4 PDF 확인
tools/make-icons.py     아이콘 PNG/SVG 생성
```

## 인쇄

- `문제 인쇄` / `문제 + 답 인쇄` / `기록표 인쇄` 세 가지입니다. `문제 + 답 인쇄`는 문제지 뒤에 정답지를 붙여 인쇄합니다.
- 인쇄 매수는 1~5장, 문제 수는 10·20·30문제 또는 직접 입력입니다(진단테스트·10×10칸·시계는 고정).
- 세로셈은 자릿수를 맞춘 표로, 분수는 위아래 분수로, 시계는 SVG로 그려 인쇄에서도 깨지지 않습니다.

## 개발

```bash
# 자동 테스트 (생성기 100종 × 30시드 + QR 실제 디코딩)
pip install quickjs zxing-cpp pillow numpy
python3 tests/run_tests.py

# 로컬 화면·인쇄 확인 (390px 모바일 스크린샷 + A4 PDF)
pip install playwright
python3 -m playwright install chromium
python3 tools/shoot.py
```

### 문제 유형 추가하기

`assets/generators.js` 의 `MENU` 에 항목을 추가하면 화면 목록·QR·정답지가 자동으로 따라옵니다.

```js
add({
  id: 'm31d-mul-tens-v',            // QR 에 들어가는 유형 id (바꾸면 기존 문제번호와 연결이 끊깁니다)
  tab: 'grade', grade: '3-1', unit: '4. 곱셈', badge: '세로셈',
  label: '1) 몇십 × 몇',             // 목록에 보이는 이름
  title: '초3-1 4. 곱셈', subtitle: '1) 몇십 × 몇 · 세로셈',
  make: mulTens(true)               // (rng, count) => 문제 배열
});
```

문제는 `P(tokens, answer, meta)` 로 만듭니다. `meta` 에 계산에 쓴 값을 넣어 두면 테스트가 그 값을
다시 계산해 확인합니다.

## 라이선스

개인적으로 쓰려고 만든 공개 저장소입니다. 문제 형식은 초등 교과서의 연산 유형을 따랐습니다.
