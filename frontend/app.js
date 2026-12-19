/**
 * SMART INDUSTRIAL ENERGY AI – FRONTEND CONTROLLER
 * 3-Panel Streamlined Architecture for College Demonstration:
 * 1. Machine Diagnosis & Multi-Machine Comparison (Why it's happening, What to do & why)
 * 2. Autonomous Agentic AI Pipeline
 * 3. AI Maintenance Copilot (Chatbot with RAG citations)
 */

let machinesList = [];
let activeMachineId = 'M-101';

document.addEventListener('DOMContentLoaded', () => {
  if (window.lucide) lucide.createIcons();
  startClock();
  setupNav();
  loadMachines();
  runFleetComparison();
  updateAgentTelemetrySnapshot();
});

// ── Live UTC Clock ──────────────────────────────────────────────────────────
function startClock() {
  const el = document.getElementById('liveClock');
  function tick() {
    const d = new Date();
    el.textContent = d.toUTCString().slice(17, 25) + ' UTC';
  }
  tick();
  setInterval(tick, 1000);
}

// ── Navigation (3 Panels) ───────────────────────────────────────────────────
function setupNav() {
  const items = document.querySelectorAll('.nav-item');
  items.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabId = btn.getAttribute('data-tab');
      items.forEach(i => i.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      const panel = document.getElementById(tabId);
      if (panel) panel.classList.add('active');

      if (tabId === 'tab-agent') {
        updateAgentTelemetrySnapshot();
      }

      if (window.lucide) lucide.createIcons();
    });
  });
}

// ── Machines Data Loading & Selection ───────────────────────────────────────
async function loadMachines() {
  try {
    const res = await fetch('/api/machines');
    machinesList = await res.json();
    populateMachineDropdown();
    onMachineChange(); // initialize with machine 1
  } catch (e) {
    console.error('Failed to load machines:', e);
  }
}

function populateMachineDropdown() {
  const select = document.getElementById('machineSelect');
  if (!select) return;
  select.innerHTML = machinesList.map(m => `
    <option value="${m.id}">${m.name} (${m.type})</option>
  `).join('');
}

function onMachineChange() {
  const select = document.getElementById('machineSelect');
  activeMachineId = select.value;
  const m = machinesList.find(x => x.id === activeMachineId);
  if (m && m.default_readings) {
    setFormSensorValues(m.default_readings);
    runMachineDiagnosis();
    updateAgentTelemetrySnapshot();
  }
}

function updateAgentTelemetrySnapshot() {
  const badge = document.getElementById('agentMachineBadge');
  const m = machinesList.find(x => x.id === activeMachineId);
  if (badge) {
    badge.textContent = `MACHINE: ${activeMachineId} (${m ? m.name : 'Selected Unit'})`;
  }

  const grid = document.getElementById('agentTelemetryGrid');
  if (!grid) return;

  const vals = getFormSensorValues();
  const items = [
    { label: 'Vibration 1 (Radial)', val: `${vals.Vibration1.toFixed(4)} g`, isAnom: vals.Vibration1 > 0.08 },
    { label: 'Vibration 2 (Axial)', val: `${vals.Vibration2.toFixed(4)} g`, isAnom: vals.Vibration2 > 0.09 },
    { label: 'Motor Current', val: `${vals.Current.toFixed(2)} A`, isAnom: vals.Current > 2.2 },
    { label: 'Hydraulic Pressure', val: `${vals.Pressure.toFixed(2)} bar`, isAnom: vals.Pressure > 0.45 },
    { label: 'Fluid Temperature', val: `${vals.Temperature.toFixed(1)} °C`, isAnom: vals.Temperature > 82 },
    { label: 'Thermocouple', val: `${vals.Thermocouple.toFixed(1)} °C`, isAnom: vals.Thermocouple > 31 },
    { label: 'Supply Voltage', val: `${vals.Voltage.toFixed(1)} V`, isAnom: vals.Voltage < 210 || vals.Voltage > 245 },
    { label: 'Volume Flow Rate', val: `${vals.FlowRate.toFixed(1)} L/min`, isAnom: vals.FlowRate < 26 },
  ];

  grid.innerHTML = items.map(item => `
    <div class="telemetry-pill ${item.isAnom ? 'exceeded' : 'nominal'}">
      <div class="pill-label">${item.label}</div>
      <div class="pill-val">${item.val}</div>
      <div class="pill-status">${item.isAnom ? 'EXCEEDED' : 'NOMINAL'}</div>
    </div>
  `).join('');
}

