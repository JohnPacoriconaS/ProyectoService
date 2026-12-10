// src/index.ts
var e = [], t = /* @__PURE__ */ new Map(), n, r, i = /* @__PURE__ */ new Set(), a = /* @__PURE__ */ new Map(), o = 3e4;
function s() {
	n?.remove(), n = void 0;
}
function c(e) {
	r &&= (window.removeEventListener("beforeunload", r), void 0), e && (r = (e) => {
		e.preventDefault(), e.returnValue = "";
	}, window.addEventListener("beforeunload", r));
}
function l(t, r, i) {
	return r === "LOGOUT" && n ? (i && e.push(i), Promise.resolve()) : g({
		...t,
		trigger: r
	}, i);
}
function u(t) {
	(t === "submitted" || t === "skipped") && c(!1), e.splice(0).forEach((e) => e(t));
}
var d = /* @__PURE__ */ new Set([
	"LOGIN",
	"LOGOUT",
	"DURING",
	"MANUAL"
]), f = 0;
function p(e) {
	let t;
	try {
		t = new URL(e.apiUrl);
	} catch {
		throw Error("La URL de la API no es valida");
	}
	let n = t.protocol === "http:" && [
		"localhost",
		"127.0.0.1",
		"::1"
	].includes(t.hostname);
	if (t.protocol !== "https:" && !n) throw Error("La API del widget debe usar HTTPS");
	if (!e.getUserToken && !e.accessToken) throw Error("Configura un token temporal emitido por el backend institucional");
	if (e.apiTimeoutMs !== void 0 && (!Number.isInteger(e.apiTimeoutMs) || e.apiTimeoutMs < 500 || e.apiTimeoutMs > 1e4)) throw Error("apiTimeoutMs debe estar entre 500 y 10000 milisegundos");
}
async function m(e) {
	if (e.getUserToken) {
		let t = `${e.apiUrl}:${e.sessionId ?? "user-session"}`, n = a.get(t);
		if (n && n.validUntil > Date.now()) return n.token;
		let r = await e.getUserToken();
		if (typeof r != "string" || r.length < 20) throw Error("No se obtuvo un token temporal válido");
		return a.set(t, {
			token: r,
			validUntil: Date.now() + o
		}), r;
	}
	if (e.accessToken) return e.accessToken;
	throw Error("Falta un token temporal del usuario");
}
async function h(e, t, n) {
	let r = async (r) => {
		let i = new Headers(n.headers);
		i.set("Authorization", `Bearer ${r}`);
		let a = new AbortController(), o = window.setTimeout(() => a.abort(), e.apiTimeoutMs ?? 3500);
		try {
			return await fetch(t, {
				...n,
				headers: i,
				signal: a.signal
			});
		} finally {
			window.clearTimeout(o);
		}
	}, i = await m(e), o = (n.method ?? "GET").toUpperCase() === "GET", s;
	try {
		s = await r(i);
	} catch (e) {
		if (!o) throw e;
		s = await r(i);
	}
	if (o && s.status >= 500 && (s = await r(i)), s.status !== 401 || !e.getUserToken) return s;
	let c = `${e.apiUrl}:${e.sessionId ?? "user-session"}`;
	return a.delete(c), r(await m(e));
}
async function g(r, a) {
	let o = r.sessionId ?? `${r.apiUrl}:user-session`;
	if (n || i.has(o)) {
		a && n ? e.push(a) : a && t.set(o, [...t.get(o) ?? [], a]);
		return;
	}
	i.add(o);
	let l = f, d = !1, m = (e) => {
		if (d) return;
		d = !0, a?.(e);
		let n = t.get(o) ?? [];
		t.delete(o), n.forEach((t) => t(e));
	};
	try {
		p(r);
		let i = r.apiUrl.replace(/\/+$/, "");
		r = {
			...r,
			apiUrl: i,
			sessionId: r.sessionId ?? crypto.randomUUID()
		};
		let d = await h(r, `${i}/evaluations/configuration`, {
			headers: { "Cache-Control": "no-cache" },
			cache: "no-store"
		});
		if (!d.ok) {
			m("not-shown");
			return;
		}
		let g = (await d.json()).configuration;
		if (!Array.isArray(g?.triggerMoments) || !g.triggerMoments.includes(r.trigger) && !g.obligationPending) {
			m("not-shown");
			return;
		}
		c(!!(g.obligationPending && g.warnOnExit));
		let _ = Number(g.promptDelaySeconds ?? 0) > 0 ? Number(g.promptDelaySeconds) * 1e3 : Number(g.promptDelayMinutes ?? 0) * 60 * 1e3;
		if (_ > 0 && await new Promise((e) => window.setTimeout(e, _)), l !== f) {
			m("not-shown");
			return;
		}
		let v = await h(r, `${i}/evaluations/eligibility?trigger=${encodeURIComponent(r.trigger)}`, {
			headers: { "Cache-Control": "no-cache" },
			cache: "no-store"
		});
		if (!v.ok || !(await v.json()).eligible) {
			m("not-shown");
			return;
		}
		let y = await import("./widget-ui-CauQs6CU.js");
		if (l !== f || !(await h(r, `${i}/evaluations/interaction`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				action: "SHOWN",
				trigger: r.trigger,
				sessionId: r.sessionId
			})
		})).ok || l !== f) {
			m("not-shown");
			return;
		}
		let b = t.get(o) ?? [];
		t.delete(o);
		let x = [a, ...b].filter((e) => !!e), S = x.length ? (e) => x.forEach((t) => t(e)) : void 0;
		y.createWidget({
			...r,
			allowSkip: g.allowSkip,
			allowComments: g.allowComments
		}, S, {
			isWidgetActive: () => !!n,
			addCompletion: (t) => e.push(t),
			setWidgetHost: (e) => {
				n = e;
			},
			requestWithUserAuth: h,
			removeWidget: s,
			completeActiveWidget: u
		});
	} catch {
		m(r.failOpen === !1 ? "error" : "not-shown");
	} finally {
		i.delete(o);
	}
}
function _(e, t) {
	return Promise.resolve().then(() => {
		let { trigger: n = "LOGIN", ...r } = e;
		if (!d.has(n)) throw Error("El trigger no esta soportado");
		return p(r), n === "LOGOUT" ? l(r, n, t) : new Promise((e, i) => {
			let a = () => {
				l(r, n, t).then(e, i);
			}, o = window;
			o.requestIdleCallback ? o.requestIdleCallback(a, { timeout: 1500 }) : window.setTimeout(a, 0);
		});
	});
}
window.SatisfaccionWidget = {
	init: _,
	trigger: (e) => _(e),
	onLogin: (e, t) => _({
		...e,
		trigger: "LOGIN"
	}, t),
	onLogout: (e, t) => {
		let n = `${e.apiUrl}:${e.sessionId ?? "user-session"}`;
		return l(e, "LOGOUT", (e) => {
			a.delete(n), t?.(e);
		});
	},
	onDuring: (e) => _({
		...e,
		trigger: "DURING"
	}),
	onManual: (e, t) => _({
		...e,
		trigger: "MANUAL"
	}, t),
	onComplete: (e) => _({
		...e,
		trigger: "MANUAL"
	}),
	destroy: () => {
		f += 1, a.clear(), c(!1), s(), u("not-shown");
	}
};
