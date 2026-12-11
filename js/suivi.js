/* Mesure d'audience sans cookie ni identifiant : pages vues, téléchargements des PDF gratuits,
   clics vers les packs, ajouts au panier, commandes lancées. Aucune donnée personnelle envoyée. */
(function () {
  'use strict';
  var URL_SUIVI = 'https://oijletriytbscmddlxsb.supabase.co/functions/v1/money-push';
  var host = location.hostname;
  var test = /[?&]suivi=test\b/.test(location.search);
  if (!/(^|\.)lespetitsnumeros\.fr$/.test(host) && !test) return;
  if (/^\/telechargement\//.test(location.pathname)) return;

  function source() {
    var s = null;
    try { s = sessionStorage.getItem('lpn_src'); } catch (e) {}
    if (s) return s;
    var r = '';
    try { r = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
    if (!r) s = 'direct';
    else if (r === host) s = 'interne';
    else if (/(^|\.)google\./.test(r)) s = 'google';
    else if (/(^|\.)bing\.com$/.test(r)) s = 'bing';
    else if (/chatgpt|openai|perplexity|claude\.ai|gemini|copilot|mistral/.test(r)) s = 'ia';
    else if (/facebook|instagram|pinterest|tiktok|linkedin|youtube|t\.co$|x\.com$|snapchat|whatsapp/.test(r)) s = 'reseaux';
    else s = 'autre';
    try { sessionStorage.setItem('lpn_src', s); } catch (e) {}
    return s;
  }

  var src = source();
  function envoyer(kind, target) {
    var data = JSON.stringify({ action: 'track', shop: 'petits-numeros', kind: kind, path: location.pathname, target: target || null, source: src });
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(URL_SUIVI, new Blob([data], { type: 'text/plain' }))) return;
    } catch (e) {}
    try { fetch(URL_SUIVI, { method: 'POST', body: data, keepalive: true, mode: 'no-cors', headers: { 'Content-Type': 'text/plain' } }); } catch (e) {}
  }

  envoyer('view');

  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('a[href], [data-buy], [data-checkout]') : null;
    if (!el) return;
    if (el.hasAttribute('data-checkout')) return envoyer('checkout', '/commande/');
    if (el.hasAttribute('data-buy') && el.getAttribute('data-buy')) return envoyer('add', el.getAttribute('data-buy'));
    if (el.tagName !== 'A') return;
    var u;
    try { u = new URL(el.getAttribute('href'), location.href); } catch (err) { return; }
    if (u.hostname === 'buy.stripe.com') return envoyer('checkout', 'stripe');
    if (u.hostname !== host) return;
    if (/^\/pdf\/[a-z0-9-]+\.pdf$/.test(u.pathname)) return envoyer('download', u.pathname);
    if (/^#(kits|complet)$/.test(u.hash) || /^\/coloriage-par-numeros-\d/.test(u.pathname) || /[?&]panier\b/.test(u.search)) {
      return envoyer('cta', u.pathname + u.hash + u.search);
    }
  }, true);
})();
