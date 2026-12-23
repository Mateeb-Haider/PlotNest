import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";

export const AI_MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";

// Server-side fallback: if a request is declined by a safety classifier,
// the API retries it on a suitable model inside the same call.
const FALLBACK_BETA = "server-side-fallback-2026-07-01";

let client = null;

// The SDK also picks up an `ant auth login` profile, so AI_ENABLED=true
// turns the features on without an API key in .env.
export const aiEnabled = () =>
  Boolean(
    process.env.ANTHROPIC_API_KEY ||
      process.env.ANTHROPIC_AUTH_TOKEN ||
      process.env.AI_ENABLED === "true"
  );

export const getClient = () => {
  if (!client) client = new Anthropic();
  return client;
};

export class AIRefusalError extends Error {
  constructor(message = "The AI declined this request") {
    super(message);
    this.statusCode = 422;
  }
}

/**
 * One request that returns JSON matching a zod schema.
 */
export const generateStructured = async ({ schema, system, prompt, effort = "medium" }) => {
  const response = await getClient().beta.messages.parse({
    model: AI_MODEL,
    max_tokens: 16000,
    betas: [FALLBACK_BETA],
    fallbacks: "default",
    system,
    messages: [{ role: "user", content: prompt }],
    output_config: { effort, format: betaZodOutputFormat(schema) },
  });

  if (response.stop_reason === "refusal") throw new AIRefusalError();
  if (!response.parsed_output) throw new Error("The AI returned an unexpected response");
  return response.parsed_output;
};

/**
 * Tool-using conversation (manual loop). `runTool(name, input)` must return a string.
 */
export const runToolConversation = async ({
  system,
  messages,
  tools,
  runTool,
  effort = "low",
  maxTurns = 4,
}) => {
  const history = [...messages];

  for (let turn = 0; turn < maxTurns; turn++) {
    const response = await getClient().beta.messages.create({
      model: AI_MODEL,
      max_tokens: 16000,
      betas: [FALLBACK_BETA],
      fallbacks: "default",
      system,
      tools,
      messages: history,
      output_config: { effort },
    });

    if (response.stop_reason === "refusal") throw new AIRefusalError();

    const toolCalls = response.content.filter((block) => block.type === "tool_use");
    if (response.stop_reason !== "tool_use" || toolCalls.length === 0) {
      return response.content
        .filter((block) => block.type === "text")
        .map((block) => block.text)
        .join("\n")
        .trim();
    }

    history.push({ role: "assistant", content: response.content });

    const results = await Promise.all(
      toolCalls.map(async (call) => {
        try {
          return {
            type: "tool_result",
            tool_use_id: call.id,
            content: await runTool(call.name, call.input),
          };
        } catch (error) {
          return {
            type: "tool_result",
            tool_use_id: call.id,
            content: `Error: ${error.message}`,
            is_error: true,
          };
        }
      })
    );
    history.push({ role: "user", content: results });
  }

  return "I looked through several searches but couldn't settle on an answer. Try narrowing your request.";
};

// --- Simple per-IP rate limit so AI endpoints can't run up a bill ---
const hits = new Map();
export const aiRateLimit = (limit = 20, windowMs = 60_000) => (req, res, next) => {
  const key = req.ip;
  const now = Date.now();
  const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    return res.status(429).json({
      success: false,
      statusCode: 429,
      message: "Too many AI requests. Please wait a minute and try again.",
    });
  }
  recent.push(now);
  hits.set(key, recent);
  next();
};
