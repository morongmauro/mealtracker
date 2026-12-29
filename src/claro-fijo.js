/* SIEMPRE CLARA (dic 2026)
   Algunos navegadores de Android (el de Samsung sobre todo) repintan de negro
   las páginas cuando el teléfono está en modo oscuro, aunque la página diga que
   es clara: a un cliente le pasó con todas las declaraciones puestas. Repintan
   lo claro; lo que ya es oscuro lo dejan oscuro. Entonces, SOLO en esos
   navegadores, la página se pinta en negativo (fondos oscuros, letra clara) y
   un filtro sobre todo la vuelve a poner en sus colores. Si el navegador no
   repinta, se ve idéntica; si repinta, sigue saliendo clara.
   Este archivo es el mismo en la app y en Aprende (claro-fijo.js). */
(function () {
  var W = window, D = document, R = D.documentElement;
  var SI = /SamsungBrowser|MiuiBrowser|HuaweiBrowser/i.test(navigator.userAgent);
  var dentro = false; try { dentro = W.top !== W; } catch (e) { dentro = true; }
  // Dentro de la app (Aprende), el filtro lo pone la app: solo si ella lo pide.
  if (!SI || (dentro && !/[?&]claro=1/.test(location.search))) return;
  W.__claroFijo = true;

  // ── Colores ──
  var NOM = { white: [255, 255, 255], black: [0, 0, 0], red: [255, 0, 0], green: [0, 128, 0], blue: [0, 0, 255], gray: [128, 128, 128], grey: [128, 128, 128], orange: [255, 165, 0], gold: [255, 215, 0], yellow: [255, 255, 0], silver: [192, 192, 192] };
  var RE = /#[0-9a-f]{3,8}\b|\b(?:rgb|hsl)a?\([^()]*\)|(^|[\s,(:])(white|black|red|green|blue|gray|grey|orange|gold|yellow|silver)(?=$|[\s,);])/gi;
  // El negro y el blanco puros quedan a un punto: así se distingue lo que ya
  // se volteó de lo que la app acaba de poner.
  function sal(r, g, b, a) { r = 255 - r; g = 255 - g; b = 255 - b; if (!r && !g && !b) b = 1; else if (r === 255 && g === 255 && b === 255) b = 254; return a == null || a === 1 ? 'rgb(' + r + ', ' + g + ', ' + b + ')' : 'rgba(' + r + ', ' + g + ', ' + b + ', ' + a + ')'; }
  function hsl(h, s, l) { var k = function (n) { return (n + h / 30) % 12; }, a = s * Math.min(l, 1 - l), f = function (n) { return Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))); }; return [f(0), f(8), f(4)]; }
  function uno(c) {
    if (c[0] === '#') {
      var h = c.slice(1); if (h.length < 5) h = h.replace(/./g, '$&$&'); if (h.length !== 6 && h.length !== 8) return c;
      return sal(parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16), h.length === 8 ? Math.round(parseInt(h.substr(6, 2), 16) / 2.55) / 100 : null);
    }
    var p = c.slice(c.indexOf('(') + 1, -1).split(/[\s,\/]+/).filter(Boolean), n = p.slice(0, 3).map(parseFloat), A = p[3];
    if (p.length < 3 || n.some(isNaN)) return A == null || !/var/.test(c) ? c : c;
    var al = A == null ? null : /%$/.test(A) ? parseFloat(A) / 100 : isNaN(parseFloat(A)) ? A : parseFloat(A);
    if (/^hsl/i.test(c)) n = hsl(n[0], n[1] / 100, n[2] / 100); else if (/%/.test(p[0])) n = n.map(function (x) { return x * 2.55; });
    return sal(Math.round(n[0]), Math.round(n[1]), Math.round(n[2]), al);
  }
  function col(t) { return t.replace(RE, function (m, a, nom) { return nom ? a + sal.apply(null, NOM[nom.toLowerCase()]) : uno(m); }); }

  // ── Imágenes de fondo: en negativo, para que el filtro las devuelva ──
  var FOTO = {};
  function foto(u, listo) {
    if (FOTO[u]) return FOTO[u].url ? FOTO[u].url : (FOTO[u].push(listo), null);
    var q = FOTO[u] = [listo], im = new Image(), fin = function (v) { FOTO[u] = { url: v }; q.forEach(function (f) { f(); }); };
    if (/^https?:/.test(u) && u.indexOf(location.origin) !== 0) im.crossOrigin = 'anonymous';
    im.onload = function () {
      try {
        var c = D.createElement('canvas'), x = c.getContext('2d'); c.width = im.naturalWidth || 300; c.height = im.naturalHeight || 300;
        x.filter = 'invert(1)'; x.drawImage(im, 0, 0, c.width, c.height);
        c.toBlob(function (b) { fin(b ? URL.createObjectURL(b) : u); }, 'image/webp', .92);
      } catch (e) { fin(u); }
    };
    im.onerror = function () { fin(u); }; im.src = u; return null;
  }
  // Devuelve [valor, falta]: falta = hay una foto todavía preparándose.
  function fondo(t, base, listo) {
    var falta = false, partes = [], v = t.replace(/url\((?:"([^"]*)"|'([^']*)'|([^)]*))\)/gi, function (m, a, b, c) {
      var u = a || b || c || '', r = m;
      if (/^data:image\/svg/i.test(u)) r = /;base64/i.test(u) ? m : 'url("' + u.replace(/%23([0-9a-f]{6}|[0-9a-f]{3})\b/gi, function (_, h) { return uno('#' + h).replace(/ /g, ''); }).replace(/"/g, "'") + '")';
      else if (u && u[0] !== '#' && !/^blob:/.test(u)) { var abs = u; try { abs = new URL(u, base || D.baseURI).href; } catch (e) {} var x = foto(abs, listo); if (x) r = 'url("' + x + '")'; else { falta = true; r = 'none'; } }
      partes.push(r); return '\u0001' + (partes.length - 1) + '\u0002';
    });
    v = col(v).replace(/\u0001(\d+)\u0002/g, function (_, i) { return partes[i]; });
    return [falta ? 'none' : v, falta];
  }
  // Filtros: los que cambian el tono se aplican sobre el color verdadero.
  function filtro(t, imagen) {
    if (/var\(/.test(t) && !/#|rgb/.test(t)) return t;
    if (imagen) return (t === 'none' ? '' : t + ' ') + 'invert(1)';
    if (t === 'none' || /^url/.test(t)) return t;
    return /brightness|contrast|grayscale|sepia|hue-rotate|invert/.test(t) ? 'invert(1) ' + t + ' invert(1)' : col(t);
  }
  var NO = /mask|clip|font|family|content$|animation|transition|transform|grid|cursor|quotes|counter|will-change/;
  function valor(p, v, base, imagen, listo) {
    if (NO.test(p)) return null;
    if (/filter$/.test(p)) { var f = filtro(v, imagen && p === 'filter'); return f === v ? null : [f]; }
    if (p === 'mix-blend-mode') return v === 'multiply' ? ['screen'] : v === 'screen' ? ['multiply'] : v === 'darken' ? ['lighten'] : v === 'lighten' ? ['darken'] : null;
    if (/url\(/.test(v)) { var r = fondo(v, base, listo); return r[0] === v ? null : r; }
    var n = col(v); return n === v ? null : [n];
  }

  // ── Hojas de estilo ──
  var hechas = new WeakSet();
  function decl(st, base) {
    var ps = [], i, vistas = {};
    for (i = 0; i < st.length; i++) ps.push(st[i]);
    // «background: algo var(--x)»: el navegador solo la guarda entera.
    var pend = ps.filter(function (p) { return p.slice(0, 2) !== '--' && !st.getPropertyValue(p); });
    if (pend.length) ['background', 'border', 'border-top', 'border-right', 'border-bottom', 'border-left', 'border-color', 'outline', 'text-decoration', 'border-inline', 'border-block'].forEach(function (s) { if (st.getPropertyValue(s) && /var\(/.test(st.getPropertyValue(s))) ps.push(s); });
    ps.forEach(function (p) {
      if (vistas[p]) return; vistas[p] = 1;
      var v = st.getPropertyValue(p); if (!v) return;
      var pr = st.getPropertyPriority(p), pon = function () { var r = valor(p, v, base, false, pon); if (r) try { st.setProperty(p, r[0], pr); } catch (e) {} };
      pon();
    });
  }
  function reglas(rs, base) {
    for (var i = 0; i < rs.length; i++) {
      var r = rs[i];
      if (r.selectorText && /\[style/.test(r.selectorText)) { var s = r.selectorText.replace(/(\[style[^\]]*?["'])([^"']*)(["'][^\]]*\])/g, function (_, a, b, c) { return a + col(b) + c; }); if (s !== r.selectorText) try { r.selectorText = s; } catch (e) {} }
      if (r.style && !(W.CSSFontFaceRule && r instanceof CSSFontFaceRule)) decl(r.style, base);
      if (r.cssRules) reglas(r.cssRules, base);
      if (r.styleSheet) hoja(r.styleSheet);
    }
  }
  function hoja(h) { if (!h || hechas.has(h) || (h.ownerNode && h.ownerNode.id === 'claro-fijo')) return; var rs; try { rs = h.cssRules; } catch (e) { return; } if (!rs) return; hechas.add(h); reglas(rs, h.href || D.baseURI); }
  function hojas() { for (var i = 0; i < D.styleSheets.length; i++) hoja(D.styleSheets[i]); }

  // ── Estilos puestos en cada elemento ──
  var puesto = new WeakMap(), IMG = /^(img|video|iframe|canvas|image|embed|object)$/i, ATR = ['fill', 'stroke', 'stop-color', 'flood-color', 'lighting-color', 'color', 'bgcolor'];
  function elemento(el) {
    // Una máscara recorta según lo claro y lo oscuro: no es un color que se vea.
    if (el.namespaceURI !== 'http://www.w3.org/1999/xhtml' && el.closest('mask')) return;
    var st = el.style, m = puesto.get(el), im = IMG.test(el.localName);
    if (st && st.length) {
      if (!m) puesto.set(el, m = {});
      var ps = [], i; for (i = 0; i < st.length; i++) ps.push(st[i]);
      if (ps.some(function (p) { return p.slice(0, 2) !== '--' && !st.getPropertyValue(p); })) ['background', 'border', 'border-top', 'border-bottom', 'border-left', 'border-right', 'outline'].forEach(function (s) { if (/var\(/.test(st.getPropertyValue(s))) ps.push(s); });
      ps.forEach(function (p) {
        var v = st.getPropertyValue(p); if (!v || m[p] === v) return;
        var pon = function () {
          var r = valor(p, v, null, im, function () { if (el.style.getPropertyValue(p) === m[p] && m['=' + p] === v) pon(); });
          m['=' + p] = v; if (r) { st.setProperty(p, r[0], st.getPropertyPriority(p)); m[p] = st.getPropertyValue(p); } else m[p] = v;
        }; pon();
      });
    }
    if (el.namespaceURI !== 'http://www.w3.org/1999/xhtml' || el.hasAttribute('bgcolor')) for (var k = 0; k < ATR.length; k++) {
      var a = el.getAttribute(ATR[k]); if (!a) continue; if (!m) puesto.set(el, m = {});
      if (m['@' + ATR[k]] === a) continue; var n = col(a); if (n !== a) el.setAttribute(ATR[k], n); m['@' + ATR[k]] = n;
    }
  }
  // ── Emojis: vienen con sus colores, así que también van en negativo ──
  var EMO, EM1; try { EM1 = new RegExp('\\p{Emoji_Presentation}|\\p{Extended_Pictographic}\\uFE0F', 'u'); EMO = new RegExp('((?:\\p{Regional_Indicator}{2}|(?:\\p{Emoji_Presentation}|\\p{Extended_Pictographic}\\uFE0F)\\p{Emoji_Modifier}?(?:\\u200D\\p{Extended_Pictographic}\\uFE0F?\\p{Emoji_Modifier}?)*)+)', 'gu'); } catch (e) {}
  function emoji(t) {
    var p = t.parentNode, v = t.nodeValue; if (!EMO || !p || !v || !EM1.test(v) || p.namespaceURI !== 'http://www.w3.org/1999/xhtml' || /^(script|style|textarea|option|title)$/.test(p.localName) || p.hasAttribute('data-emoji')) return;
    // React solo admite que se parta el texto cuando es lo único del elemento.
    if (p.childNodes.length > 1 && Object.keys(p).some(function (k) { return k.indexOf('__react') === 0; })) return;
    var f = D.createDocumentFragment(); v.split(EMO).forEach(function (x, i) { if (!x) return; if (i % 2) { var s = D.createElement('span'); s.setAttribute('data-emoji', ''); s.textContent = x; f.appendChild(s); } else f.appendChild(D.createTextNode(x)); });
    p.replaceChild(f, t);
  }
  function emojis(n) { if (!EMO) return; if (n.nodeType === 3) return emoji(n); if (!EM1.test(n.textContent || '')) return; var w = D.createTreeWalker(n, 4), l = []; while (w.nextNode()) l.push(w.currentNode); l.forEach(emoji); }
  function rama(n) { if (n.nodeType !== 1) return; if (n !== R) elemento(n); var t = n.querySelectorAll('[style],svg,svg *'); for (var i = 0; i < t.length; i++) elemento(t[i]); emojis(n); }
  new MutationObserver(function (ms) {
    var css = false;
    for (var i = 0; i < ms.length; i++) {
      var x = ms[i], t = x.target;
      if (x.type === 'attributes') { if (t !== R) elemento(t); continue; }
      if (t.localName === 'style' || (t.parentNode && t.parentNode.localName === 'style')) css = true;
      for (var j = 0; j < x.addedNodes.length; j++) { var n = x.addedNodes[j]; if (n.nodeType === 1) { rama(n); if (/^(style|link)$/.test(n.localName) || (n.querySelector && n.querySelector('style'))) css = true; } else if (n.nodeType === 3) emoji(n); }
      if (x.type === 'characterData') emoji(t);
    }
    if (css) hojas();
  }).observe(R, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['style'].concat(ATR) });
  D.addEventListener('load', function (e) { if (e.target && e.target.localName === 'link') hojas(); }, true);

  // ── El filtro que devuelve los colores ──
  var b = D.createElement('style'); b.id = 'claro-fijo';
  b.textContent = ':root{color-scheme:dark !important;fill:#fff' + (dentro ? '' : ';filter:invert(1) !important') + '}'
    + ':where(img,video,iframe,canvas,embed,object,svg image,[data-emoji]){filter:invert(1)}iframe[data-claro="listo"]{filter:none !important}:fullscreen{filter:none !important}::backdrop{background:rgba(0,0,0,.4)}';
  (D.head || R).appendChild(b); hojas(); rama(R);
  D.addEventListener('DOMContentLoaded', function () { hojas(); rama(R); });
  W.addEventListener('load', hojas);
  if (dentro) try { W.parent.postMessage({ tipo: 'claro-listo' }, '*'); } catch (e) {}
  W.addEventListener('message', function (e) { if (!e.data || e.data.tipo !== 'claro-listo') return; var fs = D.querySelectorAll('iframe'); for (var i = 0; i < fs.length; i++) if (fs[i].contentWindow === e.source) fs[i].setAttribute('data-claro', 'listo'); });
})();
