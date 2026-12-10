"use client";

import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { AdminApiError, adminApi, type PageResult } from "@/lib/admin-api";
import { UpdateWidgetConfigurationSchema } from "@satisfaccion/schemas";
import type { EvaluationTrigger } from "@satisfaccion/types";
import type { System, WidgetConfiguration } from "../types";
import { Button, EmptyState, ErrorPanel, Field, Icon, SelectInput, Spinner, TextInput, getErrorMessage } from "../components/admin-ui";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

const triggerOptions: { value: EvaluationTrigger; label: string; detail: string }[] = [
  { value: "LOGIN", label: "Al iniciar sesión", detail: "Después de que el usuario ingrese al sistema." },
  { value: "LOGOUT", label: "Al salir del sistema", detail: "El sistema integrado la abre antes de invalidar la sesión." },
  { value: "MANUAL", label: "Antes de terminar una tarea o actividad", detail: "Antes de confirmar o cerrar una tarea." },
];

const initialConfiguration: WidgetConfiguration = {
  triggerMoments: ["LOGIN"],
  frequencyInterval: 1,
  maxEvaluations: 1,
  frequencyUnit: "MONTH",
  promptDelayMinutes: 0,
  promptDelaySeconds: 0,
  allowSkip: true,
  allowComments: true,
  obligationEnabled: false,
  warnOnExit: false,
  requireOnReentry: false,
  active: true,
};

