/* ==========================================================================
   Wonderful Indonesia — Partner Feedback Form (/feedback)
   Validates & persists submissions to localStorage for /dashboard review
   ========================================================================== */

import { addFeedbackEntry } from './content-store.js';

const formEl = document.getElementById('feedback-form');
const successEl = document.getElementById('fb-success');
const successSummaryEl = document.getElementById('fb-success-summary');
const resetBtn = document.getElementById('fb-reset-btn');
const errorEl = document.getElementById('fb-error');

const ratingInput = document.getElementById('fb-rating');
const ratingCaption = document.getElementById('fb-rating-caption');
const starButtons = document.querySelectorAll('#fb-rating-group .feedback-star-btn');

const RATING_LABELS = {
  0: 'Optional — Click a star to rate',
  1: '1 / 5 — Needs Improvement (click again to clear)',
  2: '2 / 5 — Fair (click again to clear)',
  3: '3 / 5 — Good (click again to clear)',
  4: '4 / 5 — Very Good (click again to clear)',
  5: '5 / 5 — Excellent (click again to clear)'
};

function setRating(val) {
  const num = Math.max(0, Math.min(5, Number(val) || 0));
  if (ratingInput) ratingInput.value = String(num);
  if (ratingCaption) ratingCaption.textContent = RATING_LABELS[num] || RATING_LABELS[0];

  starButtons.forEach((btn) => {
    const starVal = Number(btn.dataset.rating);
    const selected = num > 0 && starVal <= num;
    btn.classList.toggle('is-selected', selected);
    btn.setAttribute('aria-pressed', String(num > 0 && starVal === num));
  });
}

starButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const clicked = Number(btn.dataset.rating);
    const current = Number(ratingInput?.value || 0);
    setRating(clicked === current ? 0 : clicked);
  });
});

formEl?.addEventListener('submit', (event) => {
  event.preventDefault();
  if (errorEl) errorEl.hidden = true;

  const name = document.getElementById('fb-name')?.value.trim() || '';
  const email = document.getElementById('fb-email')?.value.trim() || '';
  const organization = document.getElementById('fb-org')?.value.trim() || '';
  const country = document.getElementById('fb-country')?.value || 'Other';
  const topic = document.getElementById('fb-topic')?.value || 'General Feedback';
  const rating = Number(ratingInput?.value || 0);
  const message = document.getElementById('fb-message')?.value.trim() || '';

  if (!name || !email || !message) {
    if (errorEl) {
      errorEl.textContent = 'Please complete your name, business email, and feedback message.';
      errorEl.hidden = false;
    }
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    if (errorEl) {
      errorEl.textContent = 'Please enter a valid email address.';
      errorEl.hidden = false;
    }
    return;
  }

  addFeedbackEntry({ name, organization, country, email, topic, rating, message });

  if (successSummaryEl) {
    const ratingText = rating > 0 ? ` (${rating}/5)` : '';
    successSummaryEl.textContent = `Thank you, ${name}. Your ${topic} submission${ratingText} has been saved and is now visible in the Marketing Dashboard.`;
  }

  formEl.hidden = true;
  if (successEl) successEl.hidden = false;
});

resetBtn?.addEventListener('click', () => {
  formEl?.reset();
  setRating(0);
  if (errorEl) errorEl.hidden = true;
  if (successEl) successEl.hidden = true;
  if (formEl) formEl.hidden = false;
});
