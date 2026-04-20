/**
 * 0–100 score: every important section must be filled for 100% (projects, languages, resume, etc.).
 * @param {object} [sessionUser] — optional auth user for avatar when API omits nested `profile.user`.
 */
export function getCandidateProfileCompletionPercent(profile, sessionUser) {
  if (!profile || typeof profile !== 'object') return 0;
  const location = String(profile.location || '').trim();
  const headline =
    String(profile.title || '').trim() || String(profile.summary || '').trim();
  const skills = Array.isArray(profile.skills) ? profile.skills.filter(Boolean) : [];
  const resume = String(profile.resumeUrl || '').trim();
  const exp = Array.isArray(profile.experience) ? profile.experience : [];
  const hasExp = exp.some(
    (e) => e && (String(e.company || '').trim() || String(e.role || '').trim())
  );
  const edu = Array.isArray(profile.education) ? profile.education : [];
  const hasEdu = edu.some(
    (e) => e && (String(e.institution || '').trim() || String(e.degree || '').trim())
  );
  const hasWorkOrEducation = hasExp || hasEdu;
  const phone = String(profile.phone || '').trim();
  const industry = String(profile.industry || '').trim();
  const summary = String(profile.summary || '').trim();
  const avatarUrl =
    String(sessionUser?.avatarUrl || '').trim() ||
    (profile.user && typeof profile.user === 'object'
      ? String(profile.user.avatarUrl || '').trim()
      : '');

  const projects = Array.isArray(profile.projects) ? profile.projects : [];
  const hasProject = projects.some((p) => String(p?.title || '').trim());

  const langs = Array.isArray(profile.languages) ? profile.languages : [];
  const hasLanguage = langs.some((l) => String(l?.language || '').trim());

  const chunks = [
    !!location,
    !!headline,
    skills.length > 0,
    !!resume,
    hasWorkOrEducation,
    !!phone,
    !!industry,
    summary.length >= 40,
    !!avatarUrl,
    hasProject,
    hasLanguage
  ];

  const done = chunks.filter(Boolean).length;
  return Math.round((done / chunks.length) * 100);
}

/**
 * True only when completion score is 100% (all weighted sections filled).
 */
export function isCandidateProfileComplete(profile, sessionUser) {
  return getCandidateProfileCompletionPercent(profile, sessionUser) >= 100;
}

/** Primary education line (degree + field). */
export function getProfileEducationHeadline(profile) {
  if (!profile?.education?.length) return '';
  const e = profile.education[0];
  const parts = [e.degree, e.fieldOfStudy].filter((x) => String(x || '').trim());
  return parts.join(' · ') || '';
}

/** e.g. "@ Bapuji Institute…" */
export function getProfileEducationInstitution(profile) {
  if (!profile?.education?.length) return '';
  const inst = String(profile.education[0].institution || '').trim();
  return inst ? `@ ${inst}` : '';
}
