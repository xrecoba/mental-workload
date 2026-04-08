/**
 * Women's Mental Workload Study — Survey Logic
 * Handles: section navigation, validation, scoring, CSV export
 */

'use strict';

// ─── State ────────────────────────────────────────────────────────────────────

const TOTAL_SECTIONS = 6;   // Sections 1–6 (0 is welcome, complete is separate)
let currentSection = 0;

// ─── Section definitions (for validation & progress) ─────────────────────────

const SECTION_CONFIG = {
  1: {
    label: 'About You',
    requiredFields: ['age', 'employment', 'relationship', 'children', 'eldercare', 'education'],
    optionalFields: ['country'],
  },
  2: {
    label: 'Professional Life',
    requiredFields: [],
    optionalFields: ['work_hours', 'work_arrangement', 'work_l1', 'work_l2', 'work_l3', 'work_l4'],
  },
  3: {
    label: 'Household Mental Load',
    requiredFields: [],
    optionalFields: ['hh_l1', 'hh_l2', 'hh_l3', 'hh_l4', 'hh_l5', 'hh_l6', 'hh_l7', 'hh_l8'],
  },
  4: {
    label: 'Caregiving',
    requiredFields: [],
    optionalFields: ['care_l1', 'care_l2', 'care_l3', 'care_l4', 'care_l5', 'care_l6'],
  },
  5: {
    label: 'Emotional Labor',
    requiredFields: [],
    optionalFields: ['el_l1', 'el_l2', 'el_l3', 'el_l4', 'el_l5', 'el_l6'],
  },
  6: {
    label: 'Cognitive Load & Wellbeing',
    requiredFields: [],
    optionalFields: ['tlx_mental', 'tlx_temporal', 'tlx_effort', 'tlx_performance', 'tlx_frustration', 'sleep_quality', 'personal_time', 'overwhelm'],
  },
};

// Domain groupings for score summary
const DOMAINS = [
  {
    key: 'professional',
    label: 'Professional Mental Load',
    fields: ['work_l1', 'work_l2', 'work_l3', 'work_l4'],
    max: 5,
  },
  {
    key: 'household',
    label: 'Household Mental Load',
    fields: ['hh_l1', 'hh_l2', 'hh_l3', 'hh_l4', 'hh_l5', 'hh_l6', 'hh_l7'],
    max: 5,
    reverseFields: ['hh_l8'],
  },
  {
    key: 'caregiving',
    label: 'Caregiving Load',
    fields: ['care_l1', 'care_l2', 'care_l3', 'care_l4', 'care_l5', 'care_l6'],
    max: 5,
    excludeNA: true,
  },
  {
    key: 'emotional',
    label: 'Emotional Labor',
    fields: ['el_l1', 'el_l2', 'el_l3', 'el_l4', 'el_l5', 'el_l6'],
    max: 5,
  },
  {
    key: 'nasa_tlx',
    label: 'NASA-TLX Workload (avg)',
    fields: ['tlx_mental', 'tlx_temporal', 'tlx_effort', 'tlx_frustration'],
    max: 10,
    reverseFields: ['tlx_performance'],
  },
  {
    key: 'wellbeing',
    label: 'Personal Wellbeing',
    fields: ['sleep_quality', 'personal_time'],
    max: 5,
  },
];

// ─── Initialisation ────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  // Nothing special needed on load — start at welcome section
});

// ─── Welcome / Consent ────────────────────────────────────────────────────────

function startSurvey() {
  const consentCheck = document.getElementById('consentCheck');
  const consentError = document.getElementById('consentError');

  if (!consentCheck.checked) {
    consentError.hidden = false;
    consentCheck.focus();
    return;
  }

  consentError.hidden = true;
  goToSection(1);
}

// ─── Section Navigation ───────────────────────────────────────────────────────

function navigateSection(direction) {
  const validationMsg = document.getElementById('validationMsg');
  validationMsg.textContent = '';

  if (direction === 1) {
    // Validate current section before advancing
    const errors = validateSection(currentSection);
    if (errors.length > 0) {
      validationMsg.textContent = 'Please answer the required questions before continuing.';
      highlightErrors(currentSection, errors);
      scrollToFirstError();
      return;
    }
    clearErrors(currentSection);
  }

  const nextSection = currentSection + direction;

  if (nextSection < 1) return;

  if (nextSection > TOTAL_SECTIONS) {
    // Submit
    submitSurvey();
    return;
  }

  goToSection(nextSection);
}