function setFormSensorValues(vals) {
  document.getElementById('valVib1').value = vals.Vibration1?.toFixed(4) || "0.0270";
  document.getElementById('valVib2').value = vals.Vibration2?.toFixed(4) || "0.0396";
  document.getElementById('valCurrent').value = vals.Current?.toFixed(2) || "1.30";
  document.getElementById('valPressure').value = vals.Pressure?.toFixed(2) || "0.05";
  document.getElementById('valTemp').value = vals.Temperature?.toFixed(1) || "75.5";
  document.getElementById('valThermocouple').value = vals.Thermocouple?.toFixed(1) || "25.8";
  document.getElementById('valVoltage').value = vals.Voltage?.toFixed(1) || "224.2";
  document.getElementById('valFlow').value = vals.FlowRate?.toFixed(1) || "32.0";
}

function getFormSensorValues() {
  return {
    Vibration1: parseFloat(document.getElementById('valVib1').value) || 0,
    Vibration2: parseFloat(document.getElementById('valVib2').value) || 0,
    Current: parseFloat(document.getElementById('valCurrent').value) || 0,
    Pressure: parseFloat(document.getElementById('valPressure').value) || 0,
    Temperature: parseFloat(document.getElementById('valTemp').value) || 0,
    Thermocouple: parseFloat(document.getElementById('valThermocouple').value) || 0,
    Voltage: parseFloat(document.getElementById('valVoltage').value) || 0,
    FlowRate: parseFloat(document.getElementById('valFlow').value) || 0,
  };
}

// ── Test Presets for Demonstrations ─────────────────────────────────────────
function applyPreset(type) {
  let vals = {};
  if (type === 'normal') {
    vals = {
      Vibration1: 0.0270, Vibration2: 0.0396, Current: 1.30, Pressure: 0.05,
      Temperature: 75.5, Thermocouple: 25.8, Voltage: 224.2, FlowRate: 32.0
    };
  } else if (type === 'vibration') {
    vals = {
      Vibration1: 0.3850, Vibration2: 0.4900, Current: 1.95, Pressure: 0.08,
      Temperature: 83.2, Thermocouple: 28.5, Voltage: 220.0, FlowRate: 31.0
    };
  } else if (type === 'thermal') {
    vals = {
      Vibration1: 0.0310, Vibration2: 0.0450, Current: 1.45, Pressure: 0.07,
      Temperature: 93.5, Thermocouple: 34.0, Voltage: 224.0, FlowRate: 29.5
    };
  } else if (type === 'current') {
    vals = {
      Vibration1: 0.0350, Vibration2: 0.0480, Current: 3.25, Pressure: 0.06,
      Temperature: 84.0, Thermocouple: 27.5, Voltage: 206.5, FlowRate: 30.5
    };
  } else if (type === 'pressure') {
    vals = {
      Vibration1: 0.0320, Vibration2: 0.0410, Current: 1.60, Pressure: 1.25,
      Temperature: 78.0, Thermocouple: 26.2, Voltage: 224.0, FlowRate: 18.0
    };
  }
  setFormSensorValues(vals);
  runMachineDiagnosis();
}

