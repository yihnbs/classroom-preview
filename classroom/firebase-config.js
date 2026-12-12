// ─────────────────────────────────────────────────────────────
// Firebase 설정 파일
//
// 1) Firebase 콘솔(https://console.firebase.google.com) → 프로젝트 선택
// 2) 왼쪽 위 톱니바퀴 → "프로젝트 설정" → "일반" 탭 → 아래쪽 "내 앱"
// 3) 웹 앱(</>)을 추가하면 나오는 `const firebaseConfig = { ... }` 안의 값을
//    아래 각 줄의 "PASTE_..." 자리에 그대로 붙여 넣으세요.
// 4) databaseURL은 Realtime Database를 만든 뒤에 생깁니다.
//    (콘솔 → 빌드 → Realtime Database 화면 맨 위의 주소, 예: https://xxx-default-rtdb.asia-southeast1.firebasedatabase.app)
//
// 값이 "PASTE_"로 시작하는 동안에는 Firebase를 쓰지 않고 "로컬 모드"로 돌아갑니다.
// 로컬 모드: 같은 컴퓨터의 브라우저 탭끼리만 데이터가 오갑니다(리허설·화면 캡처용).
//
// 이 값들은 공개되어도 되는 "웹 앱 식별자"입니다. 데이터 보호는 database.rules.json 규칙이 맡습니다.
// ─────────────────────────────────────────────────────────────
export const firebaseConfig = {
  apiKey: "AIzaSyBGCLWecHLjtToLn1jXC8RatFYz_aIQRRw",
  authDomain: "ebutuoy-class.firebaseapp.com",
  databaseURL: "https://ebutuoy-class-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "ebutuoy-class",
  storageBucket: "ebutuoy-class.firebasestorage.app",
  messagingSenderId: "368945913564",
  appId: "1:368945913564:web:de7b1b1e9fc56bb69d5e19"
};
