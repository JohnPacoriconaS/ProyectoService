import type { LogoutCompletion, LogoutResult, WidgetOptions, WidgetRuntime } from "./widget-types.js";
export function createWidget(options: WidgetOptions, onComplete: LogoutCompletion | undefined, runtime: WidgetRuntime) {
  if (onComplete) runtime.addCompletion(onComplete);
  if (runtime.isWidgetActive()) return;

  const host = document.createElement("div");
  host.setAttribute("data-satisfaccion-widget-host", "");
  const shadow = host.attachShadow({ mode: "open" });
  runtime.setWidgetHost(host);
  const container = document.createElement("div");
  container.id = "satisfaccion-widget";
  container.innerHTML = `
    <style>
      :host {
        position: fixed; inset: 0; z-index: 999999; display: grid;
        place-items: center; padding: 16px;
        background: rgba(9, 25, 43, .32);
        -webkit-backdrop-filter: blur(6px);
        backdrop-filter: blur(6px);
      }
      #satisfaccion-widget {
        position: relative; width: min(420px, calc(100vw - 32px)); color: #0d2e5c;
        max-height: calc(100vh - 32px); max-height: calc(100dvh - 32px);
        overflow-y: auto; overscroll-behavior: contain;
        --sat-ink: #0d2e5c; --sat-muted: #647a98; --sat-border: #dce5f1;
        --sat-accent: #284d68; --sat-card: #fff;
        font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        -webkit-font-smoothing: antialiased; isolation: isolate;
      }
      #satisfaccion-widget * { box-sizing: border-box; }
      #satisfaccion-widget .sat-card {
        position: relative; overflow: hidden; border: 1px solid var(--sat-border); border-radius: 14px;
        padding: 22px; background: var(--sat-card);
        box-shadow: 0 12px 36px rgba(25,42,56,.14), 0 2px 6px rgba(25,42,56,.05);
      }
      #satisfaccion-widget .sat-title {
        margin: 0; color: var(--sat-ink); font: 650 21px/1.25 Inter, ui-sans-serif, system-ui, sans-serif; letter-spacing: -.02em;
      }
      #satisfaccion-widget .sat-description { margin: 7px 0 15px; color: var(--sat-muted); font-size: 12px; line-height: 1.55; }
      #satisfaccion-widget .sat-rating-label, #satisfaccion-widget .sat-comment-label {
        display: block; margin-bottom: 8px; color: var(--sat-ink); font-size: 10px; font-weight: 700;
      }
      #satisfaccion-widget .sat-comment-label span { color: var(--sat-muted); font-weight: 400; }
      #satisfaccion-widget .sat-scores { display: flex; gap: 5px; margin: 7px 0 0; }
      #satisfaccion-widget .sat-score {
        appearance: none; display: flex; min-width: 0; min-height: 66px; flex: 1 1 0;
        flex-direction: column; align-items: center; justify-content: center; gap: 7px;
        border: 1px solid transparent; border-radius: 8px; padding: 5px 1px;
        color: var(--sat-muted); background: transparent; cursor: pointer; font: inherit;
        transition: border-color 140ms ease, background 140ms ease;
      }
      #satisfaccion-widget .sat-score:hover:not(:disabled) { border-color: #c5d0d8; background: #f5f7f8; }
      #satisfaccion-widget .sat-score[aria-pressed="true"] { border-color: var(--sat-accent); background: #f1f5f7; }
      #satisfaccion-widget .sat-score:disabled { cursor: wait; }
      #satisfaccion-widget .sat-score-face {
        display: block; width: 36px; height: 36px; flex: none; color: var(--face-color);
        transform-origin: center; transition: transform 180ms ease, color 160ms ease;
        animation: sat-face-in 420ms both;
      }
      #satisfaccion-widget .sat-score:nth-child(2) .sat-score-face { animation-delay: 45ms; }
      #satisfaccion-widget .sat-score:nth-child(3) .sat-score-face { animation-delay: 90ms; }
      #satisfaccion-widget .sat-score:nth-child(4) .sat-score-face { animation-delay: 135ms; }
      #satisfaccion-widget .sat-score:nth-child(5) .sat-score-face { animation-delay: 180ms; }
      #satisfaccion-widget .sat-score:hover:not(:disabled) .sat-score-face { transform: translateY(-3px) rotate(-7deg) scale(1.14); }
      #satisfaccion-widget .sat-score[aria-pressed="true"] .sat-score-face {
        color: var(--face-color); transform: scale(1.12); animation: sat-face-selected 420ms cubic-bezier(.2,.8,.25,1.2);
      }
      #satisfaccion-widget .sat-score-label { max-width: 100%; color: inherit; font-size: 9px; line-height: 1.1; text-align: center; }
      #satisfaccion-widget .sat-score[aria-pressed="true"] .sat-score-label { color: var(--sat-ink); font-weight: 700; }
      #satisfaccion-widget .sat-rating-hint { margin: 8px 0 0; color: var(--sat-muted); font-size: 9px; line-height: 1.4; text-align: center; }
      #satisfaccion-widget .sat-score:focus-visible,
      #satisfaccion-widget .sat-skip:focus-visible, #satisfaccion-widget .sat-comment:focus-visible {
        outline: 2px solid var(--sat-accent); outline-offset: 2px;
      }
      #satisfaccion-widget .sat-comment {
        display: block; width: 100%; min-height: 70px; border: 1px solid var(--sat-border); border-radius: 9px;
        padding: 10px 11px; color: var(--sat-ink); background: #fbfdff; font: inherit; font-size: 11px; line-height: 1.5; outline: none; resize: vertical;
      }
      #satisfaccion-widget .sat-comment::placeholder { color: #8b9bb0; }
      #satisfaccion-widget .sat-comment:focus { border-color: var(--sat-accent); box-shadow: 0 0 0 3px rgba(40,77,104,.12); }
      #satisfaccion-widget .sat-comment-section { margin-bottom: 17px; }
      #satisfaccion-widget .sat-comment-label { margin-bottom: 7px; }
      #satisfaccion-widget .sat-skip {
        appearance: none; display: block; width: fit-content; margin: 10px auto 0; border: 0; padding: 5px 8px;
        color: var(--sat-muted); background: transparent; cursor: pointer; font: inherit; font-size: 10px;
      }
      #satisfaccion-widget .sat-skip:hover { color: var(--sat-ink); text-decoration: underline; }
      #satisfaccion-widget .sat-feedback { margin: 9px 0 0; color: #9c443b; font-size: 10px; line-height: 1.45; }
      #satisfaccion-widget .sat-success { padding: 18px 4px 12px; text-align: center; }
      #satisfaccion-widget .sat-success-mark {
        display: grid; width: 40px; height: 40px; place-items: center; margin: 0 auto 14px; border-radius: 50%;
        color: #2f704d; background: #eaf3e9; font-size: 18px;
      }
      #satisfaccion-widget .sat-success h2 { margin: 0; color: var(--sat-ink); font: 700 22px Inter, ui-sans-serif, system-ui, sans-serif; }
      #satisfaccion-widget .sat-success p { margin: 7px 0 0; color: var(--sat-muted); font-size: 11px; }
      @keyframes sat-face-in { from { opacity: 0; transform: translateY(5px) scale(.82); } to { opacity: 1; transform: translateY(0) scale(1); } }
      @keyframes sat-face-selected { 0% { transform: scale(.88) rotate(0); } 48% { transform: scale(1.22) rotate(-8deg); } 76% { transform: scale(1.06) rotate(4deg); } 100% { transform: scale(1.12) rotate(0); } }
      @media (max-width: 420px) {
        :host { padding: 12px; }
        #satisfaccion-widget { width: calc(100vw - 24px); }
        #satisfaccion-widget .sat-card { padding: 16px; }
        #satisfaccion-widget .sat-score { gap: 6px; }
        #satisfaccion-widget .sat-score-face { width: 33px; height: 33px; }
        #satisfaccion-widget .sat-score-label { font-size: 8px; }
      }
      @media (prefers-reduced-motion: reduce) {
        #satisfaccion-widget *, #satisfaccion-widget .sat-score { animation-duration: .01ms !important; transition-duration: .01ms !important; }
      }
    </style>
    <div class="sat-card" role="dialog" aria-labelledby="sat-title" aria-describedby="sat-description">
      <h2 id="sat-title" class="sat-title" tabindex="-1">¿Qué te pareció el servicio?</h2>
      <p id="sat-description" class="sat-description">Tu opinión nos ayuda a mejorar la atención.</p>
      <div class="sat-comment-section">
        <label class="sat-comment-label" for="sat-comment">Comentario <span>(opcional)</span></label>
        <textarea id="sat-comment" class="sat-comment" placeholder="Escribe aquí tu comentario." rows="3" maxlength="1000"></textarea>
      </div>
      <span class="sat-rating-label">Califica tu experiencia</span>
      <div class="sat-scores" role="group" aria-label="Califica tu experiencia">
        <button type="button" class="sat-score" data-rating="1" aria-label="Muy malo" aria-pressed="false" style="--face-color:#c95b55;--face-bg:#fff1ef">
          <svg class="sat-score-face" viewBox="0 0 36 36" fill="none" aria-hidden="true"><circle cx="18" cy="18" r="15" fill="var(--face-bg)" stroke="currentColor" stroke-width="1.7"/><circle cx="13" cy="15" r="1.35" fill="#344c5d"/><circle cx="23" cy="15" r="1.35" fill="#344c5d"/><path d="M12 25c2-5 10-5 12 0" stroke="#344c5d" stroke-width="1.8" stroke-linecap="round"/></svg><span class="sat-score-label">Muy malo</span>
        </button>
        <button type="button" class="sat-score" data-rating="2" aria-label="Malo" aria-pressed="false" style="--face-color:#df8748;--face-bg:#fff5e9">
          <svg class="sat-score-face" viewBox="0 0 36 36" fill="none" aria-hidden="true"><circle cx="18" cy="18" r="15" fill="var(--face-bg)" stroke="currentColor" stroke-width="1.7"/><circle cx="13" cy="15" r="1.35" fill="#344c5d"/><circle cx="23" cy="15" r="1.35" fill="#344c5d"/><path d="M12 23c2-2.5 10-2.5 12 0" stroke="#344c5d" stroke-width="1.8" stroke-linecap="round"/></svg><span class="sat-score-label">Malo</span>
        </button>
        <button type="button" class="sat-score" data-rating="3" aria-label="Regular" aria-pressed="false" style="--face-color:#c09a32;--face-bg:#fff9df">
          <svg class="sat-score-face" viewBox="0 0 36 36" fill="none" aria-hidden="true"><circle cx="18" cy="18" r="15" fill="var(--face-bg)" stroke="currentColor" stroke-width="1.7"/><circle cx="13" cy="15" r="1.35" fill="#344c5d"/><circle cx="23" cy="15" r="1.35" fill="#344c5d"/><path d="M12 23h12" stroke="#344c5d" stroke-width="1.8" stroke-linecap="round"/></svg><span class="sat-score-label">Regular</span>
        </button>
        <button type="button" class="sat-score" data-rating="4" aria-label="Bueno" aria-pressed="false" style="--face-color:#62a36e;--face-bg:#eff8ee">
          <svg class="sat-score-face" viewBox="0 0 36 36" fill="none" aria-hidden="true"><circle cx="18" cy="18" r="15" fill="var(--face-bg)" stroke="currentColor" stroke-width="1.7"/><circle cx="13" cy="15" r="1.35" fill="#344c5d"/><circle cx="23" cy="15" r="1.35" fill="#344c5d"/><path d="M12 22c2 2.5 10 2.5 12 0" stroke="#344c5d" stroke-width="1.8" stroke-linecap="round"/></svg><span class="sat-score-label">Bueno</span>
        </button>
        <button type="button" class="sat-score" data-rating="5" aria-label="Muy bueno" aria-pressed="false" style="--face-color:#328a61;--face-bg:#eaf6ed">
          <svg class="sat-score-face" viewBox="0 0 36 36" fill="none" aria-hidden="true"><circle cx="18" cy="18" r="15" fill="var(--face-bg)" stroke="currentColor" stroke-width="1.7"/><circle cx="13" cy="15" r="1.35" fill="#344c5d"/><circle cx="23" cy="15" r="1.35" fill="#344c5d"/><path d="M12 21c2 5 10 5 12 0" stroke="#344c5d" stroke-width="1.8" stroke-linecap="round"/></svg><span class="sat-score-label">Muy bueno</span>
        </button>
      </div>
      <p class="sat-rating-hint">Selecciona una opción para enviar tu respuesta.</p>
      <p class="sat-feedback" role="alert" hidden></p>
      <button type="button" class="sat-skip">Omitir por ahora</button>
    </div>
  `;

  shadow.appendChild(container);
  document.body.appendChild(host);
  if (options.allowSkip === false) container.querySelector(".sat-skip")?.remove();
  if (options.allowComments === false) container.querySelector(".sat-comment-section")?.remove();

  const feedback = container.querySelector<HTMLParagraphElement>(".sat-feedback");
  const scores = container.querySelectorAll<HTMLButtonElement>(".sat-score");
  const skipButton = container.querySelector<HTMLButtonElement>(".sat-skip");

  async function submitRating(score: HTMLButtonElement) {
    if (Array.from(scores).some((item) => item.disabled)) return;

    const rating = Number(score.dataset.rating);
    scores.forEach((item) => {
      item.setAttribute("aria-pressed", String(item === score));
      item.disabled = true;
    });
    if (skipButton) skipButton.disabled = true;
    if (feedback) {
      feedback.textContent = "Enviando tu opinión…";
      feedback.removeAttribute("hidden");
    }

    const comment = container.querySelector<HTMLTextAreaElement>(".sat-comment");
    try {
      const response = await runtime.requestWithUserAuth(options, options.apiUrl + "/evaluations/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating,
          comment: comment?.value.trim() || undefined,
          trigger: options.trigger,
          sessionId: options.sessionId,
        }),
      });
      if (!response.ok) {
        if (feedback) {
          feedback.textContent = "No se pudo enviar la opinión. Inténtalo de nuevo.";
          feedback.removeAttribute("hidden");
        }
        scores.forEach((item) => { item.disabled = false; });
        if (skipButton) skipButton.disabled = false;
        return;
      }

      const card = container.querySelector<HTMLDivElement>(".sat-card");
      if (card) {
        card.innerHTML = '<div class="sat-success" role="status"><span class="sat-success-mark" aria-hidden="true">✓</span><h2>Gracias por compartir tu opinión</h2><p>Tu respuesta quedó registrada.</p></div>';
        window.setTimeout(() => {
          runtime.removeWidget();
          runtime.completeActiveWidget("submitted");
        }, 2400);
      } else {
        runtime.removeWidget();
        runtime.completeActiveWidget("submitted");
      }
    } catch {
      if (feedback) {
        feedback.textContent = "No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.";
        feedback.removeAttribute("hidden");
      }
      scores.forEach((item) => { item.disabled = false; });
      if (skipButton) skipButton.disabled = false;
    }
  }

  scores.forEach((score) => {
    score.addEventListener("click", () => { void submitRating(score); });
  });

  container.querySelector(".sat-skip")?.addEventListener("click", async () => {
    if (options.allowSkip === false) return;
    if (Array.from(scores).some((item) => item.disabled) || skipButton?.disabled) return;
    scores.forEach((item) => { item.disabled = true; });
    if (skipButton) skipButton.disabled = true;
    if (feedback) {
      feedback.textContent = "Guardando tu respuesta…";
      feedback.removeAttribute("hidden");
    }
    try {
      const response = await runtime.requestWithUserAuth(options, `${options.apiUrl}/evaluations/interaction`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "SKIPPED", trigger: options.trigger, sessionId: options.sessionId }),
      });
      if (!response.ok) {
        scores.forEach((item) => { item.disabled = false; });
        if (skipButton) skipButton.disabled = false;
        if (feedback) {
          feedback.textContent = "No se pudo omitir ahora. Inténtalo de nuevo.";
          feedback.removeAttribute("hidden");
        }
        return;
      }
      runtime.removeWidget();
      runtime.completeActiveWidget("skipped");
    } catch {
      scores.forEach((item) => { item.disabled = false; });
      if (skipButton) skipButton.disabled = false;
      if (feedback) {
        feedback.textContent = "No se pudo conectar. Inténtalo de nuevo.";
        feedback.removeAttribute("hidden");
      }
    }
  });

  scores[0]?.focus();
}
