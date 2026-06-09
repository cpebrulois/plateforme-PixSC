/* ============================================================================
   PROXY MISTRAL — Cloudflare Worker
   But : appeler l'API Mistral SANS jamais exposer la clé dans le navigateur.
   La clé est stockée comme "secret" côté Cloudflare (variable MISTRAL_API_KEY).

   ----------------------------------------------------------------------------
   DÉPLOIEMENT (≈ 5 min, gratuit) :
   1. Crée un compte sur https://dash.cloudflare.com  (gratuit).
   2. Workers & Pages  ->  Create  ->  Create Worker.  Donne-lui un nom
      (ex. "psc-mistral").  Colle TOUT ce fichier dans l'éditeur, puis Deploy.
   3. Récupère l'URL du worker (ex. https://psc-mistral.TON-COMPTE.workers.dev).
   4. Ajoute la clé secrète :
        Worker -> Settings -> Variables and Secrets -> Add
        Name  = MISTRAL_API_KEY
        Type  = Secret (chiffré)
        Value = ta clé API Mistral
      (ou en ligne de commande :  npx wrangler secret put MISTRAL_API_KEY )
   5. Remplace ci-dessous ALLOWED_ORIGINS par l'URL de TON site GitHub Pages.
   6. Dans l'assistant (assistant_PSC.html) :  Configuration IA ->
      Fournisseur = "Proxy sécurisé", URL du proxy = l'URL du worker. Terminé.
   ----------------------------------------------------------------------------
   Sécurité : on n'autorise que les origines listées + on borne max_tokens.
   La clé n'est jamais envoyée au navigateur.
   ============================================================================ */

const ALLOWED_ORIGINS = [
  "https://TON-COMPTE.github.io",   // <-- REMPLACE par ton domaine GitHub Pages
  "http://localhost:8080",          // pour tester en local (facultatif)
  "http://127.0.0.1:5500"           // ex. Live Server VS Code (facultatif)
];

const MISTRAL_URL = "https://api.mistral.ai/v1/chat/completions";
const MAX_TOKENS_CAP = 2000;

function corsHeaders(origin) {
  const allow = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

function json(obj, status, origin) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json" }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";

    // Préflight CORS
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    if (request.method !== "POST") {
      return json({ error: "Method Not Allowed" }, 405, origin);
    }
    // Bloque les origines inconnues (limite l'abus depuis d'autres sites)
    if (origin && !ALLOWED_ORIGINS.includes(origin)) {
      return json({ error: "Origin not allowed" }, 403, origin);
    }
    if (!env.MISTRAL_API_KEY) {
      return json({ error: "MISTRAL_API_KEY non configurée sur le worker" }, 500, origin);
    }

    let body;
    try {
      body = await request.json();
    } catch (e) {
      return json({ error: "Invalid JSON" }, 400, origin);
    }

    // On impose un format propre et on borne la consommation
    const payload = {
      model: body.model || "mistral-small-latest",
      messages: Array.isArray(body.messages) ? body.messages : [],
      temperature: typeof body.temperature === "number" ? body.temperature : 0.2,
      max_tokens: Math.min(body.max_tokens || 1024, MAX_TOKENS_CAP)
    };

    let upstream;
    try {
      upstream = await fetch(MISTRAL_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + env.MISTRAL_API_KEY
        },
        body: JSON.stringify(payload)
      });
    } catch (e) {
      return json({ error: "Upstream fetch failed: " + (e && e.message) }, 502, origin);
    }

    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: { ...corsHeaders(origin), "Content-Type": "application/json" }
    });
  }
};
