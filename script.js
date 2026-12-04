// ================= 1. SÁNG / TỐI =================
const themeBtn = document.getElementById("themeBtn");
if (localStorage.getItem("theme") === "light") {
  document.body.classList.add("light-mode");
  themeBtn.textContent = "🌙 Tối";
}

themeBtn.addEventListener("click", () => {
  document.body.classList.toggle("light-mode");
  const isLight = document.body.classList.contains("light-mode");
  themeBtn.textContent = isLight ? "🌙 Tối" : "☀️ Sáng";
  localStorage.setItem("theme", isLight ? "light" : "dark");
});

// ================= 2. WIDGET THỜI TIẾT =================
const weatherTemp = document.getElementById("weatherTemp");
const weatherCity = document.getElementById("weatherCity");
const weatherIcon = document.getElementById("weatherIcon");
const weatherForm = document.getElementById("weatherForm");
const cityInput = document.getElementById("cityInput");

function getWeatherEmoji(code) {
  if (code === 0) return "☀️";
  if (code <= 3) return "⛅";
  if (code <= 48) return "🌫️";
  if (code <= 67) return "🌧️";
  if (code <= 77) return "❄️";
  return "⛈️";
}

async function fetchWeather(cityName = "Da Nang") {
  try {
    weatherCity.textContent = "Đang tìm...";
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityName)}&count=1&language=vi&format=json`
    );
    const geoData = await geoRes.json();

    if (!geoData.results || geoData.results.length === 0) {
      weatherCity.textContent = "Không thấy";
      weatherTemp.textContent = "--°C";
      return;
    }

    const { latitude, longitude, name } = geoData.results[0];
    const weatherRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`
    );
    const weatherData = await weatherRes.json();
    const current = weatherData.current_weather;

    weatherTemp.textContent = `${Math.round(current.temperature)}°C`;
    weatherCity.textContent = name;
    weatherIcon.textContent = getWeatherEmoji(current.weathercode);
  } catch {
    weatherCity.textContent = "Lỗi mạng";
  }
}

weatherForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const city = cityInput.value.trim();
  if (city) {
    fetchWeather(city);
    cityInput.value = "";
  }
});
fetchWeather("Da Nang");

// ================= 3. NGÂN HÀNG CÂU TỰ SINH =================
const SENTENCE_POOL = {
  vi: [
    "Lập trình là nghệ thuật biến những ý tưởng phức tạp thành dòng lệnh đơn giản.",
    "Kiên trì luyện tập mỗi ngày sẽ giúp tốc độ gõ phím của bạn tăng lên rõ rệt.",
    "Công nghệ thông tin luôn thay đổi nên khả năng tự học là kỹ năng quan trọng nhất.",
    "Một đoạn mã sạch sẽ dễ đọc hơn rất nhiều khi làm việc chung trong một nhóm lớn.",
    "Kiểm thử phần mềm kỹ lưỡng giúp phát hiện sớm các lỗi tiềm ẩn trước khi bàn giao.",
    "Dữ liệu lớn và trí tuệ nhân tạo đang mở ra nhiều cơ hội mới cho sinh viên ngành IT.",
    "Quản lý thời gian hợp lý giúp bạn cân bằng tốt giữa việc học và thực hành dự án.",
    "Sử dụng Git và GitHub thành thạo là yêu cầu cơ bản khi tham gia bất kỳ dự án nào.",
    "Đà Nẵng là một thành phố năng động với rất nhiều công ty công nghệ đang phát triển."
  ],
  en: [
    "Clean code always looks like it was written by someone who cares about simplicity.",
    "Consistent daily practice improves both typing speed and accuracy over time.",
    "JavaScript empowers developers to build dynamic web applications in the browser.",
    "Good problem solving skills matter more than memorizing every syntax detail.",
    "Version control with Git makes team collaboration safer and much more organized.",
    "Debugging teaches patience and helps you understand how systems actually work.",
    "Small projects built with care can showcase your real abilities to recruiters."
  ],
  code: [
    "def calc_wpm(chars, sec): return round((chars / 5) / (sec / 60))",
    "for idx, val in enumerate(items): print(idx, val)",
    "scores = sorted(data, key=lambda x: x['score'], reverse=True)",
    "with open('scores.json', 'r', encoding='utf-8') as f: data = json.load(f)",
    "X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2)",
    "class Bird: def __init__(self, x, y): self.x = x; self.y = y"
  ]
};

function generateWords(mode) {
  const pool = [...SENTENCE_POOL[mode]];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const count = mode === "code" ? 2 : 3;
  return pool.slice(0, count).join(" ").split(" ");
}

// ================= 4. CHẤM ĐIỂM THEO TỪ (KHÔNG BỊ LỆCH) =================
const wordsBox = document.getElementById("wordsBox");
const wordInput = document.getElementById("wordInput");
const timerEl = document.getElementById("timer");
const wpmEl = document.getElementById("wpm");
const accuracyEl = document.getElementById("accuracy");
const bestWpmEl = document.getElementById("bestWpm");
const progressBar = document.getElementById("progressBar");
const restartBtn = document.getElementById("restartBtn");
const historyBody = document.getElementById("historyBody");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");
const modeButtons = document.querySelectorAll(".pill");

