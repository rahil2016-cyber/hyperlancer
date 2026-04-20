/**
 * Career roadmap: OpenAI when OPENAI_API_KEY is set, else India-focused template.
 */
const MAX_TITLE = 120;

const buildTemplateRoadmap = (jobTitle) => {
  const role = jobTitle.trim() || "your target role";
  const lower = role.toLowerCase();
  let focus =
    "core skills employers list in job descriptions, plus clear written and spoken communication";
  if (/data|analyst|ml|ai\b|scientist|analytics/.test(lower)) {
    focus = "SQL, Excel or spreadsheets, statistics basics, Python or R, and one BI or visualisation tool";
  } else if (/software|developer|engineer|devops|full\s*stack|backend|frontend/.test(lower)) {
    focus =
      "programming fundamentals, one strong language ecosystem, data structures, Git, and how systems fit together";
  } else if (/sales|business development|account executive/.test(lower)) {
    focus = "prospecting, CRM discipline, storytelling, negotiation, and deep product or sector knowledge";
  } else if (/marketing|seo|content|growth|brand/.test(lower)) {
    focus = "channel strategy, analytics, creative tools, and measurable campaign examples";
  } else if (/hr|recruit|talent acquisition/.test(lower)) {
    focus = "hiring lifecycle, labour context, ATS tools, stakeholder communication, and sourcing channels";
  } else if (/design|ux|ui|graphic/.test(lower)) {
    focus = "design principles, Figma or similar, user research basics, and a tight portfolio";
  } else if (/finance|accountant|audit|ca\b/.test(lower)) {
    focus = "accounting standards, Excel modelling, reporting tools, and sector regulations you will touch";
  }

  return `Learning roadmap for: ${role}

1. Clarify the role — Search "${role}" on Naukri and LinkedIn India; list skills and tools that appear in most job descriptions.

2. Foundations (roughly 4–10 weeks) — Build: ${focus}.

3. Proof of work — Add 2–3 projects, case studies, or artefacts that mirror real JDs for ${role}.

4. Certifications (optional) — Pick one or two courses or certs that employers in your sector actually name in ads.

5. Interview prep — Practise role-specific scenarios and be ready to discuss expected CTC in ₹ LPA clearly and confidently.

6. Visibility — Align your LinkedIn headline and HyperLancer profile with "${role}" so recruiters see a consistent story.

Tip: Re-run with a more specific title (for example "Junior Financial Analyst, BFSI") for sharper steps.`;
};

async function fetchOpenAiRoadmap(jobTitle) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;

  /** OpenRouter keys look like sk-or-v1-… and use a different host than api.openai.com */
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

  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "system",
          content:
            "You are a concise career coach for job seekers in India. Respond in plain text with short numbered sections and bullet points. Mention Indian context where useful (Naukri, LinkedIn, CTC in LPA). No markdown code fences."
        },
        {
          role: "user",
          content: `Target job title: "${jobTitle}". Give a practical learning roadmap: what to learn, in what order, and how to show proof. Keep under 400 words.`
        }
      ],
      max_tokens: 900,
      temperature: 0.55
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

export const postCareerRoadmap = async (req, res) => {
  try {
    const raw = String(req.body?.jobTitle || "").trim();
    if (!raw) {
      return res.status(400).json({ success: false, message: "Job title is required" });
    }
    const jobTitle = raw.slice(0, MAX_TITLE);

    let roadmap;
    let source = "template";
    const apiKey = process.env.OPENAI_API_KEY;
    const useOpenRouter =
      apiKey &&
      (/^sk-or-v1-/i.test(apiKey) || String(process.env.LLM_PROVIDER || "").toLowerCase() === "openrouter");

    try {
      if (apiKey) {
        roadmap = await fetchOpenAiRoadmap(jobTitle);
        if (roadmap) source = useOpenRouter ? "openrouter" : "openai";
      }
    } catch (e) {
      console.error("OpenAI roadmap error:", e.message);
      roadmap = null;
    }

    if (!roadmap) {
      roadmap = buildTemplateRoadmap(jobTitle);
      source = "template";
    }

    return res.status(200).json({
      success: true,
      data: { roadmap, source }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || "Could not generate roadmap" });
  }
};
