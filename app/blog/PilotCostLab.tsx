"use client";

import { useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { calculatePilotCost, initialPilotInputs, pilotFields, validPilotField } from "./pilot-cost";

const currency = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 });
const number = new Intl.NumberFormat("es-CL");

export default function PilotCostLab() {
  const [months, setMonths] = useState(3);
  const [inputs, setInputs] = useState(initialPilotInputs);
  const costs = calculatePilotCost(inputs, months);
  const hasTrackedChange = useRef(false);

  function updateEstimate(nextInputs: typeof inputs, nextMonths: number) {
    setInputs(nextInputs);
    setMonths(nextMonths);
    if (hasTrackedChange.current || !calculatePilotCost(nextInputs, nextMonths)) return;
    const defaults = initialPilotInputs();
    if (nextMonths === 3 && pilotFields.every(({ key }) => Number(nextInputs[key]) === Number(defaults[key]))) return;
    hasTrackedChange.current = true;
    trackEvent("blog_cost_lab_started");
  }

  function reset() {
    setInputs(initialPilotInputs());
    setMonths(3);
  }

  return (
    <section className="pilot-lab" id="laboratorio" aria-labelledby="lab-title">
      <header><span className="blog-label">Laboratorio de costos</span>
        <h2 id="lab-title">Prueba tu presupuesto</h2>
        <p>Ajusta los valores del ejemplo para estimar el costo de tu piloto en pesos chilenos.</p>
      </header>
      <div className="pilot-grid">
        <div className="pilot-controls">
          <label className="pilot-months" htmlFor="pilot-months">Duración del piloto <strong>{months} {months === 1 ? "mes" : "meses"}</strong></label>
          <input id="pilot-months" type="range" min="1" max="24" step="1" value={months}
            aria-valuetext={`${months} ${months === 1 ? "mes" : "meses"}`} onChange={event => updateEstimate(inputs, Number(event.target.value))} />
          <div className="pilot-fields">{pilotFields.map(field => {
            const valid = validPilotField(field, inputs[field.key]);
            return <div key={field.key}>
              <label htmlFor={`pilot-${field.key}`}>{field.label}</label>
              <input id={`pilot-${field.key}`} type="number" min="0" max={field.max}
                step={field.key === "hours" ? "any" : "1"} value={inputs[field.key]}
                aria-invalid={!valid} aria-describedby={valid ? undefined : `error-${field.key}`}
                onChange={event => updateEstimate({ ...inputs, [field.key]: event.target.value }, months)} />
              {!valid && <small id={`error-${field.key}`}>Ingresa {field.key === "hours" ? "un valor" : "un monto entero"} entre 0 y {number.format(field.max)}.</small>}
            </div>;
          })}</div>
          <button className="pilot-reset" type="button" onClick={reset}>Restablecer ejemplo</button>
        </div>
        <div className="pilot-output" aria-live="polite" aria-atomic="true">
          <span className="blog-label">Costo estimado · CLP</span>
          <strong className="pilot-total">{costs ? currency.format(costs.total) : "Por calcular"}</strong>
          {costs ? <>
            <dl>{[["Inicio", costs.setup], ["Operación", costs.operation], ["Revisión", costs.review]].map(([label, amount]) =>
              <div key={label}><dt>{label}</dt><dd>{currency.format(Number(amount))}</dd></div>)}</dl>
            <p>{costs.breakEvenHours === null ? "Ingresa un valor por hora mayor que cero para calcular el punto de equilibrio." :
              `Para cubrir este costo con tiempo recuperado necesitarías ${number.format(costs.breakEvenHours)} h en el período, al valor por hora indicado.`}</p>
          </> : <p>Revisa los campos señalados para obtener tu estimación.</p>}
        </div>
      </div>
    </section>
  );
}