// ── Run AI Machine Diagnosis ────────────────────────────────────────────────
async function runMachineDiagnosis() {
  const btn = document.getElementById('btnDiagnose');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `<span class="pulse-indicator"></span> Running 4 AI Models...`;
  }

  const payload = {
    machine_id: activeMachineId,
    sensor_readings: getFormSensorValues(),
  };

  try {
    const res = await fetch('/api/diagnose-machine', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    // Decision Banner
    const banner = document.getElementById('diagBanner');
    const statusText = document.getElementById('diagStatusText');
    const scoreEl = document.getElementById('diagScore');
    const threshEl = document.getElementById('diagThreshold');
    const votesEl = document.getElementById('diagVotes');

    scoreEl.textContent = data.ensemble_score.toFixed(4);
    threshEl.textContent = data.ensemble_threshold.toFixed(4);
    votesEl.textContent = `${data.anomaly_votes} / ${data.total_models} Models`;

    if (data.is_anomaly) {
      banner.className = 'decision-banner anomaly';
      statusText.textContent = '🚨 ANOMALY DETECTED';
    } else {
      banner.className = 'decision-banner normal';
      statusText.textContent = '✅ NORMAL (HEALTHY)';
    }

    // Individual Models
    const mb = data.model_breakdown;
    updateModelRow('diagScoreIF', 'diagVoteIF', mb.IsolationForest);
    updateModelRow('diagScoreKNN', 'diagVoteKNN', mb.KNN);
    updateModelRow('diagScorePCA', 'diagVotePCA', mb.PCA);
    updateModelRow('diagScoreAE', 'diagVoteAE', mb.Autoencoder);

    // WHY IT IS HAPPENING
    const whyEl = document.getElementById('diagWhyText');
    whyEl.innerHTML = `
      <div class="diagnostic-explanation">
        <p><strong>Physical Diagnostic Finding:</strong></p>
        <p>${escapeHtml(data.why_it_is_happening)}</p>
        ${data.flagged_sensors.length > 0 ? `
          <div style="margin-top:0.75rem;">
            <strong>Exceeded Sensor Channels:</strong> 
            ${data.flagged_sensors.map(s => `<span class="citation-pill">${escapeHtml(s)}</span>`).join('')}
          </div>
        ` : ''}
      </div>
    `;

    // WHAT TO DO AND WHY
    const whatEl = document.getElementById('diagWhatToDo');
    whatEl.innerHTML = `
      <div class="action-steps-list">
        <ol style="padding-left: 1.25rem;">
          ${data.what_to_do_and_why.map(item => `
            <li style="margin-bottom: 0.75rem;">
              <strong>Action:</strong> ${escapeHtml(item.action)}<br>
              <span style="font-size:0.78rem; color:#8ba3c7;"><strong>Why:</strong> ${escapeHtml(item.why)}</span><br>
              <span class="m-vote ${item.priority === 'HIGH' ? 'anomaly' : 'normal'}" style="font-size:0.68rem; margin-top:2px; display:inline-block;">${item.priority} PRIORITY</span>
            </li>
          `).join('')}
        </ol>
      </div>
    `;

  } catch (e) {
    console.error('Diagnosis error:', e);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = `<i data-lucide="play"></i> Run All 4 AI Models & Diagnose`;
      if (window.lucide) lucide.createIcons();
    }
  }
}

function updateModelRow(scoreId, voteId, modelObj) {
  const sEl = document.getElementById(scoreId);
  const vEl = document.getElementById(voteId);
  if (!sEl || !vEl || !modelObj) return;

  sEl.textContent = `Score: ${modelObj.score.toFixed(4)} | Threshold: ${modelObj.threshold.toFixed(4)}`;
  vEl.textContent = modelObj.decision;
  vEl.className = `m-vote ${modelObj.vote ? 'anomaly' : 'normal'}`;
}

