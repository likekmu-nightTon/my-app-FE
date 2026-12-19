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

### 지원 범위

월 수입은 용돈·아르바이트비·기타로 입력한다. 목표는 월별 1개이며 목표를 삭제하려면 계획 변경을 저장한다. 일반 지출은 식비(FOOD), 교통비(TRANSIT), 구독비(SUBSCRIPTION), 쇼핑(SHOPPING), 카페(CAFE), 생필품(DAILY), 취미(HOBBY)로 구분한다. 약속은 캘린더 일정으로 등록하고 내역에서 재정산할 수 있다. 개별 수입 내역, 반복 고정비, 일정 시간과 외부 캘린더 동기화는 서버에 저장하지 않는다.

### API 통합 테스트

테스트용 DB가 연결된 **별도의 로컬 백엔드**에만 실행한다. 첫 인자는 백엔드 포트, 둘째는 비어 있는 연월이다. 기존 계획이 있으면 중단하며, 테스트가 끝나면 예시 월 계획이 남는다.

```bash
npm run test:api -- 18631 2026-06
```

예시 계획, 미리보기 취소, 일정 등록·변경·삭제, 차액 저축, 버전 충돌, 0원 재정산, 일반 지출과 예산 조정, 목표 삭제를 확인한다.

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