const TOTAL_TIME = 60;
let currentMode = "vi";
let timeLeft = TOTAL_TIME;
let timerInterval = null;
let isStarted = false;

let words = [];
let wordIndex = 0;
let correctWords = 0;
let totalWordsTyped = 0;
let correctChars = 0;

let bestWpm = Number(localStorage.getItem("best_wpm") || 0);
bestWpmEl.textContent = bestWpm;

function loadNewBlock() {
  words = generateWords(currentMode);
  wordIndex = 0;
  wordsBox.innerHTML = "";

  words.forEach((word, i) => {
    const span = document.createElement("span");
    span.className = "word" + (i === 0 ? " active" : "");
    span.textContent = word;
    wordsBox.appendChild(span);
  });
}

function updateMetrics() {
  const elapsed = TOTAL_TIME - timeLeft;
  const wpm = elapsed > 0 ? Math.round((correctChars / 5) / (elapsed / 60)) : 0;
  const acc = totalWordsTyped > 0 ? Math.round((correctWords / totalWordsTyped) * 100) : 100;

  wpmEl.textContent = wpm;
  accuracyEl.textContent = `${acc}%`;
}

function resetTest() {
  clearInterval(timerInterval);
  timeLeft = TOTAL_TIME;
  isStarted = false;
  correctWords = 0;
  totalWordsTyped = 0;
  correctChars = 0;

  timerEl.textContent = `${timeLeft}s`;
  wpmEl.textContent = "0";
  accuracyEl.textContent = "100%";
  progressBar.style.width = "100%";
  wordInput.value = "";
  wordInput.disabled = false;

  loadNewBlock();
  wordInput.focus();
}

function finishTest() {
  clearInterval(timerInterval);
  wordInput.disabled = true;
  updateMetrics();

  const finalWpm = Number(wpmEl.textContent);
  const finalAcc = parseInt(accuracyEl.textContent, 10);

  if (finalWpm > bestWpm) {
    bestWpm = finalWpm;
    localStorage.setItem("best_wpm", bestWpm);
    bestWpmEl.textContent = bestWpm;
  }
  if (totalWordsTyped > 0) {
    saveHistory(finalWpm, finalAcc);
  }
}

function startTimerIfNeeded() {
  if (isStarted) return;
  isStarted = true;
  timerInterval = setInterval(() => {
    timeLeft--;
    timerEl.textContent = `${timeLeft}s`;
    progressBar.style.width = `${(timeLeft / TOTAL_TIME) * 100}%`;
    updateMetrics();

    if (timeLeft <= 0) {
      finishTest();
    }
  }, 1000);
}

// Xử lý khi người dùng gõ và bấm Space để chốt từ
wordInput.addEventListener("input", () => {
  startTimerIfNeeded();

  const val = wordInput.value;
  if (val.endsWith(" ")) {
    const typedWord = val.trim();
    wordInput.value = "";
    if (!typedWord) return;

    const spans = wordsBox.querySelectorAll(".word");
    const targetWord = words[wordIndex];

    spans[wordIndex].classList.remove("active");
    totalWordsTyped++;

    if (typedWord === targetWord) {
      spans[wordIndex].classList.add("correct");
      correctWords++;
      correctChars += targetWord.length + 1;
    } else {
      spans[wordIndex].classList.add("incorrect");
    }

    wordIndex++;
    updateMetrics();

    // Hết đoạn mà vẫn còn giờ -> tự sinh đoạn mới ngay lập tức
    if (wordIndex >= words.length) {
      loadNewBlock();
    } else {
      spans[wordIndex].classList.add("active");
    }
  }
});

// Chọn chế độ
modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    modeButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentMode = btn.dataset.mode;
    resetTest();
  });
});

restartBtn.addEventListener("click", resetTest);

// ================= 5. LỊCH SỬ GÕ =================
function renderHistory() {
  const history = JSON.parse(localStorage.getItem("typing_history") || "[]");
  if (history.length === 0) {
    historyBody.innerHTML = `<tr><td colspan="4" class="empty-msg">Chưa có dữ liệu — hãy thử gõ 1 lượt nhé!</td></tr>`;
    return;
  }
  historyBody.innerHTML = history
    .map(
      (item) => `
      <tr>
        <td>${item.time}</td>
        <td>${item.mode}</td>
        <td><strong>${item.wpm} WPM</strong></td>
        <td>${item.accuracy}%</td>
      </tr>`
    )
    .join("");
}

function saveHistory(wpm, accuracy) {
  const modeNames = { vi: "Tiếng Việt", en: "Tiếng Anh", code: "Python" };
  const history = JSON.parse(localStorage.getItem("typing_history") || "[]");
  const now = new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

  history.unshift({ time: now, mode: modeNames[currentMode], wpm, accuracy });
  localStorage.setItem("typing_history", JSON.stringify(history.slice(0, 5)));
  renderHistory();
}

clearHistoryBtn.addEventListener("click", () => {
  localStorage.removeItem("typing_history");
  renderHistory();
});

renderHistory();
resetTest();