const state = {
  segundos: 0,
  registros: [{ kg: 32, tiempo: 28, fecha: "Hoy" }],
  modulos: [
    { id: "m1", titulo: "Clasificación de tallos, hojas y cáscaras limpias", done: true },
    { id: "m2", titulo: "Inocuidad, cadena de frío y prevención HACCP/RSA", done: true },
    { id: "m3", titulo: "Dosificación de sazonador circular en ollas grandes", done: false },
    { id: "m4", titulo: "Control de merma y reducción de bandejas devueltas", done: false }
  ],
  sesionesTest: [
    { segundos: 74, facilidad: 4.3, utilidad: 4.7, pago: 3.0 },
    { segundos: 68, facilidad: 4.2, utilidad: 4.6, pago: 3.2 },
    { segundos: 80, facilidad: 4.4, utilidad: 4.8, pago: 2.8 }
  ]
};

// Navegación entre pantallas
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.add("active");
    if (btn.dataset.tab === "registro") {
      state.segundos = 0;
      document.getElementById("timerDisplay").textContent = "00s";
    }
  });
});

// Cronómetro continuo para medir tiempo de registro
setInterval(() => {
  state.segundos += 1;
  const el = document.getElementById("timerDisplay");
  if (el) el.textContent = `${state.segundos}s`;
}, 1000);

const formatCLP = (val) =>
  new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(val);

// 1. Registro de mermas
function renderRegistro() {
  const kgActual = Number(document.getElementById("kgInput").value) || 0;
  document.getElementById("polvoOutput").textContent = `${(kgActual * 0.12).toFixed(2)} kg`;
  document.getElementById("ahorroDiaOutput").textContent = formatCLP(kgActual * 2500);

  const list = document.getElementById("historialMermas");
  list.innerHTML = state.registros
    .slice(0, 6)
    .map((r) => `<li><strong>${r.kg} kg</strong> registrados en <strong>${r.tiempo}s</strong> (${r.fecha})</li>`)
    .join("");

  const totalKg = state.registros.reduce((acc, item) => acc + item.kg, 0);
  document.getElementById("selloKg").textContent = `${totalKg.toFixed(1)} kg`;
  document.getElementById("selloCo2").textContent = `${(totalKg * 2.5).toFixed(1)} kg CO₂e`;
}

document.querySelectorAll(".chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    document.getElementById("kgInput").value = chip.dataset.kg;
    renderRegistro();
  });
});

document.getElementById("kgInput").addEventListener("input", renderRegistro);

document.getElementById("mermaForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const kg = Number(document.getElementById("kgInput").value);
  const tiempoUsado = state.segundos;
  state.registros.unshift({ kg, tiempo: tiempoUsado, fecha: "Recién" });
  state.segundos = 0;
  document.getElementById("timerDisplay").textContent = "00s";
  document.getElementById("registroFeedback").textContent =
    tiempoUsado <= 60
      ? `Registrado en ${tiempoUsado}s (cumple meta ≤ 60s).`
      : `Registrado en ${tiempoUsado}s (sobre meta de 60s).`;
  renderRegistro();
});

// 2. Simulador de ahorro escalonado
function renderSimulador() {
  const raciones = Number(document.getElementById("racionesInput").value);
  const dias = Number(document.getElementById("diasMesInput").value) || 22;
  const kgDia = Number(document.getElementById("kgDiaSimInput").value) || 0;

  const esBasico = raciones <= 800;
  const cuota = esBasico ? 390000 : 650000;
  const ahorroBruto = Math.round(kgDia * dias * 3400 + raciones * 0.015 * dias * 1800);
  const ahorroNeto = ahorroBruto - cuota;

  document.getElementById("racionesLabel").textContent = raciones.toLocaleString("es-CL");
  document.getElementById("planAsignado").textContent = esBasico ? "Plan Básico" : "Plan Completo";
  document.getElementById("cuotaMensual").textContent = formatCLP(cuota);
  document.getElementById("ahorroBruto").textContent = formatCLP(ahorroBruto);
  const netoEl = document.getElementById("ahorroNeto");
  netoEl.textContent = `${ahorroNeto >= 0 ? "+" : ""}${formatCLP(ahorroNeto)}`;
}

