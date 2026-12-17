const list = document.querySelector("#scenario-list");
const toast = document.querySelector("#toast");

function chatUrl(prompt) {
  return `https://chatgpt.com/?q=${encodeURIComponent(prompt)}`;
}

(window.YEAR_PROMPTS || []).forEach((item, index) => {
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
