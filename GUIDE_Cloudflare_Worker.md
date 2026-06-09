# 🔒 Guide pas-à-pas — Proxy Mistral avec Cloudflare Worker

**But :** faire fonctionner l'assistant IA pour tous tes élèves **sans jamais exposer ta clé Mistral**.
La clé reste un secret stocké chez Cloudflare ; le navigateur des élèves ne parle qu'au worker.

Durée : ~10 minutes. Coût : **gratuit** (offre Cloudflare Workers gratuite = 100 000 requêtes/jour ; tu paies seulement ta consommation Mistral).

---

## Ce qu'il te faut avant de commencer
1. Une **clé API Mistral** → https://console.mistral.ai → menu **API Keys** → **Create new key** → copie la clé (tu ne la reverras plus).
2. L'**URL de ton site GitHub Pages** (ex. `https://aurelien.github.io`). Tu en auras besoin à l'étape 5.

---

## Étape 1 — Créer un compte Cloudflare (gratuit)
1. Va sur https://dash.cloudflare.com/sign-up et crée un compte (email + mot de passe).
2. Valide ton email.

## Étape 2 — Créer le Worker
1. Dans le tableau de bord Cloudflare, menu de gauche : **Workers & Pages**.
2. Clique **Create application** → onglet **Create Worker**.
3. Donne-lui un nom, par exemple **`psc-mistral`**. (Ce nom apparaîtra dans l'URL.)
4. Clique **Deploy** (un worker d'exemple est créé).
5. Clique **Edit code** (ou **Continue to project** → **Edit code**).
6. **Efface tout** le code d'exemple, puis **colle l'intégralité** du fichier `mistral-proxy-worker.js`.
7. Clique **Deploy** (bouton en haut à droite).

### ⚠️ Tu ne trouves pas le bouton « Create application » / la page d'accueil « saute » ?
C'est un bug fréquent du nouveau dashboard Cloudflare. Essaie, dans l'ordre :

1. **Termine d'abord l'inscription du sous-domaine.** Au tout premier usage, Cloudflare demande de choisir un sous-domaine gratuit `xxx.workers.dev`. Si cette étape boucle, rien ne marche : complète-la (choisis un nom, valide). C'est souvent ça, la page qui « saute ».
2. **Passe par le Playground (le plus simple).** Va sur **https://workers.cloudflare.com/playground** → efface le code d'exemple → colle tout `mistral-proxy-worker.js` → bouton **Deploy** (en haut à droite) → connecte-toi : le worker est créé et tu obtiens son URL. Ensuite va dans **Workers & Pages**, ouvre ce worker → **Settings** pour ajouter le secret (étape 3).
3. **Clique une « template ».** Si tu ne vois que des cartes de modèles, clique **« Hello World »** : ça crée un worker. Ensuite **Edit code** → efface tout → colle notre fichier → **Deploy**.
4. **Lien direct.** Ouvre directement : `https://dash.cloudflare.com/?to=/:account/workers-and-pages` puis cherche le bouton **Create** (souvent en haut à droite).
5. **Désactive bloqueur de pub / change de navigateur.** Les extensions (uBlock, Brave Shields…) cassent parfois ce dashboard. Essaie en navigation privée ou avec un autre navigateur.

Si rien n'y fait, utilise la **méthode en ligne de commande** (tout en bas de ce guide) : elle contourne complètement l'interface web et fonctionne à coup sûr.

## Étape 3 — Ajouter ta clé Mistral en secret
1. Reviens sur la page du worker → onglet **Settings**.
2. Section **Variables and Secrets** → **Add**.
3. Renseigne :
   - **Type** : `Secret` (chiffré, ne sera plus jamais affiché)
   - **Name** : `MISTRAL_API_KEY` *(exactement ce nom)*
   - **Value** : colle ta clé API Mistral
4. **Save** / **Deploy**.

> 💡 Le code du worker lit cette clé via `env.MISTRAL_API_KEY`. Elle n'est jamais envoyée au navigateur.

## Étape 4 — Autoriser ton site (origines)
1. Toujours dans **Edit code**, en haut du fichier, trouve :
   ```js
   const ALLOWED_ORIGINS = [
     "https://TON-COMPTE.github.io",
     ...
   ];
   ```
2. Remplace `"https://TON-COMPTE.github.io"` par **l'URL exacte de ton site GitHub Pages** (sans `/` final).
   - Exemple : `"https://aurelien.github.io"`
   - ⚠️ Si ton site est dans un sous-dossier de projet, l'origine reste le domaine seul (`https://aurelien.github.io`), **pas** le chemin complet.
3. Clique **Deploy**.

## Étape 5 — Récupérer l'URL du worker
En haut de la page du worker, tu vois son URL, du type :
```
https://psc-mistral.TON-COMPTE.workers.dev
```
**Copie-la.**

## Étape 6 — Brancher l'URL dans l'assistant
1. Ouvre le fichier **`assistant_PSC.html`** (dans ton éditeur).
2. Tout en haut du `<script>`, trouve le bloc :
   ```js
   const BUILT_IN = {
       provider: 'proxy',
       proxyUrl: '',                 // <-- COLLE ICI l'URL de ton worker Cloudflare
       model: 'mistral-small-latest'
   };
   ```
3. Colle ton URL entre les guillemets de `proxyUrl` :
   ```js
       proxyUrl: 'https://psc-mistral.TON-COMPTE.workers.dev',
   ```
4. Enregistre, puis **pousse sur GitHub** (`git add -A && git commit -m "Proxy Mistral" && git push`).

✅ À partir de là, **tous les élèves** peuvent utiliser l'assistant : il appelle le worker, qui appelle Mistral avec ta clé cachée. Les élèves ne voient aucun paramétrage.

## Étape 7 — Tester (en tant qu'admin)
1. Ouvre l'assistant avec `?admin=1` à la fin de l'URL :
   ```
   https://aurelien.github.io/.../assistant_PSC.html?admin=1
   ```
2. Le bouton **⚙️ Configuration IA** apparaît (visible seulement en mode admin).
3. Pose une question, par ex. *« Comment poser un garrot ? »*. Tu dois obtenir une réponse rédigée.
4. Ouvre la **même page sans** `?admin=1` : le bouton de configuration a disparu, mais l'assistant répond toujours.

---

## 🛠️ Dépannage
| Symptôme | Cause probable | Solution |
|---|---|---|
| `Proxy 403 : Origin not allowed` | Ton domaine n'est pas dans `ALLOWED_ORIGINS` | Mets l'URL **exacte** de ton site (domaine seul), puis Deploy |
| `Proxy 401` / `Unauthorized` | Clé Mistral absente ou invalide | Vérifie le secret `MISTRAL_API_KEY` (étape 3) |
| `Proxy 422` / erreur de modèle | Nom de modèle inconnu | Mets un modèle valide, ex. `mistral-small-latest` |
| L'assistant reste en « mode recherche » | `proxyUrl` non rempli dans `BUILT_IN` | Étape 6 : colle l'URL du worker et pousse sur GitHub |
| Erreur CORS dans la console | Origine non autorisée ou worker non déployé | Vérifie étapes 4 et 2, redéploie |

## 💸 Coûts et quotas
- **Cloudflare Workers** : offre gratuite = 100 000 requêtes/jour. Large pour une classe.
- **Mistral** : facturé à l'usage selon ton compte. Utilise un modèle économique (`mistral-small-latest`) et surveille ta consommation sur console.mistral.ai. Le worker borne déjà `max_tokens` à 2000 par réponse.

## 🔐 Bon à savoir sur la sécurité
- L'URL du worker est **publique** (visible dans le code de la page) : c'est normal, ce n'est qu'une adresse. Ce qui compte, c'est que **la clé Mistral, elle, reste cachée** côté serveur.
- L'allowlist d'origines limite l'usage du worker à ton site. Pour aller plus loin (classe nombreuse), tu peux ajouter un quota par IP via Cloudflare (Rate Limiting) — dis-moi si tu veux que je te prépare ça.

---

## (Optionnel) Méthode en ligne de commande
Si tu préfères `wrangler` (CLI) :
```bash
npm install -g wrangler
wrangler login
# crée un dossier, mets-y mistral-proxy-worker.js renommé en src/index.js + un wrangler.toml
wrangler secret put MISTRAL_API_KEY      # colle ta clé quand demandé
wrangler deploy
```
