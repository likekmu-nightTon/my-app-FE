# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## 월별 API 연동

- 로컬 백엔드 기본 포트는 8080이다. 다른 서버는 개발 PC의 `MONEYPLAN_API_ORIGIN` 환경 변수 또는 사용자 설정 파일의 같은 키로 지정한다. 값에는 프로토콜과 호스트, 필요 시 포트까지만 넣는다. 환경 변수가 우선하며 변경 후 Expo를 재시작한다.
- Windows에서는 `%LOCALAPPDATA%\MoneyPlan\.env.local`, macOS와 Linux에서는 `~/.config/MoneyPlan/.env.local`을 사용한다. 주소를 공유 파일이나 소스에 기록하지 않는다.
- `npx expo start --localhost --go`로 시작한다. Android 에뮬레이터나 USB로 연결된 기기는 `adb reverse tcp:8081 tcp:8081`로 연결한다. Expo 포트를 바꾼 경우 두 포트를 모두 맞춘다. 웹은 같은 개발 서버에서 연다.
- 개발 중 앱은 PC의 로컬 중계 경로를 사용한다. 외부 기기에서 LAN으로 직접 접속하는 방식은 지원하지 않는다. 공개 배포 빌드는 별도 공개 API 또는 게이트웨이가 필요하다. `EXPO_PUBLIC_API_URL`을 지정하면 앱에 그대로 들어가므로 공개 가능한 주소에만 사용한다.

### #58 백엔드와 함께 실행하기

백엔드 #58의 API와 DB 변경이 반영된 서버를 사용한다. 해당 월에 계획이 없으면 지출 계획에서 먼저 저장한다. 홈과 내역은 같은 버전의 월 정보를 사용하며, 저장 후에는 서버에서 다시 조회한다.

| 화면 | 사용 방법 |
| --- | --- |
| 추가 수입 · 내역 | 수입을 목표에 연결하면 해당 금액이 바로 적립된다. 내역에서 추가 수입을 누르면 수정하고 길게 누르면 삭제한다. 월 기본 수입은 지출 계획에서 수정한다. |
| 지출 계획 | 고정 지출에서 항목을 추가하고, 누르면 수정하고 길게 누르면 삭제한다. 교통·구독 항목은 상단 설명을 눌러 기존 예산에 포함할 수 있다. 연 단위 신규 항목은 선택한 달 1일을 사용한다. |
| 목표 | 목표 이름을 길게 눌러 대표 지정, 추가 적립, 월 저축 계획 적립, 수정으로 이동한다. 수정 화면에서 삭제할 수 있다. 목표별 저축 기록은 서버 내역을 사용한다. |
| 절약 | 추천 방안을 선택해 대표 목표 또는 목표 탭에서 선택한 목표에 적립한다. 목표가 없으면 지출 계획에서 변경액을 확인한다. 지난달과 비교 탭에서 항목별 차이를 확인한다. |
| 자동 저축 | 지출 계획에서 자동 저축을 켜고 목표를 선택한다. 지난달의 미처리 저축은 ‘지금 적립하기’를 눌러 실행한다. |
| 추가 일정 · 캘린더 | 날짜를 길게 눌러 시간을 입력한다. 예상 금액 공란과 0원은 구분된다. 일정의 금액을 누르면 실제 지출을 정산한다. |
| 예산 초과 | 일반 지출 초과분에 여러 절감 항목을 선택해 나눠 충당한다. 남는 절감액은 여유 금액, 목표 저축, 다른 항목 예산에 배분할 수 있다. |

### Google 캘린더

추가 일정 화면의 ‘Google 캘린더 연결’에서 읽기 권한으로 해당 월의 일정을 조회한다. 이미 가져온 일정은 제외하며, 선택한 뒤 등록을 확정한 일정만 앱에 저장한다. Google 캘린더 원본은 수정하지 않는다.

- Google Cloud에서 Calendar API와 OAuth 클라이언트를 준비한다. 웹은 허용된 JavaScript 원본에 개발 웹 주소를 등록하고 `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`를 설정한다.
- Android는 빌드의 패키지 이름과 서명 SHA-1에 맞는 OAuth 클라이언트를 등록한다. iOS는 번들 ID에 맞는 `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`를 설정한다. 네이티브 로그인은 [Expo 개발 빌드](https://docs.expo.dev/guides/google-authentication/)가 필요하다. Expo Go에서는 캘린더 로그인 외 기능을 확인할 수 있다.
- 외부 백엔드에 Google 토큰을 전달하려면 HTTPS가 필요하다. 개발 PC 내부의 루프백 연결은 예외다. 토큰이나 OAuth 클라이언트 비밀값을 환경 파일이나 앱 코드에 넣지 않는다.

### API 통합 테스트

테스트용 DB가 연결된 **별도의 로컬 백엔드**에만 실행한다. 첫 인자는 백엔드 포트, 둘째는 비어 있는 연월이다. 기존 계획이 있으면 중단하며, 테스트가 끝나면 예시 월 계획이 남는다.

```bash
npm run test:api -- 18631 2026-06
```

Metro 개발 프록시를 거쳐 계획, 일정과 정산, 수입, 고정 지출, 복수 목표와 적립 기록, 추천 절약, 분할 조정, 버전 충돌을 검증한다. 지난 연월을 지정하면 자동 저축 실행과 중복 실행도 확인한다. Google 로그인 없이 모의 응답으로 페이지 이동과 인증 헤더 전달 범위를 검사한다.

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