// ── Multi-Machine Fleet Comparison ──────────────────────────────────────────
async function runFleetComparison() {
  const tbody = document.getElementById('fleetTableBody');
  if (!tbody) return;

  const fleet = [
    {
      machine_id: "M-101",
      sensor_readings: { Vibration1: 0.0270, Vibration2: 0.0396, Current: 1.30, Pressure: 0.05, Temperature: 75.5, Thermocouple: 25.8, Voltage: 224.2, FlowRate: 32.0 }
    },
    {
      machine_id: "M-102",
      sensor_readings: { Vibration1: 0.3850, Vibration2: 0.4900, Current: 1.95, Pressure: 0.08, Temperature: 83.2, Thermocouple: 28.5, Voltage: 220.0, FlowRate: 31.0 }
    },
    {
      machine_id: "M-103",
      sensor_readings: { Vibration1: 0.0280, Vibration2: 0.0410, Current: 1.32, Pressure: 1.15, Temperature: 76.1, Thermocouple: 26.0, Voltage: 222.8, FlowRate: 21.0 }
    },
    {
      machine_id: "M-104",
      sensor_readings: { Vibration1: 0.0290, Vibration2: 0.0425, Current: 1.35, Pressure: 0.058, Temperature: 75.2, Thermocouple: 25.7, Voltage: 225.0, FlowRate: 31.5 }
    }
  ];

  try {
    const res = await fetch('/api/diagnose-multi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ machines: fleet })
    });
    const data = await res.json();

    tbody.innerHTML = data.machines.map(m => {
      const isAnom = m.is_anomaly;
      const r = m.sensor_readings;
      return `
        <tr>
          <td><code>${m.machine.id}</code></td>
          <td><strong>${escapeHtml(m.machine.name)}</strong></td>
          <td>${r.Vibration1?.toFixed(4) || '--'}</td>
          <td>${r.Current?.toFixed(2) || '--'} A</td>
          <td>${r.Pressure?.toFixed(2) || '--'} bar</td>
          <td>${r.Temperature?.toFixed(1) || '--'} °C</td>
          <td><strong>${m.ensemble_score.toFixed(4)}</strong></td>
          <td>${m.anomaly_votes} / 4</td>
          <td><span class="m-vote ${isAnom ? 'anomaly' : 'normal'}">${isAnom ? 'ANOMALY' : 'NORMAL'}</span></td>
        </tr>
      `;
    }).join('');

  } catch (e) {
    console.error('Fleet comparison error:', e);
  }
}

// ── Machine Inspection Report Downloads (PDF & JSON) ────────────────────────
async function downloadMachineReportPdf() {
  const btn = document.getElementById('btnDownloadPdf');
  const originalHtml = btn ? btn.innerHTML : '';
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `<span class="pulse-indicator"></span> Compiling PDF...`;
  }

  try {
    const payload = {
      machine_id: activeMachineId,
      sensor_readings: getFormSensorValues(),
    };

    const res = await fetch('/api/download-pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) throw new Error(`Server returned HTTP ${res.status}`);

    const blob = await res.blob();
    const downloadUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = downloadUrl;
    const cleanId = activeMachineId.replace(/[^a-zA-Z0-9_-]/g, '_');
    a.download = `Machine_Inspection_Report_${cleanId}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(downloadUrl);
  } catch (e) {
    alert('Failed to download PDF report: ' + e.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = originalHtml;
      if (window.lucide) lucide.createIcons();
    }
  }
}

async function downloadMachineReportJson() {
  const btn = document.getElementById('btnDownloadJson');
  const originalHtml = btn ? btn.innerHTML : '';
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `<span class="pulse-indicator"></span> Generating JSON...`;
  }

  try {
    const payload = {
      machine_id: activeMachineId,
      sensor_readings: getFormSensorValues(),
    };

    const res = await fetch('/api/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) throw new Error(`Server returned HTTP ${res.status}`);

    const data = await res.json();
    const jsonBlob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const downloadUrl = window.URL.createObjectURL(jsonBlob);
    const a = document.createElement('a');
    a.href = downloadUrl;
    const cleanId = activeMachineId.replace(/[^a-zA-Z0-9_-]/g, '_');
    a.download = `Machine_Inspection_Report_${cleanId}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(downloadUrl);
  } catch (e) {
    alert('Failed to export JSON report: ' + e.message);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = originalHtml;
      if (window.lucide) lucide.createIcons();
    }
  }
}

