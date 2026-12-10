// src/widget-ui.ts
function e(e, t, n) {
	if (t && n.addCompletion(t), n.isWidgetActive()) return;
	let r = document.createElement("div");
	r.setAttribute("data-satisfaccion-widget-host", "");
	let i = r.attachShadow({ mode: "open" });
	n.setWidgetHost(r);
	let a = document.createElement("div");
	a.id = "satisfaccion-widget", a.innerHTML = "\n    <style>\n      #satisfaccion-widget {\n        position: fixed; right: 20px; bottom: 20px; z-index: 999999;\n        width: min(360px, calc(100vw - 32px)); color: #0d2e5c;\n        max-height: calc(100vh - 32px); max-height: calc(100dvh - 32px);\n        overflow-y: auto; overscroll-behavior: contain;\n        --sat-ink: #0d2e5c; --sat-muted: #647a98; --sat-border: #dce5f1;\n        --sat-accent: #284d68; --sat-card: #fff;\n        font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif;\n        -webkit-font-smoothing: antialiased; isolation: isolate;\n      }\n      #satisfaccion-widget * { box-sizing: border-box; }\n      #satisfaccion-widget .sat-card {\n        position: relative; overflow: hidden; border: 1px solid var(--sat-border); border-radius: 14px;\n        padding: 22px; background: var(--sat-card);\n        box-shadow: 0 12px 36px rgba(25,42,56,.14), 0 2px 6px rgba(25,42,56,.05);\n      }\n      #satisfaccion-widget .sat-title {\n        margin: 0; color: var(--sat-ink); font: 650 21px/1.25 Inter, ui-sans-serif, system-ui, sans-serif; letter-spacing: -.02em;\n      }\n      #satisfaccion-widget .sat-description { margin: 7px 0 15px; color: var(--sat-muted); font-size: 12px; line-height: 1.55; }\n      #satisfaccion-widget .sat-rating-label, #satisfaccion-widget .sat-comment-label {\n        display: block; margin-bottom: 8px; color: var(--sat-ink); font-size: 10px; font-weight: 700;\n      }\n      #satisfaccion-widget .sat-comment-label span { color: var(--sat-muted); font-weight: 400; }\n      #satisfaccion-widget .sat-scores { display: flex; gap: 5px; margin: 7px 0 0; }\n      #satisfaccion-widget .sat-score {\n        appearance: none; display: flex; min-width: 0; min-height: 66px; flex: 1 1 0;\n        flex-direction: column; align-items: center; justify-content: center; gap: 7px;\n        border: 1px solid transparent; border-radius: 8px; padding: 5px 1px;\n        color: var(--sat-muted); background: transparent; cursor: pointer; font: inherit;\n        transition: border-color 140ms ease, background 140ms ease;\n      }\n      #satisfaccion-widget .sat-score:hover:not(:disabled) { border-color: #c5d0d8; background: #f5f7f8; }\n      #satisfaccion-widget .sat-score[aria-pressed=\"true\"] { border-color: var(--sat-accent); background: #f1f5f7; }\n      #satisfaccion-widget .sat-score:disabled { cursor: wait; }\n      #satisfaccion-widget .sat-score-face {\n        display: block; width: 36px; height: 36px; flex: none; color: var(--face-color);\n        transform-origin: center; transition: transform 180ms ease, color 160ms ease;\n        animation: sat-face-in 420ms both;\n      }\n      #satisfaccion-widget .sat-score:nth-child(2) .sat-score-face { animation-delay: 45ms; }\n      #satisfaccion-widget .sat-score:nth-child(3) .sat-score-face { animation-delay: 90ms; }\n      #satisfaccion-widget .sat-score:nth-child(4) .sat-score-face { animation-delay: 135ms; }\n      #satisfaccion-widget .sat-score:nth-child(5) .sat-score-face { animation-delay: 180ms; }\n      #satisfaccion-widget .sat-score:hover:not(:disabled) .sat-score-face { transform: translateY(-3px) rotate(-7deg) scale(1.14); }\n      #satisfaccion-widget .sat-score[aria-pressed=\"true\"] .sat-score-face {\n        color: var(--face-color); transform: scale(1.12); animation: sat-face-selected 420ms cubic-bezier(.2,.8,.25,1.2);\n      }\n      #satisfaccion-widget .sat-score-label { max-width: 100%; color: inherit; font-size: 9px; line-height: 1.1; text-align: center; }\n      #satisfaccion-widget .sat-score[aria-pressed=\"true\"] .sat-score-label { color: var(--sat-ink); font-weight: 700; }\n      #satisfaccion-widget .sat-rating-hint { margin: 8px 0 0; color: var(--sat-muted); font-size: 9px; line-height: 1.4; text-align: center; }\n      #satisfaccion-widget .sat-score:focus-visible,\n      #satisfaccion-widget .sat-skip:focus-visible, #satisfaccion-widget .sat-comment:focus-visible {\n        outline: 2px solid var(--sat-accent); outline-offset: 2px;\n      }\n      #satisfaccion-widget .sat-comment {\n        display: block; width: 100%; min-height: 70px; border: 1px solid var(--sat-border); border-radius: 9px;\n        padding: 10px 11px; color: var(--sat-ink); background: #fbfdff; font: inherit; font-size: 11px; line-height: 1.5; outline: none; resize: vertical;\n      }\n      #satisfaccion-widget .sat-comment::placeholder { color: #8b9bb0; }\n      #satisfaccion-widget .sat-comment:focus { border-color: var(--sat-accent); box-shadow: 0 0 0 3px rgba(40,77,104,.12); }\n      #satisfaccion-widget .sat-comment-section { margin-bottom: 17px; }\n      #satisfaccion-widget .sat-comment-label { margin-bottom: 7px; }\n      #satisfaccion-widget .sat-skip {\n        appearance: none; display: block; width: fit-content; margin: 10px auto 0; border: 0; padding: 5px 8px;\n        color: var(--sat-muted); background: transparent; cursor: pointer; font: inherit; font-size: 10px;\n      }\n      #satisfaccion-widget .sat-skip:hover { color: var(--sat-ink); text-decoration: underline; }\n      #satisfaccion-widget .sat-feedback { margin: 9px 0 0; color: #9c443b; font-size: 10px; line-height: 1.45; }\n      #satisfaccion-widget .sat-success { padding: 18px 4px 12px; text-align: center; }\n      #satisfaccion-widget .sat-success-mark {\n        display: grid; width: 40px; height: 40px; place-items: center; margin: 0 auto 14px; border-radius: 50%;\n        color: #2f704d; background: #eaf3e9; font-size: 18px;\n      }\n      #satisfaccion-widget .sat-success h2 { margin: 0; color: var(--sat-ink); font: 700 22px Inter, ui-sans-serif, system-ui, sans-serif; }\n      #satisfaccion-widget .sat-success p { margin: 7px 0 0; color: var(--sat-muted); font-size: 11px; }\n      @keyframes sat-face-in { from { opacity: 0; transform: translateY(5px) scale(.82); } to { opacity: 1; transform: translateY(0) scale(1); } }\n      @keyframes sat-face-selected { 0% { transform: scale(.88) rotate(0); } 48% { transform: scale(1.22) rotate(-8deg); } 76% { transform: scale(1.06) rotate(4deg); } 100% { transform: scale(1.12) rotate(0); } }\n      @media (max-width: 420px) {\n        #satisfaccion-widget { right: 12px; bottom: 12px; width: calc(100vw - 24px); }\n        #satisfaccion-widget .sat-card { padding: 16px; }\n        #satisfaccion-widget .sat-score { gap: 6px; }\n        #satisfaccion-widget .sat-score-face { width: 33px; height: 33px; }\n        #satisfaccion-widget .sat-score-label { font-size: 8px; }\n      }\n      @media (prefers-reduced-motion: reduce) {\n        #satisfaccion-widget *, #satisfaccion-widget .sat-score { animation-duration: .01ms !important; transition-duration: .01ms !important; }\n      }\n    </style>\n    <div class=\"sat-card\" role=\"dialog\" aria-labelledby=\"sat-title\" aria-describedby=\"sat-description\">\n      <h2 id=\"sat-title\" class=\"sat-title\" tabindex=\"-1\">¿Qué te pareció el servicio?</h2>\n      <p id=\"sat-description\" class=\"sat-description\">Tu opinión nos ayuda a mejorar la atención.</p>\n      <div class=\"sat-comment-section\">\n        <label class=\"sat-comment-label\" for=\"sat-comment\">Comentario <span>(opcional)</span></label>\n        <textarea id=\"sat-comment\" class=\"sat-comment\" placeholder=\"Escribe aquí tu comentario.\" rows=\"3\" maxlength=\"1000\"></textarea>\n      </div>\n      <span class=\"sat-rating-label\">Califica tu experiencia</span>\n      <div class=\"sat-scores\" role=\"group\" aria-label=\"Califica tu experiencia\">\n        <button type=\"button\" class=\"sat-score\" data-rating=\"1\" aria-label=\"Muy malo\" aria-pressed=\"false\" style=\"--face-color:#c95b55;--face-bg:#fff1ef\">\n          <svg class=\"sat-score-face\" viewBox=\"0 0 36 36\" fill=\"none\" aria-hidden=\"true\"><circle cx=\"18\" cy=\"18\" r=\"15\" fill=\"var(--face-bg)\" stroke=\"currentColor\" stroke-width=\"1.7\"/><circle cx=\"13\" cy=\"15\" r=\"1.35\" fill=\"#344c5d\"/><circle cx=\"23\" cy=\"15\" r=\"1.35\" fill=\"#344c5d\"/><path d=\"M12 25c2-5 10-5 12 0\" stroke=\"#344c5d\" stroke-width=\"1.8\" stroke-linecap=\"round\"/></svg><span class=\"sat-score-label\">Muy malo</span>\n        </button>\n        <button type=\"button\" class=\"sat-score\" data-rating=\"2\" aria-label=\"Malo\" aria-pressed=\"false\" style=\"--face-color:#df8748;--face-bg:#fff5e9\">\n          <svg class=\"sat-score-face\" viewBox=\"0 0 36 36\" fill=\"none\" aria-hidden=\"true\"><circle cx=\"18\" cy=\"18\" r=\"15\" fill=\"var(--face-bg)\" stroke=\"currentColor\" stroke-width=\"1.7\"/><circle cx=\"13\" cy=\"15\" r=\"1.35\" fill=\"#344c5d\"/><circle cx=\"23\" cy=\"15\" r=\"1.35\" fill=\"#344c5d\"/><path d=\"M12 23c2-2.5 10-2.5 12 0\" stroke=\"#344c5d\" stroke-width=\"1.8\" stroke-linecap=\"round\"/></svg><span class=\"sat-score-label\">Malo</span>\n        </button>\n        <button type=\"button\" class=\"sat-score\" data-rating=\"3\" aria-label=\"Regular\" aria-pressed=\"false\" style=\"--face-color:#c09a32;--face-bg:#fff9df\">\n          <svg class=\"sat-score-face\" viewBox=\"0 0 36 36\" fill=\"none\" aria-hidden=\"true\"><circle cx=\"18\" cy=\"18\" r=\"15\" fill=\"var(--face-bg)\" stroke=\"currentColor\" stroke-width=\"1.7\"/><circle cx=\"13\" cy=\"15\" r=\"1.35\" fill=\"#344c5d\"/><circle cx=\"23\" cy=\"15\" r=\"1.35\" fill=\"#344c5d\"/><path d=\"M12 23h12\" stroke=\"#344c5d\" stroke-width=\"1.8\" stroke-linecap=\"round\"/></svg><span class=\"sat-score-label\">Regular</span>\n        </button>\n        <button type=\"button\" class=\"sat-score\" data-rating=\"4\" aria-label=\"Bueno\" aria-pressed=\"false\" style=\"--face-color:#62a36e;--face-bg:#eff8ee\">\n          <svg class=\"sat-score-face\" viewBox=\"0 0 36 36\" fill=\"none\" aria-hidden=\"true\"><circle cx=\"18\" cy=\"18\" r=\"15\" fill=\"var(--face-bg)\" stroke=\"currentColor\" stroke-width=\"1.7\"/><circle cx=\"13\" cy=\"15\" r=\"1.35\" fill=\"#344c5d\"/><circle cx=\"23\" cy=\"15\" r=\"1.35\" fill=\"#344c5d\"/><path d=\"M12 22c2 2.5 10 2.5 12 0\" stroke=\"#344c5d\" stroke-width=\"1.8\" stroke-linecap=\"round\"/></svg><span class=\"sat-score-label\">Bueno</span>\n        </button>\n        <button type=\"button\" class=\"sat-score\" data-rating=\"5\" aria-label=\"Muy bueno\" aria-pressed=\"false\" style=\"--face-color:#328a61;--face-bg:#eaf6ed\">\n          <svg class=\"sat-score-face\" viewBox=\"0 0 36 36\" fill=\"none\" aria-hidden=\"true\"><circle cx=\"18\" cy=\"18\" r=\"15\" fill=\"var(--face-bg)\" stroke=\"currentColor\" stroke-width=\"1.7\"/><circle cx=\"13\" cy=\"15\" r=\"1.35\" fill=\"#344c5d\"/><circle cx=\"23\" cy=\"15\" r=\"1.35\" fill=\"#344c5d\"/><path d=\"M12 21c2 5 10 5 12 0\" stroke=\"#344c5d\" stroke-width=\"1.8\" stroke-linecap=\"round\"/></svg><span class=\"sat-score-label\">Muy bueno</span>\n        </button>\n      </div>\n      <p class=\"sat-rating-hint\">Selecciona una opción para enviar tu respuesta.</p>\n      <p class=\"sat-feedback\" role=\"alert\" hidden></p>\n      <button type=\"button\" class=\"sat-skip\">Omitir por ahora</button>\n    </div>\n  ", i.appendChild(a), document.body.appendChild(r), e.allowSkip === !1 && a.querySelector(".sat-skip")?.remove(), e.allowComments === !1 && a.querySelector(".sat-comment-section")?.remove();
	let o = a.querySelector(".sat-feedback"), s = a.querySelectorAll(".sat-score"), c = a.querySelector(".sat-skip");
	async function l(t) {
		if (Array.from(s).some((e) => e.disabled)) return;
		let r = Number(t.dataset.rating);
		s.forEach((e) => {
			e.setAttribute("aria-pressed", String(e === t)), e.disabled = !0;
		}), c && (c.disabled = !0), o && (o.textContent = "Enviando tu opinión…", o.removeAttribute("hidden"));
		let i = a.querySelector(".sat-comment");
		try {
			if (!(await n.requestWithUserAuth(e, e.apiUrl + "/evaluations/submit", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					rating: r,
					comment: i?.value.trim() || void 0,
					trigger: e.trigger,
					sessionId: e.sessionId
				})
			})).ok) {
				o && (o.textContent = "No se pudo enviar la opinión. Inténtalo de nuevo.", o.removeAttribute("hidden")), s.forEach((e) => {
					e.disabled = !1;
				}), c && (c.disabled = !1);
				return;
			}
			let t = a.querySelector(".sat-card");
			t ? (t.innerHTML = "<div class=\"sat-success\" role=\"status\"><span class=\"sat-success-mark\" aria-hidden=\"true\">✓</span><h2>Gracias por compartir tu opinión</h2><p>Tu respuesta quedó registrada.</p></div>", window.setTimeout(() => {
				n.removeWidget(), n.completeActiveWidget("submitted");
			}, 2400)) : (n.removeWidget(), n.completeActiveWidget("submitted"));
		} catch {
			o && (o.textContent = "No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.", o.removeAttribute("hidden")), s.forEach((e) => {
				e.disabled = !1;
			}), c && (c.disabled = !1);
		}
	}
	s.forEach((e) => {
		e.addEventListener("click", () => {
			l(e);
		});
	}), a.querySelector(".sat-skip")?.addEventListener("click", async () => {
		if (e.allowSkip !== !1 && !(Array.from(s).some((e) => e.disabled) || c?.disabled)) {
			s.forEach((e) => {
				e.disabled = !0;
			}), c && (c.disabled = !0), o && (o.textContent = "Guardando tu respuesta…", o.removeAttribute("hidden"));
			try {
				if (!(await n.requestWithUserAuth(e, `${e.apiUrl}/evaluations/interaction`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						action: "SKIPPED",
						trigger: e.trigger,
						sessionId: e.sessionId
					})
				})).ok) {
					s.forEach((e) => {
						e.disabled = !1;
					}), c && (c.disabled = !1), o && (o.textContent = "No se pudo omitir ahora. Inténtalo de nuevo.", o.removeAttribute("hidden"));
					return;
				}
				n.removeWidget(), n.completeActiveWidget("skipped");
			} catch {
				s.forEach((e) => {
					e.disabled = !1;
				}), c && (c.disabled = !1), o && (o.textContent = "No se pudo conectar. Inténtalo de nuevo.", o.removeAttribute("hidden"));
			}
		}
	}), s[0]?.focus();
}
export { e as createWidget };
