import { createFileRoute } from "@tanstack/react-router";
interface ChatMessage { role: "user" | "assistant"; content: string }
interface ChatBody { messages?: ChatMessage[]; paperTitle?: string; paperText?: string }
function makeAnswer(question: string, title: string, paperText: string): string {
  const q = question.toLowerCase();
  const paragraphs = paperText.split(/\n+/).map((p) => p.trim()).filter((p) => p.length > 60);
  const terms = q.match(/[a-z0-9]{4,}/g) ?? [];
  const ranked = paragraphs.map((p) => ({ p, score: terms.reduce((n, term) => n + (p.toLowerCase().includes(term) ? 1 : 0), 0) })).sort((a,b) => b.score-a.score).filter((x) => x.score > 0).slice(0, 4);
  const context = ranked.length ? ranked.map((x) => x.p).join("\n\n") : paragraphs.slice(0, 3).join("\n\n");
  if (/quiz|viva|interview question/.test(q)) return `## Practice questions for ${title}\n\n1. What problem does this paper address?\n2. What are the main objectives?\n3. Explain the methodology step by step.\n4. Which dataset or input data does the work use?\n5. What results and limitations are reported?\n\nThese are study prompts generated from the uploaded paper. Check each answer against the paper before using it.`;
  if (/method|algorithm|approach|model/.test(q)) return `## Methodology in the uploaded paper\n\n${context || "The uploaded text does not contain enough matching methodology detail."}\n\n**Note:** This is an extractive, local response. It quotes relevant extracted passages rather than inventing missing implementation details.`;
  if (/result|accuracy|performance|metric|conclusion|finding/.test(q)) return `## Reported findings\n\n${context || "No matching result passage was found in the extracted text."}\n\nThe local assistant does not estimate missing metrics. If a value is not printed in the paper, it should be treated as unreported.`;
  if (/summary|explain|overview|abstract/.test(q)) return `## ${title}\n\n${context || paragraphs.slice(0, 4).join("\n\n") || "No readable text was found."}\n\nI can only ground this answer in the text extracted from your uploaded PDF. Ask about a particular section, method, result, or concept for a more focused explanation.`;
  return `## From the uploaded paper\n\n${context || "I couldn't find a passage that directly matches your question in the extracted PDF text."}\n\n**Mithra's note:** I am running in local mode without a cloud AI key. This response is based on matching passages from **${title}**; it is not a generative-AI answer. Try asking about the paper's abstract, methodology, results, or conclusion.`;
}
export const Route = createFileRoute("/api/chat")({ server: { handlers: { POST: async ({ request }) => {
  let body: ChatBody;
  try { body = await request.json() as ChatBody; } catch { return new Response("Invalid JSON body", { status: 400 }); }
  const messages = Array.isArray(body.messages) ? body.messages.slice(-20) : [];
  const latest = [...messages].reverse().find((m) => m.role === "user");
  if (!latest?.content) return new Response("A user message is required", { status: 400 });
  const answer = makeAnswer(String(latest.content).slice(0, 4000), body.paperTitle || "Research paper", String(body.paperText || "").slice(0, 140000));
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({ start(controller) {
    for (let i = 0; i < answer.length; i += 90) controller.enqueue(encoder.encode(`data: ${JSON.stringify({ choices: [{ delta: { content: answer.slice(i, i + 90) } }] })}\n\n`));
    controller.enqueue(encoder.encode("data: [DONE]\n\n")); controller.close();
  }});
  return new Response(stream, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" } });
} } } });
