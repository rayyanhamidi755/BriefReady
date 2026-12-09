export const SAMPLE_REQUEST = 'I want a modern e-commerce website for my clothing brand. It should have product listings, payment integration and an admin panel. Make it mobile-friendly and complete it as soon as possible.';

export function countByStatus(requirements = []) {
  return requirements.reduce((counts, item) => {
    const key = String(item.status || '').toUpperCase();
    if (key in counts) counts[key] += 1;
    return counts;
  }, { CONFIRMED: 0, UNCLEAR: 0, MISSING: 0 });
}

export function formatDate(value) {
  if (!value) return 'Just now';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Just now';
  return new Intl.DateTimeFormat(undefined, {
    day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit',
  }).format(date);
}

export function titleCase(value = '') {
  return String(value).toLowerCase().replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function toBriefText(brief = {}) {
  const sections = [
    ['Project', brief.projectTitle],
    ['Overview', brief.overview],
    ['Objectives', brief.objectives],
    ['Confirmed scope', brief.confirmedScope],
    ['To be confirmed', brief.toBeConfirmed],
    ['Constraints', brief.constraints],
    ['Timeline', brief.timeline],
    ['Budget', brief.budget],
    ['Responsibilities', brief.responsibilities],
    ['Acceptance criteria', brief.acceptanceCriteria],
  ];
  return sections.map(([label, value]) => {
    const lines = Array.isArray(value)
      ? (value.length ? value.map((item) => `• ${item}`).join('\n') : '—')
      : (value || '—');
    return `${label}\n${lines}`;
  }).join('\n\n');
}

export function getHighlightedSegments(text = '', requirements = [], vagueTerms = [], selectedId = null) {
  if (!text) return [];
  const candidates = [];
  const addMatches = (phrase, type, id) => {
    if (!phrase || typeof phrase !== 'string') return;
    const source = text.toLocaleLowerCase();
    const target = phrase.toLocaleLowerCase();
    let from = 0;
    while (from < source.length) {
      const index = source.indexOf(target, from);
      if (index < 0) break;
      candidates.push({ start: index, end: index + phrase.length, type, id, selected: id === selectedId });
      from = index + Math.max(1, target.length);
    }
  };

  // Short exact evidence is preferred over long sentence quotes to keep highlights specific.
  (vagueTerms || []).forEach((item) => addMatches(item.evidenceQuote || item.term, 'vague', item.id));
  (requirements || []).forEach((item) => {
    if (item.evidenceVerified && item.evidenceQuote) addMatches(item.evidenceQuote, String(item.status || 'confirmed').toLowerCase(), item.id);
  });
  candidates.sort((a, b) => (a.start - b.start) || ((a.end - a.start) - (b.end - b.start)));

  const chosen = [];
  for (const candidate of candidates) {
    const overlaps = chosen.some((item) => candidate.start < item.end && candidate.end > item.start);
    if (!overlaps) chosen.push(candidate);
  }
  chosen.sort((a, b) => a.start - b.start);

  const segments = [];
  let cursor = 0;
  chosen.forEach((item) => {
    if (item.start > cursor) segments.push({ text: text.slice(cursor, item.start), type: 'plain' });
    segments.push({ text: text.slice(item.start, item.end), type: item.type, id: item.id, selected: item.selected });
    cursor = item.end;
  });
  if (cursor < text.length) segments.push({ text: text.slice(cursor), type: 'plain' });
  return segments.length ? segments : [{ text, type: 'plain' }];
}

export function getErrorMessage(error) {
  if (error?.status === 400 || error?.status === 422) return error.message || 'Please check the request and try again.';
  if (error?.status === 503 || error?.status === 504) return error.message || 'The AI service is temporarily unavailable. Please retry.';
  if (error?.status === 502) return error.message || 'The AI service could not complete the request. Please retry.';
  if (error instanceof TypeError) return 'Could not reach the BriefReady backend. Make sure Spring Boot is running on port 8080.';
  return error?.message || 'Something went wrong. Please try again.';
}