function goToSection(sectionNumber) {
  // Hide current
  const current = document.querySelector('.survey-section.active');
  if (current) current.classList.remove('active');

  // Show new
  const next = document.getElementById(`section-${sectionNumber}`);
  if (next) {
    next.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  currentSection = sectionNumber;
  updateProgress(sectionNumber);
  updateNavControls(sectionNumber);
}

// ─── Progress ─────────────────────────────────────────────────────────────────

function updateProgress(sectionNumber) {
  const container = document.getElementById('progressContainer');
  const bar = document.getElementById('progressBar');
  const label = document.getElementById('progressLabel');

  if (sectionNumber === 0) {
    container.hidden = true;
    return;
  }

  container.hidden = false;
  const pct = ((sectionNumber - 1) / TOTAL_SECTIONS) * 100;
  bar.style.width = `${pct}%`;
  label.textContent = `Section ${sectionNumber} of ${TOTAL_SECTIONS}`;
}

// ─── Navigation Controls ──────────────────────────────────────────────────────

function updateNavControls(sectionNumber) {
  const controls = document.getElementById('navControls');
  const btnBack = document.getElementById('btnBack');
  const btnNext = document.getElementById('btnNext');

  controls.hidden = false;
  btnBack.disabled = sectionNumber <= 1;
  btnBack.style.visibility = sectionNumber <= 1 ? 'hidden' : 'visible';
  btnNext.textContent = sectionNumber === TOTAL_SECTIONS ? 'Submit ✓' : 'Next →';
}

// ─── Validation ───────────────────────────────────────────────────────────────

function validateSection(sectionNumber) {
  const config = SECTION_CONFIG[sectionNumber];
  if (!config) return [];

  const errors = [];

  for (const field of config.requiredFields) {
    const value = getFieldValue(field);
    if (!value) {
      errors.push(field);
    }
  }

  return errors;
}

function getFieldValue(fieldName) {
  // Radio buttons
  const radio = document.querySelector(`input[name="${fieldName}"]:checked`);
  if (radio) return radio.value;

  // Text inputs
  const text = document.querySelector(`input[name="${fieldName}"], textarea[name="${fieldName}"]`);
  if (text) return text.value.trim() || null;

  // Named ID
  const byId = document.getElementById(fieldName);
  if (byId) return byId.value.trim() || null;

  return null;
}

function getAllFieldValue(fieldName) {
  // Same as getFieldValue but also returns empty string for optional fields
  const radio = document.querySelector(`input[name="${fieldName}"]:checked`);
  if (radio) return radio.value;

  const text = document.getElementById(fieldName) ||
               document.querySelector(`input[name="${fieldName}"]`) ||
               document.querySelector(`textarea[name="${fieldName}"]`);
  if (text) return text.value.trim();

  return '';
}

function highlightErrors(sectionNumber, errorFields) {
  const section = document.getElementById(`section-${sectionNumber}`);
  if (!section) return;

  errorFields.forEach(field => {
    const group = section.querySelector(`[data-field="${field}"]`);
    if (group) {
      const parent = group.closest('.form-group') || group;
      parent.classList.add('has-error');

      // Add inline error message if not already there
      if (!parent.querySelector('.field-error')) {
        const err = document.createElement('p');
        err.className = 'field-error';
        err.textContent = 'This question is required.';
        parent.appendChild(err);
      }
    }
  });
}

function clearErrors(sectionNumber) {
  const section = document.getElementById(`section-${sectionNumber}`);
  if (!section) return;

  section.querySelectorAll('.has-error').forEach(el => el.classList.remove('has-error'));
  section.querySelectorAll('.field-error').forEach(el => el.remove());
}

function scrollToFirstError() {
  const firstError = document.querySelector('.has-error');
  if (firstError) {
    firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

// ─── Collect All Responses ────────────────────────────────────────────────────

function collectAllResponses() {
  const allFields = [
    // Demographics
    'age', 'employment', 'relationship', 'children', 'eldercare', 'education', 'country',
    // Professional
    'work_hours', 'work_arrangement', 'work_l1', 'work_l2', 'work_l3', 'work_l4',
    // Household
    'hh_l1', 'hh_l2', 'hh_l3', 'hh_l4', 'hh_l5', 'hh_l6', 'hh_l7', 'hh_l8',
    // Caregiving
    'care_l1', 'care_l2', 'care_l3', 'care_l4', 'care_l5', 'care_l6',
    // Emotional Labor
    'el_l1', 'el_l2', 'el_l3', 'el_l4', 'el_l5', 'el_l6',
    // Cognitive Load
    'tlx_mental', 'tlx_temporal', 'tlx_effort', 'tlx_performance', 'tlx_frustration',
    'sleep_quality', 'personal_time', 'overwhelm', 'open_text',
  ];

  const responses = {};
  allFields.forEach(field => {
    responses[field] = getAllFieldValue(field);
  });

  // Add computed domain scores
  const scores = computeScores(responses);
  Object.assign(responses, scores);

  // Add metadata
  responses.submitted_at = new Date().toISOString();
  responses.survey_version = '1.0';

  return responses;
}

// ─── Score Computation ────────────────────────────────────────────────────────

function computeScores(responses) {
  const scores = {};

  DOMAINS.forEach(domain => {
    const values = [];

    (domain.fields || []).forEach(f => {
      const v = parseFloat(responses[f]);
      if (!isNaN(v) && v > 0) values.push(v);  // 0 = N/A, skip
    });

    (domain.reverseFields || []).forEach(f => {
      const v = parseFloat(responses[f]);
      if (!isNaN(v) && v > 0) {
        values.push(domain.max - v + 1);  // Reverse score
      }
    });

    if (values.length > 0) {
      const avg = values.reduce((a, b) => a + b, 0) / values.length;
      scores[`score_${domain.key}`] = avg.toFixed(2);
      scores[`score_${domain.key}_pct`] = ((avg / domain.max) * 100).toFixed(1);
    } else {
      scores[`score_${domain.key}`] = 'N/A';
      scores[`score_${domain.key}_pct`] = 'N/A';
    }
  });

  return scores;
}

// ─── Submit Survey ────────────────────────────────────────────────────────────

function submitSurvey() {
  // Validate last section
  const errors = validateSection(currentSection);
  if (errors.length > 0) {
    document.getElementById('validationMsg').textContent =
      'Please answer the required questions before submitting.';
    highlightErrors(currentSection, errors);
    scrollToFirstError();
    return;
  }

  const responses = collectAllResponses();
  renderScoreSummary(responses);

  // Hide nav controls
  document.getElementById('navControls').hidden = true;
  document.getElementById('progressContainer').hidden = true;

  // Show completion
  document.querySelector('.survey-section.active')?.classList.remove('active');
  document.getElementById('section-complete').classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // Store for CSV download
  window._surveyResponses = responses;
}

// ─── Score Summary Rendering ──────────────────────────────────────────────────

function renderScoreSummary(responses) {
  const container = document.getElementById('scoreSummary');
  container.innerHTML = '';

  DOMAINS.forEach(domain => {
    const pct = responses[`score_${domain.key}_pct`];
    const avg = responses[`score_${domain.key}`];

    if (avg === 'N/A') return;  // Skip N/A domains (e.g. caregiving if no dependents)

    const card = document.createElement('div');
    card.className = 'score-card';

    card.innerHTML = `
      <div class="score-card-label">${domain.label}</div>
      <div class="score-bar-wrap">
        <div class="score-bar-fill" style="width: 0%" data-target="${pct}"></div>
      </div>
      <div class="score-card-value">${avg} / ${domain.max}</div>
    `;

    container.appendChild(card);
  });

  // Animate bars after paint
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      container.querySelectorAll('.score-bar-fill').forEach(bar => {
        bar.style.width = `${bar.dataset.target}%`;
      });
    });
  });
}

