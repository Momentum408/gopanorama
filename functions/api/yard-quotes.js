// Quote requests from contact.html (POST /api/yard-quotes).
// Saves each request to D1 (binding: DB) and emails it through Resend
// (secret: RESEND_API_KEY; vars: QUOTE_TO, QUOTE_FROM). Either one is enough.

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

const clean = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const escapeHtml = s => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export async function onRequestPost({ request, env }) {
  let body;
  try { body = await request.json(); } catch { return json({ error: "Please try again." }, 400); }
  if (body?.action !== "create") return json({ error: "Unsupported request." }, 400);

  const quote = {
    id: clean(body.id, 64) || crypto.randomUUID(),
    name: clean(body.name, 80),
    email: clean(body.email, 200),
    phone: clean(body.phone, 30),
    description: clean(body.description, 5000),
    projectId: clean(body.projectId, 64) || null
  };
  if (!quote.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(quote.email) || !/^1?\d{10}$/.test(quote.phone.replace(/\D/g, "")) || !quote.description) {
    return json({ error: "Please check your name, email, phone and project details." }, 400);
  }

  let saved = false, emailed = false;

  if (env.DB) {
    try {
      await env.DB.prepare(
        "CREATE TABLE IF NOT EXISTS quotes (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, name TEXT, email TEXT, phone TEXT, description TEXT, project_id TEXT, ip_country TEXT)"
      ).run();
      await env.DB.prepare(
        "INSERT OR IGNORE INTO quotes (id, created_at, name, email, phone, description, project_id, ip_country) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
      ).bind(quote.id, new Date().toISOString(), quote.name, quote.email, quote.phone, quote.description, quote.projectId, request.cf?.country || null).run();
      saved = true;
    } catch (error) { console.error("quote save failed", error); }
  }

  if (env.RESEND_API_KEY && env.QUOTE_TO) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: env.QUOTE_FROM || "GO Panorama website <quotes@century-landscapes.com>",
          to: env.QUOTE_TO.split(",").map(s => s.trim()).filter(Boolean),
          reply_to: quote.email,
          subject: "New quote request from " + quote.name,
          text: `${quote.name}\n${quote.email}\n${quote.phone}\n\n${quote.description}`,
          html: `<p><b>${escapeHtml(quote.name)}</b><br>${escapeHtml(quote.email)}<br>${escapeHtml(quote.phone)}</p><pre style="font:14px/1.5 sans-serif;white-space:pre-wrap">${escapeHtml(quote.description)}</pre>`
        })
      });
      emailed = response.ok;
      if (!response.ok) console.error("quote email failed", response.status, await response.text());
    } catch (error) { console.error("quote email failed", error); }
  }

  if (!saved && !emailed) {
    return json({ error: "We couldn't send your request just now. Please call us at (408) 483-9180." }, 503);
  }
  return json({ ok: true, message: `Thanks, ${quote.name.split(" ")[0]}. We got your request and will be in touch soon.` });
}

export const onRequest = () => json({ error: "Method not allowed." }, 405);
