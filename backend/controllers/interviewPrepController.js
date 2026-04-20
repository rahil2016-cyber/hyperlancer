/**
 * AI interview prep: OpenAI when OPENAI_API_KEY is set, else role-aware templates.
 * appRole: "candidate" (job seeker Q&A) | "recruiter" (hiring / screening questions).
 */
const MAX_FOCUS = 120;

const normalizeAppRole = (raw) => {
  const r = String(raw || "").toLowerCase();
  if (r === "recruiter") return "recruiter";
  return "candidate";
};

const buildTemplateInterview = (appRole, focusTitle) => {
  const focus = focusTitle.trim() || "this role";
  if (appRole === "recruiter") {
    return `Screening & interview plan — hiring for: ${focus}

1) Walk me through a recent project relevant to ${focus}. What was your role and outcome?
   → Strong answers cite metrics, trade-offs, and collaboration; vague stories need follow-ups.

2) What would you improve in our hiring process or job description for this role?
   → Shows preparation and communication; red flag if they have not read the JD.

3) How do you prioritise when deadlines and quality conflict?
   → Look for structured thinking and stakeholder awareness.

4) Describe a disagreement with a teammate or manager and how you resolved it.
   → Assess maturity and ownership; blame-only answers are a concern.

5) What compensation range are you expecting (₹ LPA), and what drives that number?
   → Align expectations early; probe if numbers are far from budget.

6) Why ${focus} / our company — what specifically interests you?
   → Filters generic applications; best candidates reference your product or mission.

7) Technical or domain scenario (tailor live): give a short problem similar to day-one work and ask them to think aloud.
   → Use this to compare candidates fairly on relevant skills.

Tip: Add role-specific technical rounds after this screen; keep notes in a simple scorecard.`;
  }

  return `Interview prep — target role: ${focus} (job seeker)

1) Tell me about yourself in under two minutes, ending with why ${focus}.
   Sample answer shape: current context → 2–3 strengths with proof → why this role and company.

2) Why are you leaving / why did you leave your last role?
   Sample: keep it forward-looking; avoid trashing employers. Example: “I want deeper ownership in X, which this role offers.”

3) What is your biggest professional achievement?
   Sample: STAR format — situation, task, action, result with numbers (revenue, %, users, time saved).

4) Where do you see yourself in 3–5 years?
   Sample: growth in craft + impact; show you want to grow with the company, not use them as a stepping stone only.

5) What are your salary expectations (₹ LPA)?
   Sample: give a researched range based on Naukri/Levels.fyi India bands; say you are flexible for the right scope.

6) Strengths and weaknesses?
   Sample strength: tied to the JD. Weakness: real area you are improving with a concrete habit (course, mentor, practice).

7) Do you have questions for us?
   Sample: team structure, success metrics in 90 days, tech stack, performance reviews — shows seriousness.

Practice aloud in English or the language of your interview; record yourself and trim filler words.`;
};

async function fetchOpenAiInterview(appRole, focusTitle) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;

  const isOpenRouter =
    /^sk-or-v1-/i.test(key) || String(process.env.LLM_PROVIDER || "").toLowerCase() === "openrouter";
  const url =
    process.env.OPENAI_BASE_URL ||
    (isOpenRouter ? "https://openrouter.ai/api/v1/chat/completions" : "https://api.openai.com/v1/chat/completions");

  const model =
    process.env.OPENAI_MODEL || (isOpenRouter ? "openai/gpt-4o-mini" : "gpt-4o-mini");

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${key}`
  };
  if (isOpenRouter) {
    headers["HTTP-Referer"] = process.env.OPENROUTER_SITE_URL || "http://localhost:5173";
    headers["X-Title"] = process.env.OPENROUTER_SITE_NAME || "HyperLancer";
  }

  const focus = focusTitle.trim() || "a general professional role";

  const system =
    appRole === "recruiter"
      ? "You are an experienced hiring manager and interviewer in India. Respond in plain text only. No markdown code fences. Be practical for Naukri/LinkedIn hiring context."
      : "You are an interview coach for job seekers in India. Respond in plain text only. No markdown code fences. Mention ₹ LPA and Indian job market where relevant.";

  const userPrompt =
    appRole === "recruiter"
      ? `We are hiring for: "${focus}". List 6–8 strong interview or screening questions to ask candidates, in numbered order. After each question, add a short line starting with "→ " explaining what a good answer signals or what to probe. Keep total under 550 words.`
      : `The candidate is preparing for interviews for the role: "${focus}". List 6–8 of the most commonly asked interview questions for this type of role. For each question, provide a concise sample answer (3–5 sentences) a strong candidate might give. Number clearly (1., 2., …). Keep total under 550 words.`;

  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: userPrompt }
      ],
      max_tokens: 1200,
      temperature: 0.45
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || "OpenAI request failed");
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content?.trim();
  return text || null;
}

export const postInterviewPrep = async (req, res) => {
  try {
    const appRole = normalizeAppRole(req.body?.appRole);
    const raw = String(req.body?.focusTitle ?? req.body?.jobTitle ?? "").trim();
    const focusTitle = raw.slice(0, MAX_FOCUS);

    let content;
    let source = "template";
    const apiKey = process.env.OPENAI_API_KEY;
    const useOpenRouter =
      apiKey &&
      (/^sk-or-v1-/i.test(apiKey) || String(process.env.LLM_PROVIDER || "").toLowerCase() === "openrouter");

    try {
      if (apiKey) {
        content = await fetchOpenAiInterview(appRole, focusTitle);
        if (content) source = useOpenRouter ? "openrouter" : "openai";
      }
    } catch (e) {
      console.error("OpenAI interview prep error:", e.message);
      content = null;
    }

    if (!content) {
      content = buildTemplateInterview(appRole, focusTitle);
      source = "template";
    }

    return res.status(200).json({
      success: true,
      data: {
        content,
        source,
        appRole
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || "Could not generate interview prep" });
  }
};