// ─── CSV Export ───────────────────────────────────────────────────────────────

function downloadCSV() {
  const responses = window._surveyResponses;
  if (!responses) return;

  const headers = Object.keys(responses);
  const values = headers.map(h => {
    const v = String(responses[h] ?? '');
    // Escape for CSV: wrap in quotes if contains comma, newline, or quote
    if (v.includes(',') || v.includes('\n') || v.includes('"')) {
      return `"${v.replace(/"/g, '""')}"`;
    }
    return v;
  });

  const csvContent = [
    headers.join(','),
    values.join(','),
  ].join('\r\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

  const a = document.createElement('a');
  a.href = url;
  a.download = `mental-workload-survey-${timestamp}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ─── Restart ──────────────────────────────────────────────────────────────────

function restartSurvey() {
  // Reset all form elements
  document.querySelectorAll('input[type="radio"]').forEach(r => { r.checked = false; });
  document.querySelectorAll('input[type="checkbox"]').forEach(c => { c.checked = false; });
  document.querySelectorAll('input[type="text"], textarea').forEach(t => { t.value = ''; });

  // Clear errors
  document.querySelectorAll('.has-error').forEach(el => el.classList.remove('has-error'));
  document.querySelectorAll('.field-error').forEach(el => el.remove());

  // Clear stored data
  window._surveyResponses = null;

  // Go back to welcome
  document.querySelector('.survey-section.active')?.classList.remove('active');
  document.getElementById('section-0').classList.add('active');
  document.getElementById('navControls').hidden = true;
  document.getElementById('progressContainer').hidden = true;

  currentSection = 0;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ─── Auto-clear validation message when user interacts ───────────────────────

document.addEventListener('change', (e) => {
  if (e.target.matches('input[type="radio"], input[type="checkbox"]')) {
    const msg = document.getElementById('validationMsg');
    if (msg) msg.textContent = '';

    // Remove error styling for the group that was just answered
    const group = e.target.closest('[data-field]');
    if (group) {
      const parent = group.closest('.form-group') || group;
      parent.classList.remove('has-error');
      parent.querySelector('.field-error')?.remove();
    }
  }
});
