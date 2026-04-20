/**
 * AI profile summary from "best describe you" headline + context.
 * Uses OPENAI_API_KEY / OpenRouter when set; else India-focused template.
 */

const MAX_HEADLINE = 200;

async function fetchOpenAiSummary({ headline, skills, location, industry, yearsOfExperience, isFresher }) {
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

  const ctx = [
    `Professional headline / how they describe themselves: "${headline}"`,
    skills?.length ? `Key skills: ${skills.join(", ")}` : "",
    location ? `Location: ${location}` : "",
    industry ? `Industry: ${industry}` : "",
    isFresher ? "Candidate is a fresher (no full-time experience yet)." : "",
    yearsOfExperience != null && yearsOfExperience !== ""
      ? `Years of experience (approx): ${yearsOfExperience}`
      : ""
  ]
    .filter(Boolean)
    .join("\n");

  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "system",
          content:
            "You write concise professional profile summaries for job seekers in India (Naukri-style). 3–5 short paragraphs or bullet-style lines in plain text. No markdown code fences. Mention strengths, domain, and career intent. Tone: confident, clear, recruiter-friendly. Under 220 words."
        },
        {
          role: "user",
          content: `Write a profile summary for their job portal profile.\n\n${ctx}\n\nOutput only the summary text.`
        }
      ],
      max_tokens: 600,
      temperature: 0.5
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

function buildTemplateSummary({ headline, skills, location, industry, isFresher, yearsOfExperience }) {
  const h = headline.trim() || "this professional";
  const skillLine = Array.isArray(skills) && skills.length ? `Strengths include ${skills.slice(0, 6).join(", ")}.` : "";
  const loc = location ? ` Based in ${location}.` : "";
  const ind = industry ? ` Focus area: ${industry}.` : "";
  const exp = isFresher
    ? " Early-career candidate ready to contribute in a full-time role."
    : yearsOfExperience != null && yearsOfExperience !== ""
      ? ` Brings roughly ${yearsOfExperience} year(s) of relevant experience.`
      : "";

  return `${h} — ${skillLine}${exp}${loc}${ind}

Looking for opportunities where I can apply my skills, collaborate with strong teams, and grow with the organisation. Open to roles that match my background; happy to discuss fit and expectations in ₹ CTC (LPA) transparently.`;
}

export const postProfileSummary = async (req, res) => {
  try {
    const headline = String(req.body?.headline || "").trim();
    if (!headline) {
      return res.status(400).json({
        success: false,
        message: "Add your “best describe you” line first, then generate a summary."
      });
    }

    const skills = Array.isArray(req.body?.skills) ? req.body.skills.map((s) => String(s).trim()).filter(Boolean) : [];
    const location = String(req.body?.location || "").trim();
    const industry = String(req.body?.industry || "").trim();
    const yearsOfExperience = req.body?.yearsOfExperience;
    const isFresher = !!req.body?.isFresher;

    const payload = {
      headline: headline.slice(0, MAX_HEADLINE),
      skills,
      location,
      industry,
      yearsOfExperience,
      isFresher
    };

    let summary;
    let source = "template";
    const apiKey = process.env.OPENAI_API_KEY;
    const useOpenRouter =
      apiKey && (/^sk-or-v1-/i.test(apiKey) || String(process.env.LLM_PROVIDER || "").toLowerCase() === "openrouter");

    try {
      if (apiKey) {
        summary = await fetchOpenAiSummary(payload);
        if (summary) source = useOpenRouter ? "openrouter" : "openai";
      }
    } catch (e) {
      console.error("Profile summary AI error:", e.message);
      summary = null;
    }

    if (!summary) {
      summary = buildTemplateSummary(payload);
      source = "template";
    }

    return res.status(200).json({
      success: true,
      data: { summary, source }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || "Could not generate summary" });
  }
};
