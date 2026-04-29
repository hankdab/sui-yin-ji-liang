const holidayCalendar = {
  2026: {
    holidays: [
      { name: "元旦", start: "2026-01-01", end: "2026-01-03" },
      { name: "春节", start: "2026-02-15", end: "2026-02-23" },
      { name: "清明节", start: "2026-04-04", end: "2026-04-06" },
      { name: "劳动节", start: "2026-05-01", end: "2026-05-05" },
      { name: "端午节", start: "2026-06-19", end: "2026-06-21" },
      { name: "中秋节", start: "2026-09-25", end: "2026-09-27" },
      { name: "国庆节", start: "2026-10-01", end: "2026-10-07" }
    ],
    makeupWorkdays: [
      "2026-01-04",
      "2026-02-14",
      "2026-02-28",
      "2026-05-09",
      "2026-09-20",
      "2026-10-10"
    ]
  }
};

const storageKey = "silver-pay-dashboard-extension-v1";
const ounceToGram = 31.1034768;
const liangInGram = 50;
const dayMs = 24 * 60 * 60 * 1000;

const state = {
  settings: {
    monthlySalary: 10000,
    workMode: "double",
    dailyHours: 8,
    silverPrice: 8.6
  },
  session: {
    clockInAt: null,
    clockOutAt: null
  },
  silverMeta: {
    source: "银价：备用估算",
    updated: "等待刷新"
  }
};

const els = {
  weekday: document.querySelector("#weekday"),
  clock: document.querySelector("#clock"),
  dateLine: document.querySelector("#dateLine"),
  workStatus: document.querySelector("#workStatus"),
  elapsedLabel: document.querySelector("#elapsedLabel"),
  earnedAmount: document.querySelector("#earnedAmount"),
  silverGram: document.querySelector("#silverGram"),
  silverLiang: document.querySelector("#silverLiang"),
  hourlyRate: document.querySelector("#hourlyRate"),
  minuteRate: document.querySelector("#minuteRate"),
  dailyPay: document.querySelector("#dailyPay"),
  monthWorkdays: document.querySelector("#monthWorkdays"),
  progressDial: document.querySelector("#progressDial"),
  progressPercent: document.querySelector("#progressPercent"),
  monthlySalary: document.querySelector("#monthlySalary"),
  dailyHours: document.querySelector("#dailyHours"),
  silverPrice: document.querySelector("#silverPrice"),
  modeDouble: document.querySelector("#modeDouble"),
  modeSingle: document.querySelector("#modeSingle"),
  monthMetaTitle: document.querySelector("#monthMetaTitle"),
  monthMetaValue: document.querySelector("#monthMetaValue"),
  monthMetaRest: document.querySelector("#monthMetaRest"),
  saveState: document.querySelector("#saveState"),
  silverSource: document.querySelector("#silverSource"),
  silverUpdated: document.querySelector("#silverUpdated"),
  clockInBtn: document.querySelector("#clockInBtn"),
  clockOutBtn: document.querySelector("#clockOutBtn"),
  resetDayBtn: document.querySelector("#resetDayBtn"),
  refreshSilverBtn: document.querySelector("#refreshSilverBtn"),
  locateBtn: document.querySelector("#locateBtn"),
  addressLine: document.querySelector("#addressLine"),
  coordLine: document.querySelector("#coordLine"),
  weatherTemp: document.querySelector("#weatherTemp"),
  weatherText: document.querySelector("#weatherText"),
  weatherTip: document.querySelector("#weatherTip"),
  holidayName: document.querySelector("#holidayName"),
  holidayCountdown: document.querySelector("#holidayCountdown"),
  holidayFocusName: document.querySelector("#holidayFocusName"),
  holidayLength: document.querySelector("#holidayLength"),
  holidayRemain: document.querySelector("#holidayRemain"),
  holidayDateRange: document.querySelector("#holidayDateRange"),
  holidayTip: document.querySelector("#holidayTip")
};

async function readPersistentState() {
  if (globalThis.chrome?.storage?.local) {
    const saved = await chrome.storage.local.get([storageKey]);
    return saved[storageKey] || null;
  }

  const raw = localStorage.getItem(storageKey);
  return raw ? JSON.parse(raw) : null;
}

async function writePersistentState() {
  if (globalThis.chrome?.storage?.local) {
    await chrome.storage.local.set({ [storageKey]: state });
    return;
  }

  localStorage.setItem(storageKey, JSON.stringify(state));
}

async function loadState() {
  try {
    const saved = await readPersistentState();
    if (!saved) return;
    Object.assign(state.settings, saved.settings || {});
    Object.assign(state.session, saved.session || {});
    Object.assign(state.silverMeta, saved.silverMeta || {});
  } catch {
    if (globalThis.chrome?.storage?.local) {
      await chrome.storage.local.remove(storageKey);
    } else {
      localStorage.removeItem(storageKey);
    }
  }
}

