const list = document.querySelector("#scenario-list");
const toast = document.querySelector("#toast");

function chatUrl(prompt) {
  return `https://chatgpt.com/?q=${encodeURIComponent(prompt)}`;
}

window.YEAR_PROMPTS.forEach((item, index) => {
  const details = document.createElement("details");
  details.className = "scenario";
  details.innerHTML = `
    <summary>
      <span class="number">${String(index + 1).padStart(2, "0")}</span>
      <span><h3>${item.title}</h3><p class="tagline">${item.tagline}</p></span>
      <span class="plus" aria-hidden="true"></span>
    </summary>
    <div class="scenario-body">
      <p>${item.description}</p>
      <div class="actions">
        <a class="primary" href="${chatUrl(item.prompt)}" target="_blank" rel="noopener">Открыть в ChatGPT</a>
        <button class="secondary" type="button">Скопировать промпт</button>
      </div>
    </div>`;

  details.querySelector("button").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(item.prompt);
      showToast("Промпт скопирован");
    } catch {
      const area = document.createElement("textarea");
      area.value = item.prompt;
      document.body.append(area);
      area.select();
      let copied = false;
      try { copied = document.execCommand("copy"); } catch {}
      if (copied) {
        area.remove();
        showToast("Промпт скопирован");
      } else {
        area.readOnly = true;
        area.rows = 8;
        area.setAttribute("aria-label", "Промпт для ручного копирования");
        details.querySelector(".scenario-body").append(area);
        area.focus();
        area.select();
        showToast("Скопируй выделенный текст");
      }
    }
  });
  list.append(details);
});

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2200);
}

const cardForm = document.querySelector("#card-form");
const cardResults = document.querySelector("#card-results");
const cardStatus = document.querySelector("#card-status");
let cardUrls = [];

document.querySelector("#copy-card-prompt")?.addEventListener("click", async () => {
  const prompt = document.querySelector("#card-prompt");
  try {
    await navigator.clipboard.writeText(prompt.value);
    showToast("Промпт скопирован");
  } catch {
    prompt.focus();
    prompt.select();
    showToast("Скопируй выделенный текст");
  }
});

function splitChapters(text) {
  const normalized = text.replace(/\r\n/gu, "\n")
    .replace(/^\x60{3}(?:text|plaintext)?[ \t]*\n|\n\x60{3}[ \t]*$/gu, "");
  const separator = /^[ \t]*(?:---|—{3})[ \t]*$/mu;
  const heading = /\n(?=[ \t]*(?:#{1,6}[ \t]+|(?:\*\*)?\d{1,2}[.)][ \t]+))/u;
  const blocks = normalized.split(separator.test(normalized) ? separator : heading);
  const chapters = blocks.length > 1 ? blocks : normalized.split(/\n[ \t]*\n+/u);
  return chapters.map((chapter) => chapter.trim()).filter(Boolean);
}

function wrapCardText(ctx, text, width) {
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/u)) {
    const joined = line ? line + " " + word : word;
    if (ctx.measureText(joined).width <= width) {
      line = joined;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const character of word) {
      if (ctx.measureText(line + character).width > width) {
        lines.push(line);
        line = "";
      }
      line += character;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function makeCard(canvas, lines, index, total) {
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#F3EFE7";
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = "#7E2948";
  ctx.font = "600 78px Literata, Georgia, serif";
  ctx.fillText("Вот это год!", 96, 175);
  ctx.fillRect(96, 225, 888, 2);
  ctx.fillStyle = "#14283E";
  ctx.font = "600 54px Literata, Georgia, serif";
  const heading = wrapCardText(ctx, lines[0], 888);
  heading.forEach((line, i) => ctx.fillText(line, 96, 330 + i * 68));
  const bodyTop = 365 + heading.length * 68;
  let size = 40;
  let body;
  do {
    ctx.font = '400 ' + size + 'px "Golos Text", sans-serif';
    body = wrapCardText(ctx, lines[1], 888);
    if (bodyTop + (body.length - 1) * size * 1.4 <= 1150) break;
    size -= 2;
  } while (size >= 30);
  if (size < 30) throw new Error("Текст карточки №" + index + " слишком длинный. Сократи пояснение.");
  body.forEach((line, i) => ctx.fillText(line, 96, bodyTop + i * size * 1.4));
  ctx.fillStyle = "#7E2948";
  ctx.fillRect(96, 1195, 888, 2);
  ctx.font = '600 26px "Golos Text", sans-serif';
  ctx.fillText("ИИ в деле · " + index + " / " + total, 96, 1244);
  ctx.fillText("kat-burylova.github.io/vot-eto-god", 96, 1285);
}

cardForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = document.querySelector("#card-text").value.trim();
  if (!text) {
    cardStatus.textContent = "Вставь текст итогов.";
    return;
  }
  const button = cardForm.querySelector("button");
  button.disabled = true;
  cardStatus.textContent = "Готовлю карточки…";
  const nextUrls = [];
  try {
    const fonts = Promise.allSettled([
      Promise.resolve().then(() => document.fonts.load('600 54px Literata', text)),
      Promise.resolve().then(() => document.fonts.load('400 40px "Golos Text"', text))
    ]);
    await Promise.race([fonts, new Promise((resolve) => setTimeout(resolve, 1800))]);
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const pages = splitChapters(text).map((chapter) => {
      const [heading, ...body] = chapter.split(/\r?\n/u)
        .map((line) => line.replace(/^\s*#{1,6}\s+/u, "").replace(/\*\*(.+?)\*\*/gu, "$1").trim())
        .filter(Boolean);
      return [heading || "", body.join(" ")];
    });
    if (pages.length > 10) {
      cardStatus.textContent = "Нашла " + pages.length + " карточек. Оставь до десяти и попробуй снова.";
      return;
    }
    const incomplete = pages.findIndex(([heading, body]) => !heading || !body);
    if (!pages.length || incomplete >= 0) {
      cardStatus.textContent = "Проверь карточку №" + (incomplete + 1 || 1) + ". Тезис и пояснение должны быть на отдельных строках. Между карточками оставь пустую строку.";
      return;
    }
    const previews = document.createDocumentFragment();
    for (const [i, page] of pages.entries()) {
      makeCard(canvas, page, i + 1, pages.length);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("PNG export failed");
      const url = URL.createObjectURL(blob);
      nextUrls.push(url);
      const figure = document.createElement("figure");
      figure.className = "card-preview";
      const image = new Image();
      image.src = url;
      image.alt = page.join(" ").trim();
      const download = document.createElement("a");
      download.href = url;
      download.download = "vot-eto-god-" + (i + 1) + ".png";
      download.textContent = "Скачать PNG №" + (i + 1);
      figure.append(image, download);
      previews.append(figure);
    }
    cardResults.replaceChildren(previews);
    cardUrls.forEach((url) => URL.revokeObjectURL(url));
    cardUrls = nextUrls;
    cardStatus.textContent = "Карточек готово: " + pages.length;
  } catch (error) {
    nextUrls.forEach((url) => URL.revokeObjectURL(url));
    cardStatus.textContent = error.message.startsWith("Текст карточки")
      ? error.message
      : "Браузер не смог создать PNG. Попробуй открыть сайт в Safari или Chrome.";
  } finally {
    button.disabled = false;
  }
});