["racionesInput", "diasMesInput", "kgDiaSimInput"].forEach((id) => {
  document.getElementById(id).addEventListener("input", renderSimulador);
});

document.getElementById("pilotoBtn").addEventListener("click", () => {
  document.getElementById("pilotoMsg").textContent =
    "Piloto gratuito de 4 semanas habilitado: incluye acompañamiento, capacitación y medición de ahorro real.";
});

// 3. Capacitación Cocina con Propósito
function renderCapacitacion() {
  const container = document.getElementById("modulosList");
  container.innerHTML = state.modulos
    .map(
      (m) => `
      <label>
        <input type="checkbox" data-id="${m.id}" ${m.done ? "checked" : ""} />
        <span>${m.titulo}</span>
      </label>`
    )
    .join("");

  container.querySelectorAll("input[type='checkbox']").forEach((chk) => {
    chk.addEventListener("change", () => {
      const target = state.modulos.find((item) => item.id === chk.dataset.id);
      if (target) target.done = chk.checked;
      renderCapacitacion();
    });
  });

  const completed = state.modulos.filter((m) => m.done).length;
  const pct = Math.round((completed / state.modulos.length) * 100);
  document.getElementById("avanceCapacitacion").textContent = `${pct}%`;

  const litros = Number(document.getElementById("litrosOlla").value) || 0;
  document.getElementById("gramosSazonador").textContent = `${litros * 8} g`;
}

document.getElementById("litrosOlla").addEventListener("input", renderCapacitacion);

// 4. Impresión reporte Sello Zero Waste
document.getElementById("printBtn").addEventListener("click", () => window.print());

// 5. Test de usuario
function renderTest() {
  const n = state.sesionesTest.length;
  document.getElementById("testCount").textContent = n;

  const avg = (key) =>
    (state.sesionesTest.reduce((sum, s) => sum + s[key], 0) / n).toFixed(1);

  const tAvg = Number(avg("segundos"));
  const fAvg = Number(avg("facilidad"));
  const uAvg = Number(avg("utilidad"));
  const pAvg = Number(avg("pago"));

  document.getElementById("testMetrics").innerHTML = `
    <div class="kpi">
      <span>Tiempo prom.</span>
      <strong>${tAvg}s</strong>
      <small class="${tAvg <= 60 ? "badge-ok" : "badge-warn"}">${tAvg <= 60 ? "Cumple ≤60s" : "Sobre 60s"}</small>
    </div>
    <div class="kpi">
      <span>Facilidad (≥4.0)</span>
      <strong>${fAvg}</strong>
      <small class="${fAvg >= 4.0 ? "badge-ok" : "badge-warn"}">${fAvg >= 4.0 ? "Cumple" : "Bajo meta"}</small>
    </div>
    <div class="kpi">
      <span>Utilidad (≥4.0)</span>
      <strong>${uAvg}</strong>
      <small class="${uAvg >= 4.0 ? "badge-ok" : "badge-warn"}">${uAvg >= 4.0 ? "Cumple" : "Bajo meta"}</small>
    </div>
    <div class="kpi">
      <span>Disp. pago (≥3.5)</span>
      <strong>${pAvg}</strong>
      <small class="${pAvg >= 3.5 ? "badge-ok" : "badge-warn"}">${pAvg >= 3.5 ? "Cumple" : "Bajo meta"}</small>
    </div>
  `;
}

document.getElementById("testForm").addEventListener("submit", (e) => {
  e.preventDefault();
  state.sesionesTest.push({
    segundos: Number(document.getElementById("testSegundos").value),
    facilidad: Number(document.getElementById("testFacilidad").value),
    utilidad: Number(document.getElementById("testUtilidad").value),
    pago: Number(document.getElementById("testPago").value)
  });
  renderTest();
});

// Inicialización
renderRegistro();
renderSimulador();
renderCapacitacion();
renderTest();