async function saveState() {
  await writePersistentState();
  els.saveState.textContent = "已保存";
}

function numberFromInput(input, fallback) {
  const value = Number(input.value);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function syncInputsFromState() {
  els.monthlySalary.value = state.settings.monthlySalary;
  els.dailyHours.value = state.settings.dailyHours;
  els.silverPrice.value = state.settings.silverPrice;
  els.modeDouble.checked = state.settings.workMode === "double";
  els.modeSingle.checked = state.settings.workMode === "single";
  els.silverSource.textContent = state.silverMeta.source;
  els.silverUpdated.textContent = state.silverMeta.updated;
}

async function readSettings() {
  state.settings.monthlySalary = numberFromInput(els.monthlySalary, 0);
  state.settings.dailyHours = numberFromInput(els.dailyHours, 8);
  state.settings.silverPrice = numberFromInput(els.silverPrice, 8.6);
  state.settings.workMode = els.modeSingle.checked ? "single" : "double";
  await saveState();
}

function money(value) {
  return `¥${value.toFixed(2)}`;
}

function pad(value) {
  return String(value).padStart(2, "0");
}

function formatDateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parseDateOnly(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatDuration(seconds) {
  const safe = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${pad(hours)}:${pad(minutes)}:${pad(secs)}`;
}

function updateClock(now = new Date()) {
  els.weekday.textContent = new Intl.DateTimeFormat("zh-CN", { weekday: "long" }).format(now);
  els.clock.textContent = new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  }).format(now);
  els.dateLine.textContent = new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(now);
}

function getCalendar(year) {
  return holidayCalendar[year] || { holidays: [], makeupWorkdays: [] };
}

function getMonthWorkStats(now = new Date()) {
  const year = now.getFullYear();
  const month = now.getMonth();
  const calendar = getCalendar(year);
  const makeupSet = new Set(calendar.makeupWorkdays);
  const holidays = calendar.holidays.map((item) => ({
    ...item,
    startDate: parseDateOnly(item.start),
    endDate: parseDateOnly(item.end)
  }));

  const totalDays = new Date(year, month + 1, 0).getDate();
  let workdays = 0;
  let restDays = 0;
  let holidayRestDays = 0;

  for (let day = 1; day <= totalDays; day += 1) {
    const date = new Date(year, month, day);
    const dateKey = formatDateKey(date);
    const dayOfWeek = date.getDay();
    const baseRest =
      state.settings.workMode === "single" ? dayOfWeek === 0 : dayOfWeek === 0 || dayOfWeek === 6;
    const isHoliday = holidays.some((holiday) => date >= holiday.startDate && date <= holiday.endDate);
    const isMakeupWorkday = makeupSet.has(dateKey);
    const isRest = !isMakeupWorkday && (isHoliday || baseRest);

    if (isRest) {
      restDays += 1;
      if (isHoliday) holidayRestDays += 1;
    } else {
      workdays += 1;
    }
  }

  return { workdays, restDays, holidayRestDays };
}

function getRates(now = new Date()) {
  const monthly = state.settings.monthlySalary;
  const dailyHours = Math.max(0.1, state.settings.dailyHours);
  const monthStats = getMonthWorkStats(now);
  const daily = monthly / Math.max(1, monthStats.workdays);
  const hourly = daily / dailyHours;

  return {
    daily,
    hourly,
    minute: hourly / 60,
    dailySeconds: dailyHours * 3600,
    monthWorkdays: monthStats.workdays,
    monthRestDays: monthStats.restDays,
    holidayRestDays: monthStats.holidayRestDays
  };
}

function getElapsedSeconds(now) {
  if (!state.session.clockInAt) return 0;
  const started = Number(state.session.clockInAt);
  const ended = state.session.clockOutAt ? Number(state.session.clockOutAt) : now.getTime();
  const rawSeconds = (ended - started) / 1000;
  return Math.min(Math.max(0, rawSeconds), getRates(now).dailySeconds);
}

function setStatus(kind) {
  els.workStatus.classList.remove("idle", "active", "done");
  els.workStatus.classList.add(kind);

  if (kind === "active") {
    els.workStatus.textContent = "计薪中";
  } else if (kind === "done") {
    els.workStatus.textContent = "已下班";
  } else {
    els.workStatus.textContent = "未打卡";
  }
}

function updateMonthMeta(now = new Date()) {
  const rates = getRates(now);
  els.monthMetaTitle.textContent = `${now.getMonth() + 1} 月实际工作日`;
  els.monthMetaValue.textContent = `${rates.monthWorkdays} 天`;
  els.monthMetaRest.textContent = `休息 ${rates.monthRestDays} 天，其中节假日 ${rates.holidayRestDays} 天`;
  els.monthWorkdays.textContent = `${rates.monthWorkdays} 天`;
}

async function updatePay(now = new Date()) {
  const rates = getRates(now);
  const elapsed = getElapsedSeconds(now);
  const reachedFullDay = state.session.clockInAt && elapsed >= rates.dailySeconds;

  if (reachedFullDay && !state.session.clockOutAt) {
    state.session.clockOutAt = Number(state.session.clockInAt) + rates.dailySeconds * 1000;
    await saveState();
  }

  const earned = rates.hourly * (elapsed / 3600);
  const silverGram = earned / Math.max(0.01, state.settings.silverPrice);
  const progress = Math.min(1, elapsed / rates.dailySeconds);

  els.elapsedLabel.textContent = formatDuration(elapsed);
  els.earnedAmount.textContent = earned.toFixed(2);
  els.silverGram.textContent = silverGram.toFixed(2);
  els.silverLiang.textContent = (silverGram / liangInGram).toFixed(3);
  els.hourlyRate.textContent = money(rates.hourly);
  els.minuteRate.textContent = money(rates.minute);
  els.dailyPay.textContent = money(rates.daily);
  els.progressPercent.textContent = `${Math.round(progress * 100)}%`;
  els.progressDial.style.setProperty("--progress", `${progress * 360}deg`);

  const isActive = Boolean(state.session.clockInAt && !state.session.clockOutAt && progress < 1);
  els.clockInBtn.disabled = Boolean(state.session.clockInAt && !state.session.clockOutAt);
  els.clockOutBtn.disabled = !isActive;
  setStatus(isActive ? "active" : state.session.clockInAt ? "done" : "idle");
  updateMonthMeta(now);
}

async function tick() {
  const now = new Date();
  updateClock(now);
  await updatePay(now);
  requestAnimationFrame(tick);
}

async function fetchJson(url, timeout = 9000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

function proxied(url) {
  return `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`;
}

async function refreshSilverPrice() {
  els.silverSource.textContent = "银价：刷新中";
  els.silverUpdated.textContent = "连接实时行情";

  try {
    const [metalData, fxData] = await Promise.all([
      fetchJson(proxied("https://api.metals.live/v1/spot/silver")),
      fetchJson(proxied("https://open.er-api.com/v6/latest/USD"))
    ]);

    const silverUsdOz = Array.isArray(metalData)
      ? Number(Object.values(metalData[0] || {})[0])
      : Number(metalData.silver);
    const usdCny = Number(fxData?.rates?.CNY);

    if (!Number.isFinite(silverUsdOz) || !Number.isFinite(usdCny)) {
      throw new Error("Invalid market data");
    }

    const cnyGram = (silverUsdOz * usdCny) / ounceToGram;
    state.settings.silverPrice = Number(cnyGram.toFixed(2));
    state.silverMeta.source = "银价：国际现货折算";
    state.silverMeta.updated = new Intl.DateTimeFormat("zh-CN", {
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    }).format(new Date());
    syncInputsFromState();
    await saveState();
  } catch {
    state.silverMeta.source = "银价：备用估算";
    state.silverMeta.updated = "接口暂不可用，可手动填写";
    syncInputsFromState();
    await saveState();
  }
}

function weatherCodeText(code) {
  const map = {
    0: "晴朗",
    1: "大部晴朗",
    2: "局部多云",
    3: "阴天",
    45: "有雾",
    48: "雾凇",
    51: "小毛雨",
    53: "毛雨",
    55: "密集毛雨",
    61: "小雨",
    63: "中雨",
    65: "大雨",
    71: "小雪",
    73: "中雪",
    75: "大雪",
    80: "阵雨",
    81: "强阵雨",
    82: "暴阵雨",
    95: "雷雨"
  };
  return map[code] || "天气变化中";
}

function weatherTip(code, temp) {
  if ([61, 63, 65, 80, 81, 82, 95].includes(code)) {
    return "有雨，路上慢一点。今天的进度不必赶，平稳落下就是收成。";
  }
  if (temp >= 30) {
    return "气温偏高，水杯放近一点。别让身体替工作扛下全部。";
  }
  if (temp <= 8) {
    return "天有点凉，先把自己照顾暖，再去接住日常的催促。";
  }
  if ([0, 1, 2].includes(code)) {
    return "天光不错，适合抬眼看一会儿远处。心放松些，手上的事也会顺一点。";
  }
  return "天气平稳，适合按自己的节奏推进。每一秒都在慢慢变成看得见的回报。";
}

function updateHolidayCard(now = new Date()) {
  const calendar = getCalendar(now.getFullYear());
  if (!calendar.holidays.length) {
    els.holidayName.textContent = "暂无假期数据";
    els.holidayCountdown.textContent = "--";
    els.holidayFocusName.textContent = "--";
    els.holidayLength.textContent = "--";
    els.holidayRemain.textContent = "--";
    els.holidayDateRange.textContent = "当前年份未录入节假日安排";
    els.holidayTip.textContent = "节假日数据缺失时，可以继续手动维护假期表。";
    return;
  }

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const list = calendar.holidays.map((item) => ({
    ...item,
    startDate: parseDateOnly(item.start),
    endDate: parseDateOnly(item.end)
  }));

  const ongoing = list.find((item) => today >= item.startDate && today <= item.endDate);
  const upcoming = list.find((item) => item.startDate >= today);
  const target = ongoing || upcoming || list[0];
  const lengthDays = Math.round((target.endDate - target.startDate) / dayMs) + 1;

  els.holidayName.textContent = target.name;
  els.holidayFocusName.textContent = target.name;
  els.holidayLength.textContent = `${lengthDays} 天`;
  els.holidayDateRange.textContent = `${target.start} 至 ${target.end}`;

  if (ongoing) {
    const remainDays = Math.round((target.endDate - today) / dayMs) + 1;
    els.holidayCountdown.textContent = `还有 ${remainDays} 天`;
    els.holidayRemain.textContent = `${remainDays} 天`;
    els.holidayTip.textContent = "假期已经到了，记得把时间还给自己一点。";
    return;
  }

  const daysLeft = Math.round((target.startDate - today) / dayMs);
  els.holidayCountdown.textContent = `还有 ${daysLeft} 天`;
  els.holidayRemain.textContent = `${daysLeft} 天`;
  els.holidayTip.textContent = "给日子留一点盼头，工位上的风也会轻一点。";
}

async function updateLocationAndWeather() {
  els.addressLine.textContent = "定位中...";
  els.coordLine.textContent = "正在获取经纬度";

  const fallbackPosition = { latitude: 31.2304, longitude: 121.4737, fallback: true };
  const position = await new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(fallbackPosition);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (result) =>
        resolve({
          latitude: result.coords.latitude,
          longitude: result.coords.longitude,
          fallback: false
        }),
      () => resolve(fallbackPosition),
      { enableHighAccuracy: true, timeout: 9000, maximumAge: 300000 }
    );
  });

  const { latitude, longitude, fallback } = position;
  els.coordLine.textContent = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}${fallback ? " · 默认城市" : ""}`;

  try {
    const geo = await fetchJson(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=zh`
    );
    const parts = [geo.city || geo.locality, geo.principalSubdivision, geo.countryName].filter(Boolean);
    els.addressLine.textContent = parts.length ? parts.join(" · ") : "当前位置";
  } catch {
    els.addressLine.textContent = fallback ? "上海 · 中国" : "当前位置";
  }

  try {
    const weather = await fetchJson(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true&timezone=auto`
    );
    const current = weather.current_weather;
    const temp = Number(current.temperature);
    const code = Number(current.weathercode);
    els.weatherTemp.textContent = `${Math.round(temp)}°`;
    els.weatherText.textContent = weatherCodeText(code);
    els.weatherTip.textContent = weatherTip(code, temp);
  } catch {
    els.weatherTemp.textContent = "--°";
    els.weatherText.textContent = "天气暂不可用";
    els.weatherTip.textContent = "天气接口暂时没连上，但今天仍然可以慢慢把工时变成碎银。";
  }
}

function bindEvents() {
  [els.monthlySalary, els.dailyHours, els.silverPrice].forEach((input) => {
    input.addEventListener("input", async () => {
      els.saveState.textContent = "保存中";
      await readSettings();
      await updatePay(new Date());
    });
  });

  [els.modeDouble, els.modeSingle].forEach((input) => {
    input.addEventListener("change", async () => {
      els.saveState.textContent = "保存中";
      await readSettings();
      await updatePay(new Date());
    });
  });

  els.clockInBtn.addEventListener("click", async () => {
    state.session.clockInAt = Date.now();
    state.session.clockOutAt = null;
    await saveState();
    await updatePay(new Date());
  });

  els.clockOutBtn.addEventListener("click", async () => {
    state.session.clockOutAt = Date.now();
    await saveState();
    await updatePay(new Date());
  });

  els.resetDayBtn.addEventListener("click", async () => {
    state.session.clockInAt = null;
    state.session.clockOutAt = null;
    await saveState();
    await updatePay(new Date());
  });

  els.refreshSilverBtn.addEventListener("click", refreshSilverPrice);
  els.locateBtn.addEventListener("click", updateLocationAndWeather);
}

async function init() {
  await loadState();
  syncInputsFromState();
  bindEvents();
  updateHolidayCard(new Date());
  updateLocationAndWeather();
  refreshSilverPrice();
  tick();
}

init();