export function WidgetView({ onToast }: { onToast: (message: string) => void }) {
  const [systems, setSystems] = useState<System[]>([]);
  const [systemId, setSystemId] = useState("");
  const [configuration, setConfiguration] = useState<WidgetConfiguration>(initialConfiguration);
  const [delayUnit, setDelayUnit] = useState<"MINUTES" | "SECONDS">("MINUTES");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [isNew, setIsNew] = useState(false);

  useEffect(() => {
    adminApi<PageResult<System>>("/systems?page=1&limit=100")
      .then((result) => {
        setSystems(result.data);
        setSystemId(result.data[0]?.id ?? "");
        if (!result.data.length) setLoading(false);
      })
      .catch((caught) => { setError(getErrorMessage(caught)); setLoading(false); });
  }, []);

  useEffect(() => {
    if (!systemId) return;
    let active = true;
    setLoading(true);
    setError("");
    adminApi<{ configuration: WidgetConfiguration }>(`/evaluations/configuration/${systemId}`)
      .then((result) => {
        if (!active) return;
        const moments = result.configuration.triggerMoments.filter((moment) => triggerOptions.some((option) => option.value === moment));
        setConfiguration({ ...result.configuration, triggerMoments: moments.length ? [moments[0]] : ["LOGIN"] });
        setDelayUnit(result.configuration.promptDelaySeconds > 0 ? "SECONDS" : "MINUTES");
        setIsNew(false);
      })
      .catch((caught) => {
        if (!active) return;
        if (caught instanceof AdminApiError && caught.status === 404) {
          setConfiguration(initialConfiguration);
          setDelayUnit("MINUTES");
          setIsNew(true);
        } else setError(getErrorMessage(caught));
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [systemId]);

  function selectTrigger(trigger: EvaluationTrigger) {
    setConfiguration((current) => ({ ...current, triggerMoments: [trigger] }));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!systemId) return;
    const parsed = UpdateWidgetConfigurationSchema.safeParse({
      triggerMoments: configuration.triggerMoments,
      frequencyInterval: configuration.frequencyInterval,
      maxEvaluations: configuration.maxEvaluations,
      frequencyUnit: configuration.frequencyUnit,
      promptDelayMinutes: configuration.promptDelayMinutes,
      promptDelaySeconds: configuration.promptDelaySeconds,
      allowSkip: configuration.allowSkip,
      allowComments: configuration.allowComments,
      obligationEnabled: configuration.warnOnExit || configuration.obligationEnabled,
      warnOnExit: configuration.warnOnExit,
      requireOnReentry: configuration.warnOnExit || configuration.requireOnReentry,
      active: configuration.active,
    });
    if (!parsed.success) {
      onToast(parsed.error.issues[0]?.message ?? "Revisa el momento de activación");
      return;
    }
    setSaving(true);
    try {
      const result = await adminApi<{ configuration: WidgetConfiguration }>(
        `/evaluations/configuration/${systemId}`,
        { method: "PATCH", body: JSON.stringify(parsed.data) },
      );
      setConfiguration((current) => ({ ...current, ...result.configuration }));
      setIsNew(false);
      onToast(isNew ? "Configuración creada" : "Configuración actualizada");
    } catch (caught) {
      onToast(getErrorMessage(caught));
    } finally {
      setSaving(false);
    }
  }

  if (loading && !systems.length) return <Spinner />;
  if (error) return <ErrorPanel message={error} />;
  if (!systems.length) return <EmptyState title="Primero crea un sistema" message="La integración y las opciones del widget se preparan al registrar el sistema." />;

  const selectedTriggerLabel = triggerOptions.find((option) => configuration.triggerMoments.includes(option.value))?.label ?? "Al iniciar sesión";
  const previewRatings = [
    { label: "Muy malo", mouth: "M12 25c2-5 10-5 12 0", color: "#c95b55", tint: "#fff1ef" },
    { label: "Malo", mouth: "M12 23c2-2.5 10-2.5 12 0", color: "#df8748", tint: "#fff5e9" },
    { label: "Regular", mouth: "M12 23h12", color: "#c09a32", tint: "#fff9df" },
    { label: "Bueno", mouth: "M12 22c2 2.5 10 2.5 12 0", color: "#62a36e", tint: "#eff8ee" },
    { label: "Muy bueno", mouth: "M12 21c2 5 10 5 12 0", color: "#328a61", tint: "#eaf6ed" },
  ];

  return (
    <div className="widget-layout">
    <form className="widget-settings surface-card" onSubmit={save}>
      <div className="widget-toolbar">
        <div>
          <span className="section-kicker">CONFIGURACIÓN DEL WIDGET</span>
          <h2>¿Cuándo y cómo se muestra?</h2>
          <p>Configura el momento, la frecuencia y las opciones que tendrá la encuesta.</p>
        </div>
      </div>
      <div className="widget-system-field">
        <Field label="Sistema universitario">
          <SelectInput value={systemId} onChange={(event) => setSystemId(event.target.value)}>
            {systems.map((system) => <option key={system.id} value={system.id}>{system.name} · {system.code}</option>)}
          </SelectInput>
        </Field>
      </div>
      {loading ? <Spinner /> : (
        <>
          <div className="setting-section">
            <div className="setting-section-heading"><div><h3>Momento de activación</h3><p>Elige cuándo debe aparecer la encuesta.</p></div></div>
            <div className="trigger-list" role="radiogroup" aria-label="Momento para mostrar el widget">
              {triggerOptions.map((option) => (
                <label className={`trigger-option ${configuration.triggerMoments.includes(option.value) ? "trigger-selected" : ""}`} key={option.value}>
                  <input type="radio" name="widget-trigger-moment" value={option.value} checked={configuration.triggerMoments.includes(option.value)} onChange={() => selectTrigger(option.value)} />
                  <span className="custom-radio" aria-hidden="true"><span /></span>
                  <span className="trigger-copy"><b>{option.label}</b><small>{option.detail}</small></span>
                </label>
              ))}
            </div>
          </div>
          <div className="setting-section">
            <div className="setting-section-heading"><div><h3>Frecuencia y demora</h3><p>Controla cada cuánto puede volver a aparecer y cuánto espera para mostrarse.</p></div></div>
            <div className="frequency-fields">
              <Field label="Mostrar cada">
                <TextInput type="number" min={1} max={365} value={configuration.frequencyInterval} onChange={(event) => setConfiguration((current) => ({ ...current, frequencyInterval: Number(event.target.value) }))} />
              </Field>
              <Field label="Periodo">
                <SelectInput value={configuration.frequencyUnit} onChange={(event) => setConfiguration((current) => ({ ...current, frequencyUnit: event.target.value as WidgetConfiguration["frequencyUnit"] }))}>
                  <option value="DAY">Día(s)</option><option value="WEEK">Semana(s)</option><option value="MONTH">Mes(es)</option><option value="YEAR">Año(s)</option>
                </SelectInput>
              </Field>
              <Field label="Máximo de encuestas por periodo">
                <TextInput type="number" min={1} max={100} value={configuration.maxEvaluations} onChange={(event) => setConfiguration((current) => ({ ...current, maxEvaluations: Number(event.target.value) }))} />
              </Field>
              <div className="field">
                <Label htmlFor="widget-prompt-delay" className="field-label">Esperar antes de mostrar</Label>
                <div className="delay-control">
                  <TextInput id="widget-prompt-delay" type="number" min={0} max={delayUnit === "MINUTES" ? 1440 : 86400} value={delayUnit === "MINUTES" ? configuration.promptDelayMinutes : configuration.promptDelaySeconds} onChange={(event) => setConfiguration((current) => ({ ...current, promptDelayMinutes: delayUnit === "MINUTES" ? Number(event.target.value) : 0, promptDelaySeconds: delayUnit === "SECONDS" ? Number(event.target.value) : 0 }))} />
                  <SelectInput aria-label="Unidad de demora" value={delayUnit} onChange={(event) => {
                    const nextUnit = event.target.value as "MINUTES" | "SECONDS";
                    const amount = delayUnit === "MINUTES" ? configuration.promptDelayMinutes : configuration.promptDelaySeconds;
                    setDelayUnit(nextUnit);
                    setConfiguration((current) => ({ ...current, promptDelayMinutes: nextUnit === "MINUTES" ? amount : 0, promptDelaySeconds: nextUnit === "SECONDS" ? amount : 0 }));
                  }}>
                    <option value="MINUTES">Minutos</option><option value="SECONDS">Segundos</option>
                  </SelectInput>
                </div>
              </div>
            </div>
          </div>
          <div className="setting-section">
            <div className="setting-section-heading"><div><h3>Opciones de la encuesta</h3><p>Elige qué puede hacer el usuario al responder.</p></div></div>
            <div className="toggle-setting">
              <div><b>Permitir omitir por ahora</b><small>El usuario puede cerrar la encuesta sin responder.</small></div>
              <Switch checked={configuration.allowSkip} onCheckedChange={(allowSkip) => setConfiguration((current) => ({ ...current, allowSkip }))} aria-label="Permitir omitir la encuesta" />
            </div>
            <div className="toggle-setting">
              <div><b>Permitir comentarios</b><small>Muestra el campo para dejar una explicación junto a la calificación.</small></div>
              <Switch checked={configuration.allowComments} onCheckedChange={(allowComments) => setConfiguration((current) => ({ ...current, allowComments }))} aria-label="Permitir comentarios" />
            </div>
          </div>
          <div className="setting-section">
            <div className="setting-section-heading"><div><h3>Al cerrar la pestaña</h3><p>Aviso del navegador si hay una encuesta pendiente.</p></div></div>
            <div className="toggle-setting">
              <div><b>Avisar antes de cerrar la pestaña</b><small>Si hay una encuesta pendiente, el navegador preguntará antes de salir.</small></div>
              <Switch checked={configuration.warnOnExit} onCheckedChange={(warnOnExit) => setConfiguration((current) => ({ ...current, warnOnExit, obligationEnabled: warnOnExit || current.obligationEnabled, requireOnReentry: warnOnExit || current.requireOnReentry }))} aria-label="Avisar antes de cerrar la pestaña" />
            </div>
          </div>
          <div className="setting-section">
            <div className="toggle-setting">
              <div><b>Desactivar widget</b><small>Al marcarlo, el widget deja de mostrar nuevas encuestas en este sistema.</small></div>
              <Switch checked={!configuration.active} onCheckedChange={(deactivated) => setConfiguration((current) => ({ ...current, active: !deactivated }))} aria-label="Desactivar widget" />
            </div>
          </div>
          <div className="widget-save-row">
            <span><Icon name="shield" size={15} /> La selección se aplica solo a este sistema.</span>
            <Button disabled={saving}>{saving ? "Guardando…" : "Guardar"}</Button>
          </div>
        </>
      )}
    </form>
    <aside className="widget-preview surface-card" aria-label="Vista previa del widget">
      <span className="section-kicker">VISTA PREVIA</span>
      <h2>Así verá la encuesta el usuario</h2>
      <p>La vista se actualiza al cambiar comentarios u opción para omitir.</p>
      <div className="preview-stage">
        <div className="preview-widget">
          <h3 className="preview-title">¿Qué te pareció el servicio?</h3>
          <p className="preview-desc">Tu opinión nos ayuda a mejorar la atención.</p>
          {configuration.allowComments && <div className="preview-comment-label">Comentario <span>(opcional)</span></div>}
          {configuration.allowComments && <div className="preview-comment-field">Escribe aquí tu comentario.</div>}
          <span className="preview-rating-label">Califica tu experiencia</span>
          <div className="preview-scores" role="group" aria-label="Califica tu experiencia">
            {previewRatings.map((rating) => (
              <div className="preview-score" key={rating.label} aria-label={rating.label} style={{ color: rating.color, "--face-bg": rating.tint } as CSSProperties}>
                <svg className="preview-score-face" viewBox="0 0 36 36" fill="none" aria-hidden="true">
                  <circle cx="18" cy="18" r="15" fill={rating.tint} stroke="currentColor" strokeWidth="1.7" />
                  <circle cx="13" cy="15" r="1.35" fill="#344c5d" />
                  <circle cx="23" cy="15" r="1.35" fill="#344c5d" />
                  <path d={rating.mouth} stroke="#344c5d" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
                <span>{rating.label}</span>
              </div>
            ))}
          </div>
          <span className="preview-vote-hint">Selecciona una opción para enviar tu respuesta.</span>
          {configuration.allowSkip && <span className="preview-skip">Omitir por ahora</span>}
        </div>
      </div>
      <div className="preview-foot">
        <span>Se mostrará: {selectedTriggerLabel.toLowerCase()}.</span>
        <span>{configuration.active ? "Widget activo" : "Widget desactivado"}</span>
      </div>
    </aside>
    </div>
  );
}