// ── Agentic AI Pipeline ─────────────────────────────────────────────────────
async function launchAgenticPipeline() {
  const btn = document.getElementById('btnRunAgent');
  btn.disabled = true;
  btn.innerHTML = `<span class="pulse-indicator"></span> Agent Running Tools 1–5...`;

  // Reset steps
  for (let i = 1; i <= 5; i++) {
    setAgentStepState(i, 'pending');
  }

  // Animate first step
  setAgentStepState(1, 'running');

  const payload = {
    machine_id: activeMachineId,
    experiment_id: 'valve1/1',
    sensor_readings: getFormSensorValues(),
  };

  try {
    const res = await fetch('/api/agent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    // Mark steps done
    for (let i = 1; i <= 5; i++) {
      setAgentStepState(i, 'done');
    }

    const container = document.getElementById('agentResultsContainer');
    container.style.display = 'block';

    // Tool 1: Sensor Analysis Table
    const t1 = data.sensor_analysis;
    const t1Badge = document.getElementById('t1StatusBadge');
    if (t1Badge) {
      t1Badge.className = `tool-tag ${t1.status === 'CRITICAL' ? 'anomaly' : (t1.status === 'WARNING' ? 'warning' : 'normal')}`;
      t1Badge.textContent = `${t1.status} STATUS`;
    }

    const t1El = document.getElementById('t1Content');
    const flagged = t1.flagged_sensors || [];
    t1El.innerHTML = `
      <div class="agent-tool-summary mb-2">
        <strong>${escapeHtml(t1.summary)}</strong>
      </div>
      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Sensor</th>
              <th>Measured</th>
              <th>Design Limits</th>
              <th>Deviation</th>
              <th>Severity</th>
            </tr>
          </thead>
          <tbody>
            ${flagged.length > 0 ? flagged.map(f => `
              <tr>
                <td><strong>${escapeHtml(f.sensor)}</strong><br><span style="font-size:0.8rem; color:#8ba3c7;">${escapeHtml(f.subsystem)}</span></td>
                <td><code style="color:#ff3366;">${f.measured} ${f.unit}</code></td>
                <td>${f.safe_range}</td>
                <td><strong style="color:#ff3366;">${f.deviation_pct}</strong></td>
                <td><span class="m-vote ${f.severity === 'CRITICAL' ? 'anomaly' : 'warning'}">${f.severity}</span></td>
              </tr>
            `).join('') : `
              <tr>
                <td colspan="5" style="text-align:center; color:#00ff88; padding:1rem;">
                  ✅ All ${t1.total_analyzed || 8} sensor channels operating within design boundaries.
                </td>
              </tr>
            `}
          </tbody>
        </table>
      </div>
    `;

    // Tool 2: 4-Model Anomaly Detection Consensus
    const t2 = data.anomaly_detection;
    const t2Badge = document.getElementById('t2StatusBadge');
    if (t2Badge) {
      t2Badge.className = `tool-tag ${t2.ensemble_decision === 'ANOMALY' ? 'anomaly' : 'normal'}`;
      t2Badge.textContent = `${t2.ensemble_decision} (${t2.anomaly_votes})`;
    }

    const t2El = document.getElementById('t2Content');
    const mb = t2.models_breakdown || {};
    t2El.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; padding:0.75rem 1rem; background:rgba(0,240,255,0.06); border-radius:8px; border:1px solid rgba(0,240,255,0.2);">
        <div>Ensemble Score: <strong style="color:#00f0ff; font-size:1.15rem;">${t2.ensemble_score}</strong> (Cutoff: ${t2.decision_threshold})</div>
        <div>Model Consensus: <strong style="color:${t2.ensemble_decision === 'ANOMALY' ? '#ff3366' : '#00ff88'}; font-size:1.1rem;">${t2.anomaly_votes}</strong></div>
      </div>
      <div class="individual-models-list">
        ${Object.entries(mb).map(([name, m]) => `
          <div class="model-row-item">
            <div class="m-name">${name}</div>
            <div class="m-val">Score: ${m.score} | Threshold: ${m.threshold}</div>
            <div class="m-vote ${m.decision === 'ANOMALY' ? 'anomaly' : 'normal'}">${m.decision}</div>
          </div>
        `).join('')}
      </div>
    `;

    // Tool 3: RAG Retrieval Technical Citations
    const t3 = data.rag_retrieval;
    const t3El = document.getElementById('t3Content');
    const docs = t3.docs_retrieved || [];
    t3El.innerHTML = `
      <div class="agent-tool-summary mb-2">
        Retrieved <strong>${docs.length}</strong> authoritative engineering references from FAISS vector knowledge base.
      </div>
      <div class="rag-citations-stack">
        ${docs.map((d, i) => `
          <div class="rag-doc-card">
            <div class="rag-doc-header">
              <span class="rag-doc-title">📄 [${i+1}] ${escapeHtml(d.source)}</span>
              <span class="rag-doc-page">Page ${d.page} · Similarity ${(d.relevance_score * 100).toFixed(0)}%</span>
            </div>
            <p class="rag-doc-text">"${escapeHtml(d.excerpt)}"</p>
          </div>
        `).join('')}
      </div>
    `;

    // Tool 4: Inspection Findings & Root Cause
    const t4 = data.inspection_report;
    const t4El = document.getElementById('t4Content');
    const whyList = t4.why_it_happened || [];
    t4El.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.85rem;">
        <div>Health Score: <strong style="color:#00f0ff; font-size:1.2rem;">${t4.health_score_pct || 'N/A'}</strong></div>
        <div>Status: <span class="m-vote ${t4.health_status && t4.health_status.includes('ANOMALY') ? 'anomaly' : 'normal'}">${t4.health_status}</span></div>
      </div>
      <h5 style="color:#00f0ff; margin-bottom:0.5rem; font-size:1rem;">Root Cause Analysis ("Why It Has Happened"):</h5>
      <ul style="padding-left:1.25rem; font-size:1.05rem; line-height:1.6; color:#f0f6fc;">
        ${whyList.map(w => `<li style="margin-bottom:0.5rem;">${escapeHtml(w)}</li>`).join('')}
      </ul>
    `;

    // Tool 5: Prioritized Maintenance Action Plan
    const t5 = data.maintenance_plan;
    const t5Badge = document.getElementById('t5UrgencyBadge');
    if (t5Badge) {
      t5Badge.className = `tool-tag ${t5.urgency_level === 'IMMEDIATE' || t5.urgency_level === 'URGENT' ? 'anomaly' : 'normal'}`;
      t5Badge.textContent = `${t5.urgency_level} PRIORITY`;
    }

    const t5El = document.getElementById('t5Content');
    const actions = t5.prioritized_actions || [];
    t5El.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.2rem;">
        <div>
          <span class="m-vote ${t5.urgency_level === 'IMMEDIATE' || t5.urgency_level === 'URGENT' ? 'anomaly' : 'normal'}" style="font-size:0.95rem; padding:0.4rem 0.8rem;">${t5.urgency_level} PRIORITY</span>
          <span style="margin-left:1rem; color:#a2bcdb; font-size:1.05rem;">Recommended Timeframe: <strong style="color:#f0f6fc;">${t5.recommended_timeframe}</strong></span>
        </div>
        <div style="font-size:0.95rem; color:#00f0ff;">
          Models Voting Anomaly: <strong>${t5.anomaly_votes}</strong>
        </div>
      </div>

      <h4 style="color:#00f0ff; margin-bottom:0.75rem; font-size:1.15rem;">Synthesized Actionable Maintenance Steps:</h4>
      <ol style="padding-left:1.4rem; font-size:1.1rem; line-height:1.7;">
        ${actions.map((a, idx) => `
          <li style="margin-bottom:0.85rem;">
            <strong>${escapeHtml(a.action)}</strong><br>
            <span style="font-size:0.95rem; color:#a2bcdb;">Reasoning: ${escapeHtml(a.reason || '')}</span><br>
            <span style="font-size:0.85rem; color:#8ba3c7;">Assigned Team: <strong style="color:#00f0ff;">${escapeHtml(a.responsible)}</strong> | Urgency: <strong style="color:${a.urgency.includes('URGENT') ? '#ff3366' : '#00ff88'}">${a.urgency}</strong></span>
          </li>
        `).join('')}
      </ol>

      <div style="margin-top:1.2rem; padding:1rem; background:rgba(255,183,0,0.1); border-left:4px solid #ffb700; border-radius:6px; font-size:0.95rem; color:#ffdd88;">
        <strong>Safety Protocol:</strong> ${escapeHtml(t5.safety_note)}
      </div>
    `;

    if (window.lucide) lucide.createIcons();

  } catch (e) {
    alert('Autonomous Agent execution error: ' + e.message);
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<i data-lucide="play-circle"></i> Launch Autonomous Agent`;
    if (window.lucide) lucide.createIcons();
  }
}

function setAgentStepState(num, state) {
  const el = document.getElementById(`agStep${num}`);
  if (!el) return;
  el.className = `pipeline-step ${state === 'running' ? 'active' : ''} ${state === 'done' ? 'done' : ''}`;
  const badge = el.querySelector('.step-status');
  badge.className = `step-status ${state}`;
  badge.textContent = state.toUpperCase();
}

// ── AI Maintenance Copilot (Chatbot) ────────────────────────────────────────
async function submitUserChat() {
  const input = document.getElementById('userChatInput');
  const text = input.value.trim();
  if (!text) return;

  input.value = '';
  appendUserBubble(text);

  const btn = document.getElementById('btnSendChat');
  btn.disabled = true;

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: text,
        machine_id: activeMachineId,
        sensor_readings: getFormSensorValues()
      })
    });
    const data = await res.json();
    appendAiBubble(data.reply, data.citations);
  } catch (e) {
    appendAiBubble(`⚠️ Communication error: ${e.message}`, []);
  } finally {
    btn.disabled = false;
  }
}

function sendQuickChat(promptText) {
  const input = document.getElementById('userChatInput');
  input.value = promptText;
  submitUserChat();
}

function appendUserBubble(text) {
  const stream = document.getElementById('chatStream');
  const div = document.createElement('div');
  div.className = 'chat-msg user';
  div.innerHTML = `
    <div class="msg-avatar"><i data-lucide="user"></i></div>
    <div class="msg-content">
      <div class="msg-header">Operator · Active Machine</div>
      <p>${escapeHtml(text)}</p>
    </div>
  `;
  stream.appendChild(div);
  stream.scrollTop = stream.scrollHeight;
  if (window.lucide) lucide.createIcons();
}

function appendAiBubble(replyText, citations) {
  const stream = document.getElementById('chatStream');
  const div = document.createElement('div');
  div.className = 'chat-msg ai';

  let citeHtml = '';
  if (citations && citations.length > 0) {
    citeHtml = `
      <div class="citations-box">
        <strong>📚 Supporting Technical Literature (FAISS Grounding):</strong><br>
        ${citations.map(c => `
          <span class="citation-pill" title="${escapeHtml(c.snippet)}">
            📄 ${escapeHtml(c.source)} (p.${c.page})
          </span>
        `).join('')}
      </div>
    `;
  }

  div.innerHTML = `
    <div class="msg-avatar"><i data-lucide="bot"></i></div>
    <div class="msg-content">
      <div class="msg-header">AI Maintenance Copilot · <span class="text-cyan">RAG Grounded</span></div>
      <div>${formatMarkdown(replyText)}</div>
      ${citeHtml}
    </div>
  `;
  stream.appendChild(div);
  stream.scrollTop = stream.scrollHeight;
  if (window.lucide) lucide.createIcons();
}

// ── Helpers ─────────────────────────────────────────────────────────────────
function escapeHtml(str) {
  if (!str) return '';
  return str.toString()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatMarkdown(text) {
  if (!text) return '';
  return escapeHtml(text)
    .replace(/^### (.*$)/gim, '<h4 style="color:#00f0ff; margin:0.6rem 0 0.3rem;">$1</h4>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code style="color:#00f0ff; background:rgba(0,240,255,0.1); padding:2px 4px; border-radius:3px;">$1</code>')
    .replace(/\n\n/g, '<br><br>')
    .replace(/\n/g, '<br>');
}
