/* UMBRAL · motor de scroll
   Un solo bucle ligado al scroll, pero cada sección solo se actualiza mientras está cerca de la pantalla.
   Las medidas se calculan una vez (medir) y se vuelven a calcular solo si cambia el tamaño. */
"use strict";
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const FINE = matchMedia("(pointer:fine)").matches;
const U01 = t => t < 0 ? 0 : t > 1 ? 1 : t;
const ioc = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const oc = t => 1 - Math.pow(1 - t, 3);
const raiz = document.documentElement;

/* alto estable de la pantalla (svh): no salta cuando la barra del navegador móvil se esconde */
const probe = document.createElement("div");
probe.style.cssText = "position:fixed;left:0;top:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none";
document.body.appendChild(probe);

let vw = 0, vh = 0, U = 1, MOB = false;
function fijarU() {
  const w = raiz.clientWidth;
  MOB = w <= 900;
  U = MOB ? Math.min(w / 520, 1.1) : Math.min(w, 1920) / 1440;   /* en pantallas enormes el diseño no sigue creciendo */
  raiz.style.setProperty("--u", U + "px");
  vw = w; vh = probe.offsetHeight || innerHeight;
}
fijarU();

let mx = .5, my = .5, Y = scrollY;
const pedir = () => { if (!pintar.raf) pintar.raf = requestAnimationFrame(pintar); };

/* cursor */
if (FINE) {
  document.body.classList.add("cur");
  const c = $("#cursor"); let x = -99, y = -99, cx = -99, cy = -99, raf = 0;
  const paso = () => { cx += (x - cx) * .24; cy += (y - cy) * .24; c.style.transform = `translate3d(${cx}px,${cy}px,0)`; lentePaso(cx, cy); raf = Math.abs(x - cx) + Math.abs(y - cy) > .1 ? requestAnimationFrame(paso) : 0; };
  addEventListener("pointermove", e => {
    x = e.clientX; y = e.clientY; mx = x / innerWidth; my = y / innerHeight;
    c.classList.add("on"); if (!raf) raf = requestAnimationFrame(paso);
    if (puertaMod && scrollY < puertaMod.t + puertaMod.h * .3) { puertaMod.last = NaN; pedir(); }
  });
  document.addEventListener("pointerleave", () => c.classList.remove("on"));
}

/* propuesta: la frase se enciende palabra por palabra */
const frase = $("#frase");
frase.innerHTML = frase.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(" ");
const palabras = $$("#frase .w");

/* ---------- entradas ----------
   · las imágenes lejanas se piden con mucha anticipación (antes iban en lazy nativo, que llega tarde)
   · el reveal arranca 18 % antes de que el elemento entre en pantalla
   · y espera a que la imagen esté decodificada, para no animar una caja vacía */
const ioLazy = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.loading = "eager"; ioLazy.unobserve(e.target); }
}), { rootMargin: "250% 300% 250% 300%" });
$$('img[loading="lazy"]').forEach(i => ioLazy.observe(i));

const ioRev = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  ioRev.unobserve(e.target);
  const el = e.target, img = el.classList.contains("rvi") ? $("img", el) : null;
  if (img && !img.complete) {
    img.loading = "eager";
    Promise.race([img.decode().catch(() => {}), new Promise(r => setTimeout(r, 1200))]).then(() => el.classList.add("in"));
  } else el.classList.add("in");
}), { rootMargin: "0px 0px 18% 0px" });
if (RM) $$(".rv,.rvi").forEach(e => e.classList.add("in")); else $$(".rv,.rvi").forEach(e => ioRev.observe(e));

/* contexto: el mapa cambia de paso */
const ctx = $("#contexto");
const ioPaso = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) ctx.dataset.paso = e.target.dataset.paso; }), { rootMargin: "-48% 0px -48% 0px" });
$$("#contexto .paso").forEach(p => ioPaso.observe(p));

/* ---------- secciones ---------- */
const top = e => e.getBoundingClientRect().top + scrollY;
const S = {};
const mods = [];
const reg = (el, fn) => { const m = { el, fn, t: 0, h: 0, last: NaN }; mods.push(m); return m; };

/* 00 · puerta: se entra por la M */
const LW = 1877, LH = 443, PUERTA = { x: 450.5, y: 300, w: 111, h: 122 };
const puerta = $("#puerta"), cam = $("#cam"), camLogo = $("#camLogo"), gate = $("#gate"), gateLogo = $("#gateLogo");
const flotEl = $("#flotantes"), flots = $$("#flotantes .fl"), fotoP = $("#puerta .foto img"), veloP = $("#puerta .velo");
const marco = $("#marco"), llegada = $("#llegada"), lema = $("#lema");
let flotOculto = false;
const puertaMod = reg(puerta, y => {
  const p = U01((y - puertaMod.t) / (puertaMod.h - vh));
  const z = RM ? (p > .3 ? 1 : 0) : ioc(U01((p - .06) / .6));
  const s = S.s0 * Math.pow(S.s1 / S.s0, z), lin = (s - S.s0) / (S.s1 - S.s0);
  const P0 = { x: S.o0.x + PUERTA.x * S.s0, y: S.o0.y + PUERTA.y * S.s0 };
  const px = P0.x + (vw / 2 - P0.x) * lin, py = P0.y + (vh / 2 - P0.y) * lin;
  const tr = `translate(${px.toFixed(2)} ${py.toFixed(2)}) scale(${s.toFixed(5)}) translate(${-PUERTA.x} ${-PUERTA.y})`;
  if (z < .999) { gate.style.display = gateLogo.style.display = ""; cam.setAttribute("transform", tr); camLogo.setAttribute("transform", tr); }
  else gate.style.display = gateLogo.style.display = "none";
  /* las imágenes flotan detrás del logo, siguen al mouse y se abren al entrar */
  const f = oc(U01(p / .16));
  if (f < 1) {
    S.fl.forEach(o => {
      const ox = (mx - .5) * -50 * o.z + o.cx * vw * .9 * f, oy = (my - .5) * -34 * o.z + o.cy * vh * .9 * f;
      o.e.style.transform = `translate3d(${ox.toFixed(1)}px,${oy.toFixed(1)}px,0) scale(${(1 + f * .5).toFixed(3)})`;
      o.e.style.opacity = (1 - f).toFixed(3);
    });
  }
  if ((f >= 1) !== flotOculto) { flotOculto = f >= 1; flotEl.style.visibility = flotOculto ? "hidden" : ""; }
  marco.style.opacity = String(1 - U01(p / .07));
  fotoP.style.transform = `scale(${(1.35 - .35 * oc(z) + .05 * U01((p - .7) / .3)).toFixed(4)})`;
  const L = U01((p - .7) / .16);
  llegada.style.opacity = L.toFixed(3); llegada.style.transform = `translate3d(0,${((1 - oc(L)) * 36).toFixed(1)}px,0)`;
  veloP.style.opacity = L.toFixed(3);
});

/* 01 · propuesta */
let lit = 0;
const propMod = reg($("#propuesta"), y => {
  const q = U01((y - propMod.t) / (propMod.h - vh) * 1.25), n = palabras.length, k = Math.ceil(q * n - 1e-9);
  for (let i = lit; i < k; i++) palabras[i].classList.add("on");
  for (let i = k; i < lit; i++) palabras[i].classList.remove("on");
  lit = k;
});

/* 02 · problemática: aparecen los puntos, después se trazan las líneas */
const prob = $("#problema"), pcs = $$("#problema .pc"), lcs = $$("#problema .lc");
const probMod = reg(prob, y => {
  const q = U01((y - probMod.t) / (probMod.h - vh));
  pcs.forEach((g, i) => { const a = oc(U01((q - .04 - i * .07) / .16)); g.style.opacity = a.toFixed(3); g.style.transform = `scale(${(.6 + .4 * a).toFixed(3)})`; });
  lcs.forEach((l, i) => { const a = ioc(U01((q - .48 - i * .1) / .16)); l.style.strokeDashoffset = (l._L * (1 - a)).toFixed(1); });
  prob.classList.toggle("fase2", q > .6);
});

/* 03 · contexto: vídeo a todo el ancho que se mueve con la página (como un vídeo de portada).
   Los dos textos quedan fijos en pantalla (CSS sticky). Si video/contexto.mp4 no existe, se usa el mapa animado. */
const ctxV = $("#ctxVideo");
let vidOK = false, vidVisible = false;
function arrancarVideo() {
  if (vidOK || !isFinite(ctxV.duration) || !ctxV.duration) return;
  vidOK = true; ctx.classList.add("con-video");
  ctxV.loop = true;
  /* solo se reproduce mientras la sección está cerca de la pantalla */
  new IntersectionObserver(es => { vidVisible = es[0].isIntersecting; if (vidVisible) { const p = ctxV.play(); if (p && p.catch) p.catch(() => {}); } else ctxV.pause(); }, { rootMargin: "20% 0px" }).observe(ctx);
  setTimeout(() => remedir(), 0);
}
ctxV.addEventListener("loadedmetadata", arrancarVideo);
if (ctxV.readyState >= 1) arrancarVideo();

/* 04 · render → maqueta en perspectiva (barrido) → maqueta desde arriba → cuatro capas */
const AR_R = 1600 / 681, AR_M = 1129 / 437, AR_P = 1500 / 583;
const eRender = $("#eRender"), ecoT = $("#ecoT"), eVista = $("#ecoVista"), eLat = $("#eLat"), eLatImg = $("img", eLat), eScan = $("#eScan"), eMaq = $("#eMaq");
const capas = $$("#ecoStage .capa"), ctexs = $$("#ecoStage .ctex"), gvL = $("#gvL"), gvR = $("#gvR");
const GIRO = {"n":109,"w":1182,"h":495,"bb":[[40,104,1140,386],[48,107,1143,380],[55,110,1146,375],[54,112,1149,369],[51,115,1151,365],[47,118,1153,363],[44,120,1155,361],[41,122,1155,360],[38,125,1155,358],[41,131,1151,356],[44,133,1156,351],[46,135,1154,350],[48,137,1153,349],[51,139,1149,349],[53,141,1145,349],[56,143,1144,349],[52,145,1142,349],[46,144,1141,348],[40,142,1140,348],[39,141,1136,348],[38,140,1133,349],[37,139,1129,350],[36,139,1126,351],[35,138,1122,351],[33,137,1119,352],[32,137,1115,353],[31,136,1112,353],[31,141,1109,354],[47,141,1107,354],[47,140,1104,355],[48,138,1108,355],[49,137,1114,356],[50,136,1119,356],[47,135,1124,357],[44,134,1130,357],[43,133,1135,358],[40,132,1140,359],[40,130,1140,361],[40,128,1140,364],[40,126,1140,366],[51,124,1140,368],[39,122,1140,371],[50,121,1140,373],[49,119,1140,375],[48,118,1140,378],[47,118,1140,380],[46,119,1140,382],[45,118,1140,383],[44,117,1140,372],[43,115,1140,374],[43,113,1140,376],[42,111,1140,378],[41,110,1140,381],[41,108,1140,383],[40,106,1140,385],[40,103,1140,387],[41,100,1140,389],[41,97,1140,391],[41,94,1140,393],[41,91,1140,396],[41,89,1140,398],[41,86,1140,400],[41,84,1140,402],[40,85,1140,405],[40,85,1140,407],[40,83,1140,409],[40,80,1140,411],[40,78,1140,414],[40,75,1140,416],[40,72,1140,418],[40,70,1140,421],[40,67,1140,423],[40,64,1140,425],[40,61,1140,427],[40,58,1140,429],[40,55,1140,432],[40,52,1140,434],[40,48,1140,436],[40,45,1140,439],[40,43,1140,441],[40,40,1140,444],[40,38,1140,454],[40,36,1140,456],[40,35,1140,459],[40,32,1140,461],[40,29,1140,464],[40,26,1140,466],[40,23,1140,469],[40,20,1140,471],[40,17,1140,473],[40,14,1140,476],[42,16,1140,474],[43,17,1140,473],[44,19,1140,471],[46,20,1140,470],[47,22,1140,469],[48,23,1140,467],[49,24,1140,466],[50,24,1140,467],[44,24,1140,466],[39,25,1140,465],[33,27,1141,463],[33,28,1141,462],[34,29,1141,460],[35,31,1141,459],[36,32,1140,458],[37,34,1140,456],[39,35,1140,455],[40,37,1140,453]],"t":[0.0,0.00926,0.01852,0.02778,0.03704,0.0463,0.05556,0.06481,0.07407,0.08333,0.09259,0.10185,0.11111,0.12037,0.12963,0.13889,0.14815,0.15741,0.16667,0.17593,0.18519,0.19444,0.2037,0.21296,0.22222,0.23148,0.24074,0.25,0.25926,0.26852,0.27778,0.28704,0.2963,0.30556,0.31481,0.32407,0.33333,0.34259,0.35185,0.36111,0.37037,0.37963,0.38889,0.39815,0.40741,0.41667,0.42593,0.43519,0.44444,0.4537,0.46296,0.47222,0.48148,0.49074,0.5,0.50926,0.51852,0.52778,0.53704,0.5463,0.55556,0.56481,0.57407,0.58333,0.59259,0.60185,0.61111,0.62037,0.62963,0.63889,0.64815,0.65741,0.66667,0.67593,0.68519,0.69444,0.7037,0.71296,0.72222,0.73148,0.74074,0.75,0.75926,0.76852,0.77778,0.78704,0.7963,0.80556,0.81481,0.82407,0.83333,0.84259,0.85185,0.86111,0.87037,0.87963,0.88889,0.89815,0.90741,0.91667,0.92593,0.93519,0.94444,0.9537,0.96296,0.97222,0.98148,0.99074,1.0]};
/* giro de la maqueta: secuencia de fotogramas con su instante (img/giro/g_000…, recortados de la animación 3D; los primeros enlazan la maqueta lateral con el inicio del vídeo) que se reproduce con el scroll */
const eGiro = $("#eGiro"), gCtx = eGiro.getContext("2d"), gFr = [], gUsa = []; let gListos = 0, gPedido = false, gUlt = -1;
for (let i = 0; i < GIRO.n; i++) if (!MOB || i % 2 === 0 || i === GIRO.n - 1) gUsa.push(i); /* en móvil, la mitad de fotogramas (menos memoria) */
function cargarGiro() {
  if (gPedido) return; gPedido = true;
  gUsa.forEach(i => {
    const im = new Image(); im.decoding = "async";
    im.onload = () => { gListos++; gUlt = -1; }; im.onerror = () => { gFr[i] = null; };
    im.src = `img/giro/g_${String(i).padStart(3, "0")}.webp`; gFr[i] = im;
  });
}
new IntersectionObserver(es => { if (es[0].isIntersecting) { cargarGiro(); cargarDet(); } }, { rootMargin: "250% 0px" }).observe($("#ecosistema"));
const ecoMod = reg($("#ecosistema"), y => {
  const E = S.eco, p = U01((y - ecoMod.t) / (ecoMod.h - vh));
  /* 1 → 2: como antes, la línea de barrido avanza de izquierda a derecha mientras el render se desvanece; lo que se revela es la maqueta */
  const a = U01((p - .08) / .22);
  const sweep = ioc(U01(a / .5)), renderOut = U01((p - .05) / .125); /* el render se apaga desde antes de que empiece el barrido y ya no está cuando éste acaba */
  eRender.style.opacity = (1 - renderOut).toFixed(3);
  eRender.style.visibility = renderOut >= 1 ? "hidden" : "";
  eLat.style.clipPath = sweep >= 1 ? "none" : `inset(0 ${((1 - sweep) * 100).toFixed(2)}% 0 0)`;
  eScan.style.left = (sweep * E.f.w).toFixed(1) + "px";
  eScan.style.opacity = (sweep > 0 && sweep < 1 ? .55 : 0).toFixed(2);
  /* 2 → 3: la maqueta en perspectiva da paso a la vista desde arriba, que se reduce a la mitad y baja a su sitio */
  /* la maqueta en perspectiva "gira" hasta la vista cenital con la secuencia 3D (cada fotograma se ajusta a la caja entre la maqueta lateral y la vista desde arriba); si no cargara, se funde sin giro */
  const rot = U01((p - .205) / .145), b = ioc(U01((p - .345) / .1)); /* el giro sigue el tiempo de la grabación (sin suavizado extra) */
  const giro = gListos >= gUsa.length;
  const bf = giro ? U01((rot - .9) / .1) : U01((rot - .5) / .4);
  const sc = 1 + (E.sf - 1) * b, cx = E.mx0 + (E.cx - E.mx0) * b, cy = E.my0 + (E.myF - E.my0) * b;
  eLat.style.opacity = (1 - (giro ? U01(rot / .08) : bf)).toFixed(3);
  eLatImg.style.transform = "";
  if (giro) {
    const cf = U01(rot / .08) * (1 - bf);
    eGiro.style.opacity = cf.toFixed(3);
    /* la maqueta lateral se funde con el primer fotograma (la misma imagen, ya sobre el lienzo) y desde ahí la secuencia de imágenes en alta calidad recorre el giro hasta la vista desde arriba */
    const pr = U01((rot - .08) / .92);
    if (cf > 0 && Math.abs(pr - gUlt) > .0008) {
      gUlt = pr;
      const L = E.bl, T = E.bt;
      /* fotograma anterior y siguiente al instante pr (búsqueda binaria entre los usados) */
      let lo = 0, hi = gUsa.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (GIRO.t[gUsa[m]] <= pr) lo = m; else hi = m; }
      const i = gUsa[lo], j = gUsa[hi], t = U01((pr - GIRO.t[i]) / Math.max(1e-6, GIRO.t[j] - GIRO.t[i]));
      const W = eGiro.width, H = eGiro.height, d = E.dpr;
      gCtx.clearRect(0, 0, W, H);
      [[i, 1], [j, t]].forEach(([k, al]) => {
        if (al <= 0) return;
        /* escala uniforme (por anchura) y centrado en la caja interpolada, para que la maqueta nunca se deforme */
        const bb = GIRO.bb[k], cxl = (L[0] + L[2]) / 2, cyl = (L[1] + L[3]) / 2, cxt = (T[0] + T[2]) / 2, cyt = (T[1] + T[3]) / 2;
        const wd = (L[2] - L[0]) + ((T[2] - T[0]) - (L[2] - L[0])) * pr, s = wd / (bb[2] - bb[0]);
        const xc = cxl + (cxt - cxl) * pr, yc = cyl + (cyt - cyl) * pr;
        gCtx.globalAlpha = al;
        gCtx.drawImage(gFr[k], (xc - (bb[0] + bb[2]) / 2 * s) * d, (yc - (bb[1] + bb[3]) / 2 * s) * d, GIRO.w * s * d, GIRO.h * s * d);
      });
      gCtx.globalAlpha = 1;
    }
  } else eGiro.style.opacity = "0";
  eMaq.style.opacity = bf.toFixed(3);
  eMaq.style.transform = `translate3d(${(cx - E.Wa * sc / 2).toFixed(1)}px,${(cy - E.Ha * sc / 2).toFixed(1)}px,0) scale(${sc.toFixed(4)})`;
  ecoT.style.opacity = (1 - U01((p - .24) / .1)).toFixed(3);
  eVista.style.visibility = bf >= 1 ? "hidden" : "";
  /* las capas se despliegan una a una hacia arriba, con su texto */
  let sum = 0; const qs = [];
  capas.forEach((c, i) => {
    const q = ioc(U01((p - (.46 + .13 * i)) / .11)); qs.push(q); sum += q;
    const rowFrom = i === 0 ? 4 : 3 - (i - 1), rowTo = 3 - i;
    const ty = E.y0 + (rowFrom + (rowTo - rowFrom) * q) * E.s;
    c.style.opacity = q.toFixed(3);
    c.style.transform = `translate3d(${(E.cx - E.Wf / 2).toFixed(1)}px,${ty.toFixed(1)}px,0)`;
  });
  /* capas listas (en su sitio) para el pop-up: terminal, pasto, gastronomía, sombras y maqueta */
  E.vis = [qs[0], qs[1], qs[2], qs[3], bf > .99 ? b : 0];
  const verOk = qs[3] >= .97 && bf > .99;
  if (verOk !== ecoMod.ver) { ecoMod.ver = verOk; ecoVer.classList.toggle("ok", verOk); ecoVer.tabIndex = verOk ? 0 : -1; if (!verOk) selDet(-1); }
  ctexs.forEach(t => {
    const i = +t.dataset.i, q = qs[i], next = qs[i + 1] || 0, on = U01((q - .35) / .65);
    /* en móvil comparten el mismo pie: el anterior se va del todo antes de que entre el siguiente */
    t.style.opacity = (MOB ? U01((q - .5) / .5) * (1 - U01(next / .5)) : on).toFixed(3);
    t.style.transform = `translate3d(${E.tx[i].toFixed(1)}px,${(E.ty[i] + (1 - on) * 14).toFixed(1)}px,0)`;
  });
  const g = sum / 4; [gvL, gvR].forEach(el => { el.style.opacity = (g > 0 ? .9 : 0).toFixed(2); el.style.transform = `translate3d(${el._x}px,${el._y}px,0) scaleY(${g.toFixed(3)})`; });
  /* el rótulo del menú lateral se esconde mientras hay textos a ese lado (reaparece al pasar el ratón) */
  const sin = p > .5 && p < .98;
  if (sin !== ecoMod.sin) { ecoMod.sin = sin; nav.classList.toggle("sin-rotulo", sin); }
});

/* ---------- detalle: pop-up con módulos distribuidos, módulos fijos y espacios de conexión ----------
   Se abre pulsando el esquema de capas del sector 04. Cada capa abre su pestaña; la sombra de al pasar el cursor
   tiene la forma de la maqueta (img/sombra-capa.webp, y un drop-shadow sobre la maqueta que ya tiene transparencia). */
const det = $("#det"), detCuerpo = $("#detCuerpo"), detTabs = $$("#det [role=tab]"), detPanes = $$("#det .det-pane");
const ecoStage = $("#ecoStage"), ecoVer = $("#ecoVer"), curEl = $("#cursor");
let detAbierto = false, detFoco = null, detTmr = 0, selK = -1;
function detTab(id) {
  detTabs.forEach(t => { const on = t.dataset.tab === id; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; });
  detPanes.forEach(p => { p.hidden = p.dataset.pane !== id; });
  detCuerpo.scrollTop = 0;
}
function cargarDet() { $$("img[loading=lazy]", det).forEach(i => { i.loading = "eager"; }); }
function selDet(k) {
  if (k === selK) return; selK = k;
  capas.forEach((c, i) => c.classList.toggle("sel", i === k));
  curEl.classList.toggle("liga", k >= 0);
  lenteSel(k);
}
function abrirDet(id) {
  if (detAbierto) return;
  detAbierto = true; detFoco = document.activeElement; selDet(-1);
  clearTimeout(detTmr); cargarDet(); detTab(id || "distribuidos");
  det.hidden = false; void det.offsetWidth; det.classList.add("on");
  detCuerpo.focus({ preventScroll: true });
}
function cerrarDet() {
  if (!detAbierto) return;
  detAbierto = false; det.classList.remove("on");
  detTmr = setTimeout(() => { det.hidden = true; }, RM ? 0 : 750);
  if (detFoco && detFoco.focus) detFoco.focus({ preventScroll: true });
}
det.addEventListener("click", e => {
  if (e.target.closest("[data-cerrar]")) { cerrarDet(); return; }
  const t = e.target.closest("[role=tab]"); if (t) { detTab(t.dataset.tab); return; }
  const a = e.target.closest("[data-ir]");
  if (a) {
    e.preventDefault(); const el = document.getElementById(a.getAttribute("href").slice(1));
    if (el) detCuerpo.scrollTo({ top: el.getBoundingClientRect().top - detCuerpo.getBoundingClientRect().top + detCuerpo.scrollTop - 12, behavior: RM ? "auto" : "smooth" });
  }
});
$(".det-tabs").addEventListener("keydown", e => {
  if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
  const i = detTabs.findIndex(t => t.getAttribute("aria-selected") === "true"), n = detTabs[(i + (e.key === "ArrowRight" ? 1 : detTabs.length - 1)) % detTabs.length];
  e.preventDefault(); detTab(n.dataset.tab); n.focus();
});
/* fuera del cuerpo (fondo, barra superior) la rueda no mueve la página de detrás */
det.addEventListener("wheel", e => { if (!e.target.closest(".det-cuerpo")) e.preventDefault(); }, { passive: false });

/* lente: círculo que sigue al cursor y deja ver, en su interior, la capa en tierra y cielo */
const lente = $("#lente"), lenteImgs = $$("#lente img");
let lenteK = -1, lenteR = 95;
function lenteSel(k) {
  lenteK = k; lente.classList.toggle("on", k >= 0);
  lenteImgs.forEach(im => im.classList.toggle("v", +im.dataset.k === k));
  if (k >= 0) { lenteR = lente.offsetWidth / 2; const E = S.eco; lenteImgs.forEach(im => { im.style.width = E.Wf + "px"; im.style.height = E.h + "px"; }); lentePaso(lenteX, lenteY); }
}
let lenteX = -99, lenteY = -99;
function lentePaso(cx, cy) {
  lenteX = cx; lenteY = cy; if (lenteK < 0) return;
  const E = S.eco, r = ecoStage.getBoundingClientRect(), row = 3 - lenteK, rx = r.left + E.cx - E.Wf / 2, ry = r.top + E.y0 + row * E.s;
  lente.style.transform = `translate3d(${cx}px,${cy}px,0)`;
  const im = lenteImgs.find(i => +i.dataset.k === lenteK); im.style.transform = `translate3d(${rx - cx + lenteR}px,${ry - cy + lenteR}px,0)`;
}

/* ---------- visor de documentos: PDF en pantalla (escritorio) o vídeo; en móvil el PDF se abre en otra pestaña ---------- */
const vis = $("#vis"), visCuerpo = $("#visCuerpo"), visT = $("#visT"), visDl = $("#visDl");
let visAbierto = false, visFoco = null, visTmr = 0;
const PDF_EN_PAGINA = FINE && navigator.pdfViewerEnabled === true;
function abrirVis(a) {
  if (visAbierto) return;
  visAbierto = true; visFoco = document.activeElement; clearTimeout(visTmr); visY = scrollY;
  visT.textContent = a.dataset.t; visDl.href = a.getAttribute("href"); visDl.setAttribute("download", a.dataset.dl || "");
  visCuerpo.textContent = "";
  let el;
  if (a.dataset.ver === "video") { el = document.createElement("video"); el.controls = true; el.playsInline = true; el.autoplay = true; el.src = a.getAttribute("href"); }
  else { el = document.createElement("iframe"); el.title = a.dataset.t; el.src = a.getAttribute("href") + "#view=FitH&navpanes=0"; }
  visCuerpo.appendChild(el);
  document.body.classList.add("vis");
  vis.hidden = false; void vis.offsetWidth; vis.classList.add("on");
  $(".det-x", vis).focus({ preventScroll: true });
}
function cerrarVis() {
  if (!visAbierto) return;
  visAbierto = false; vis.classList.remove("on"); document.body.classList.remove("vis");
  visTmr = setTimeout(() => { vis.hidden = true; visCuerpo.textContent = ""; }, RM ? 0 : 750);
  if (visFoco && visFoco.focus) visFoco.focus({ preventScroll: true });
}
vis.addEventListener("click", e => { if (e.target.closest("[data-cerrar-vis]")) cerrarVis(); });
vis.addEventListener("wheel", e => e.preventDefault(), { passive: false });
/* si el scroll de un PDF "se encadena" con la página de detrás, se devuelve la página a su sitio */
let visY = 0; addEventListener("scroll", () => { if (visAbierto && Math.abs(scrollY - visY) > 1) scrollTo(0, visY); }, { passive: true });
$$("a[data-ver]").forEach(a => a.addEventListener("click", e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  if (a.dataset.ver === "video" || PDF_EN_PAGINA) { e.preventDefault(); abrirVis(a); }
}));

/* qué capa hay bajo el puntero: se mira la forma (no la caja) de la maqueta */
const FORMA = { w: 150, h: 58, a: null };
{ const im = new Image();
  im.onload = () => { try { const c = document.createElement("canvas"); c.width = FORMA.w; c.height = FORMA.h; const x = c.getContext("2d"); x.drawImage(im, 0, 0); FORMA.a = x.getImageData(0, 0, FORMA.w, FORMA.h).data; } catch (err) {} };
  im.src = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJYAAAA6CAAAAAB3tP+rAAABFklEQVR42u2a0Q6DIBAEdy79/1+mD6aNtjZqVZwm5Y3EnOMenCxAvm0tSRh3nr39jaUXHxjvmDDtlG/dGaHlnMaup86iWglGb6h14PigkoCRaiaJBqiklFSvWBKqaRItUFO1PFQjtURQI7VUVNyEUE+1ZFQMWDatBrV8VG9VXlIdjFj5Y22r8H+1fhuLJLm1BGk5xZlEE9eAUih/ihWkMxHdPBzGFtK6JZ2JD8+PxvHUuO8pFDXhbJZ81ot+1wrGzK/awDW3gsBjzjDt2PBpvYV0GYh0dYpiQFVi1AvPtjxLFgOp80FqyLh4ONWG4w2FfUXqqrmwJLDyULozVnU7fj58a4T+Zb0So15sufXQD6P63m9YG/0OJmEihTnUnOoAAAAASUVORK5CYII="; }
const TAB_CAPA = ["conexion", null, "fijos", "distribuidos", null];   /* terminal, pasto, gastronomía, sombras, maqueta: solo las tres con contenido responden */
function capaBajo(cx, cy) {
  const E = S.eco; if (!E || !E.vis || detAbierto) return -1;
  const r = ecoStage.getBoundingClientRect(), x = cx - r.left, y = cy - r.top;
  for (let i = 0; i < 5; i++) {
    if (!TAB_CAPA[i] || E.vis[i] < .97) continue;
    const rh = i < 4 ? E.h : E.Wf / AR_M, ry = i < 4 ? E.y0 + (3 - i) * E.s : E.myF - rh / 2, rx = E.cx - E.Wf / 2;
    if (x < rx || x > rx + E.Wf || y < ry || y > ry + rh) continue;
    if (FORMA.a) { const u = Math.min(FORMA.w - 1, ((x - rx) / E.Wf * FORMA.w) | 0), v = Math.min(FORMA.h - 1, ((y - ry) / rh * FORMA.h) | 0); if (FORMA.a[(v * FORMA.w + u) * 4] < 100) continue; }
    return i;
  }
  return -1;
}
if (FINE) {
  ecoStage.addEventListener("pointermove", e => selDet(capaBajo(e.clientX, e.clientY)));
  ecoStage.addEventListener("pointerleave", () => selDet(-1));
}
ecoStage.addEventListener("click", e => { const k = capaBajo(e.clientX, e.clientY); if (k >= 0) abrirDet(TAB_CAPA[k]); });
ecoVer.addEventListener("click", () => abrirDet("distribuidos"));

/* 08 · galería: scroll vertical que mueve la pista en horizontal */
const pista = $("#pista"), figs = $$("#pista figure"), galCnt = $("#galCnt"), galPin = $("#galPin");
let galK = -1;
const galMod = reg(galPin, y => {
  const q = U01((y - galMod.t) / (galMod.h - vh)), dx = q * S.track;
  pista.style.transform = `translate3d(${(-dx).toFixed(1)}px,0,0)`;
  let k = 0; S.figL.forEach((l, i) => { if (l - dx < vw * .6) k = i; });
  if (k !== galK) { galK = k; galCnt.textContent = String(k + 1).padStart(2, "0") + " / " + String(figs.length).padStart(2, "0"); }
});

/* parallax de las imágenes grandes: sin transition, solo se escribe si cambió */
function parallax(y) {
  if (RM) return;
  for (const o of S.pars) {
    const a = U01((y + vh - o.t) / (vh + o.h)), v = Math.round((a - .5) * o.k * U * 10) / 10;
    if (v !== o.v) { o.v = v; o.e.style.transform = `translate3d(0,${v}px,0) scale(1.12)`; }
  }
}

/* ---------- navegación en constelación ---------- */
const nav = $("#nav"), capitulos = $$("main > section[data-nav]");
{ const n = capitulos.length, gap = 46, R = 8.5, pts = capitulos.map((c, i) => [i % 2 ? 18 : 0, i * gap + 20]);
  let h = `<svg width="260" height="${(n - 1) * gap + 40}" viewBox="-230 0 260 ${(n - 1) * gap + 40}">`;
  for (let i = 1; i < n; i++) h += `<line x1="${pts[i - 1][0]}" y1="${pts[i - 1][1]}" x2="${pts[i][0]}" y2="${pts[i][1]}"/>`;
  capitulos.forEach((c, i) => { h += `<a href="#${c.id}" aria-label="${c.dataset.nav}"><circle class="hit" cx="${pts[i][0]}" cy="${pts[i][1]}" r="20"/><circle cx="${pts[i][0]}" cy="${pts[i][1]}" r="${R}"/><text x="${pts[i][0] - 22}" y="${pts[i][1] + 5.5}" text-anchor="end">${c.dataset.nav}</text></a>`; });
  nav.innerHTML = h + "</svg>"; }
const navLinks = $$("#nav a"), barra = $("#barra");
let navK = -2;


/* geometría del sector 04 (en px; se recalcula al cambiar el tamaño) */
function medirEco() {
  const M = 40 * U, k = 1.18, E = S.eco = {};
  /* marco del render, justo debajo del texto */
  const fTop = ecoT.offsetTop + ecoT.offsetHeight + (MOB ? 20 : 30 * U);
  const avail = vh - fTop - (MOB ? 24 : 36 * U);
  let fw = vw - 2 * M, fh = fw / AR_R;
  if (MOB) fh = Math.min(avail, fw * 1.05); else if (fh > avail) { fh = avail; fw = fh * AR_R; }
  E.f = { x: (vw - fw) / 2, y: fTop, w: fw, h: fh };
  Object.assign(eVista.style, { left: E.f.x + "px", top: E.f.y + "px", width: fw + "px", height: fh + "px" });
  /* pila final: 5 filas (4 capas + la maqueta) que caben en la pantalla */
  const availH = vh * (MOB ? .56 : .80);
  let h = availH / (1 + 4 * k), Wf = Math.min(h * AR_P, vw * (MOB ? .62 : .30)); h = Wf / AR_P;
  E.s = h * k; E.h = h; E.Wf = Wf; E.cx = vw / 2;
  E.y0 = MOB ? 56 : (vh - (h + 4 * E.s)) / 2;
  /* maqueta: empieza al doble de su tamaño final (se reduce al 50 %) y termina en la última fila */
  E.Wa = Math.min(2 * Wf, fw * .92, fh * .92 * AR_M); E.Ha = E.Wa / AR_M; E.sf = Wf / E.Wa;
  E.mx0 = E.f.x + fw / 2; E.my0 = E.f.y + fh / 2; E.myF = E.y0 + 4 * E.s + (Wf / AR_M) / 2;
  Object.assign(eMaq.style, { width: E.Wa + "px" });
  /* cajas (en px del marco) de la maqueta lateral y de la vista cenital, entre las que se ajusta cada fotograma del giro */
  const kl = .7375 * fw / 1439, km = E.Wa / 1129;
  E.bl = [.11875 * fw + 5 * kl, .301 * fh + 5 * kl, .11875 * fw + 1433 * kl, .301 * fh + 371 * kl];
  E.bt = [fw / 2 - E.Wa / 2 + 8 * km, fh / 2 - E.Ha / 2 + 8 * km, fw / 2 - E.Wa / 2 + 1121 * km, fh / 2 - E.Ha / 2 + 429 * km];
  E.dpr = Math.min(2, window.devicePixelRatio || 1);
  eGiro.width = Math.round(fw * E.dpr); eGiro.height = Math.round(fh * E.dpr); gUlt = -1;

  capas.forEach(c => { c.style.width = Wf + "px"; });
  /* textos: a los lados en escritorio, en zigzag (izquierda, derecha, izquierda, de arriba abajo); en móvil, un pie común */
  E.tx = []; E.ty = [];
  ctexs.forEach(t => {
    const i = +t.dataset.i, row = 3 - i, rowTop = E.y0 + row * E.s, right = i === 2, conn = $(".conn", t);
    if (MOB) { t.style.width = ""; E.tx[i] = 0; E.ty[i] = E.y0 + 4 * E.s + h + 22; return; }
    const gap = Math.max(36, 48 * U), room = right ? vw - (E.cx + Wf / 2 + gap) - Math.max(M, 110) : (E.cx - Wf / 2 - gap) - M;   /* a la derecha se deja libre la columna del menú */
    const tw = Math.max(180, Math.min(430, room));
    t.style.width = tw + "px";
    E.ty[i] = rowTop + h * .22;
    /* las dos cajas del lado izquierdo están separadas por 3 filas, y la de abajo no puede salirse de la pantalla: se achica la letra hasta que quepa */
    const lim = Math.min(3 * E.s - 18, vh - 14 - E.ty[i]);
    let f = 1; t.style.setProperty("--f", f);
    while (t.offsetHeight > lim && f > .74) { f -= .04; t.style.setProperty("--f", f.toFixed(2)); }
    E.tx[i] = right ? E.cx + Wf / 2 + gap : E.cx - Wf / 2 - gap - tw;
    const pe = right ? E.cx + Wf * .44 : E.cx - Wf * .44;           /* borde de la placa */
    if (right) { conn.style.left = (pe - E.tx[i]) + "px"; conn.style.width = (E.tx[i] - 12 - pe) + "px"; }
    else { conn.style.left = (tw + 12) + "px"; conn.style.width = (pe - (E.tx[i] + tw) - 12) + "px"; }
  });
  /* guías punteadas verticales */
  [[gvL, E.cx - Wf * .47], [gvR, E.cx + Wf * .47]].forEach(([el, x]) => {
    el._x = x; el._y = E.y0 + h / 2; el.style.height = (4 * E.s) + "px";
  });
}

/* ---------- medidas (solo al cargar y al cambiar el tamaño) ---------- */
function medir() {
  fijarU();
  gate.setAttribute("viewBox", `0 0 ${vw} ${vh}`); gateLogo.setAttribute("viewBox", `0 0 ${vw} ${vh}`);
  S.s0 = vw * (vw > 900 ? .62 : .84) / LW;
  S.s1 = Math.max(vw * 1.12 / PUERTA.w, vh * 1.12 / PUERTA.h);
  S.o0 = { x: vw / 2 - LW * S.s0 / 2, y: vh / 2 - LH * S.s0 / 2 - vh * .02 };
  lema.style.top = (S.o0.y + LH * S.s0 + vh * .05) + "px";
  S.fl = flots.map(e => ({ e, z: +e.dataset.z, cx: (e.offsetLeft + e.offsetWidth / 2) / vw - .5, cy: (e.offsetTop + e.offsetHeight / 2) / vh - .5 }));
  lcs.forEach(l => { l._L = l.getTotalLength(); l.style.strokeDasharray = l._L; });
  S.track = Math.max(0, pista.scrollWidth - vw);
  const gh = (vh + S.track * 1.1) + "px"; if (galPin.style.height !== gh) galPin.style.height = gh;
  S.figL = figs.map(f => f.offsetLeft);
  medirEco();
  mods.forEach(m => { m.t = top(m.el); m.h = m.el.offsetHeight; m.last = NaN; });
  S.pars = $$(".par").map(e => { const b = e.parentElement; return { e, t: top(b), h: b.offsetHeight, k: +e.dataset.par, v: NaN }; });
  S.caps = capitulos.map(c => top(c));
  armarParadas();
  navK = -2;
  pintar();
}

function pintar() {
  pintar.raf = 0;
  const y = Y;
  /* navegación */
  let k = -1; S.caps.forEach((t, i) => { if (y + vh * .5 >= t) k = i; });
  if (k !== navK) { navK = k; navLinks.forEach((a, i) => { a.classList.toggle("act", i === k); a.classList.toggle("ok", i < k); }); nav.classList.toggle("on", k >= 0); }
  barra.style.transform = `scaleX(${(y / Math.max(1, raiz.scrollHeight - vh)).toFixed(4)})`;
  /* cada sección solo trabaja mientras está cerca de la pantalla */
  for (const m of mods) {
    const yy = Math.min(Math.max(y, m.t - vh), m.t + m.h);
    if (yy !== m.last) { m.last = yy; m.fn(yy); }
  }
  parallax(y);
}

/* ---------- paradas para presentar con el teclado (flechas, espacio) ---------- */
let paradas = [];
function armarParadas() {
  paradas = [];
  $$("main > section[data-stops]").forEach(s => {
    const el = $(":scope > .pin", s) || s, t = top(el), r = Math.max(0, el.offsetHeight - vh), pin = !!$(":scope > .fijo", el);
    s.dataset.stops.split(",").forEach(f => paradas.push(Math.round(pin ? t + (+f) * r : t)));
  });
  if (ctx.classList.contains("con-video")) { paradas.push(Math.round(top(ctx))); if (ctx.offsetHeight > vh * 1.05) paradas.push(Math.round(top(ctx) + ctx.offsetHeight - vh)); }
  else $$("#contexto .paso").forEach(p => paradas.push(Math.round(top(p) + p.offsetHeight / 2 - vh / 2)));
  $$("[data-stop]").forEach(e => paradas.push(Math.round(top(e) - vh * .1)));
  paradas = [...new Set(paradas)].sort((a, b) => a - b).filter((v, i, a) => i === 0 || v - a[i - 1] > 40);
}
let anim = 0;
function irA(dest, dur) {
  cancelAnimationFrame(anim);
  const max = raiz.scrollHeight - vh; dest = Math.max(0, Math.min(max, dest));
  const o = scrollY, d = dest - o, t0 = performance.now(); dur = dur || Math.min(1800, 700 + Math.abs(d) * .35);
  if (RM) { scrollTo(0, dest); return; }
  const f = now => { const k = U01((now - t0) / dur); scrollTo(0, o + d * ioc(k)); Y = scrollY; pintar(); anim = k < 1 ? requestAnimationFrame(f) : 0; };
  anim = requestAnimationFrame(f);
}
addEventListener("keydown", e => {
  if (visAbierto) {
    if (e.key === "Escape") { e.preventDefault(); cerrarVis(); }
    else if (e.key === "Tab") {
      const f = $$("button,a[href]", vis).filter(el => el.offsetParent !== null); if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
    return;
  }
  if (detAbierto) {
    if (e.key === "Escape") { e.preventDefault(); cerrarDet(); }
    else if (e.key === "Tab") {
      const f = $$("button,a[href]", det).filter(el => el.offsetParent !== null || el === document.activeElement); if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
    return;
  }
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest("input,textarea,select")) return;
  const y = scrollY, k = e.key;
  if (["ArrowDown", "ArrowRight", "PageDown", " "].includes(k)) { e.preventDefault(); const n = paradas.find(p => p > y + 8); irA(n === undefined ? 1e9 : n); }
  else if (["ArrowUp", "ArrowLeft", "PageUp"].includes(k)) { e.preventDefault(); const n = [...paradas].reverse().find(p => p < y - 8); irA(n === undefined ? 0 : n); }
  else if (k === "Home") { e.preventDefault(); irA(0); }
  else if (k === "End") { e.preventDefault(); irA(1e9); }
  else if (k === "f" || k === "F") { try { if (!document.fullscreenElement) raiz.requestFullscreen && raiz.requestFullscreen().catch(() => {}); else document.exitFullscreen(); } catch (err) {} }
});
$$('a[href^="#"]:not([data-ir])').forEach(a => a.addEventListener("click", e => {
  const t = document.getElementById(a.getAttribute("href").slice(1)); if (!t) return;
  e.preventDefault(); irA(top(t));
}));

/* scroll suavizado (solo con mouse). El suavizado depende del tiempo, no de los fotogramas */
if (FINE && !RM) {
  let dest = scrollY, act = dest, ult = dest, raf = 0, tPrev = 0;
  const paso = now => {
    raf = 0;
    const dt = Math.min(50, tPrev ? now - tPrev : 16.7); tPrev = now;
    if (Math.abs(scrollY - ult) > 2) { dest = act = ult = scrollY; tPrev = 0; return; }
    act += (dest - act) * (1 - Math.pow(.9, dt / 16.67)); if (Math.abs(dest - act) < .4) act = dest;
    scrollTo(0, act); ult = scrollY; Y = ult; pintar();
    if (act !== dest) raf = requestAnimationFrame(paso); else tPrev = 0;
  };
  addEventListener("wheel", e => {
    if (detAbierto || visAbierto || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault(); cancelAnimationFrame(anim); anim = 0;
    if (!raf) dest = act = ult = scrollY;
    const d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * vh : e.deltaY;
    dest = Math.max(0, Math.min(raiz.scrollHeight - vh, dest + d));
    if (!raf) raf = requestAnimationFrame(paso);
  }, { passive: false });
  addEventListener("pointerdown", () => { cancelAnimationFrame(anim); anim = 0; }, true);
}

addEventListener("scroll", () => { Y = scrollY; pedir(); }, { passive: true });

/* remedir: una sola vez por fotograma, solo si cambió el ancho o la altura de la página
   (antes se remedía todo con cada imagen que terminaba de cargar) */
let rz = 0, lastW = innerWidth, lastH = 0;
const remedir = () => { if (!rz) rz = requestAnimationFrame(() => { rz = 0; Y = scrollY; medir(); }); };
addEventListener("resize", () => { if (!FINE && innerWidth === lastW) return; lastW = innerWidth; remedir(); });
addEventListener("load", remedir);
if (document.fonts) document.fonts.ready.then(remedir);
if ("ResizeObserver" in window) new ResizeObserver(() => { const h = document.body.offsetHeight; if (Math.abs(h - lastH) > 1) { lastH = h; remedir(); } }).observe(document.body);
try { history.scrollRestoration = "manual"; } catch (e) {}
/* se abre siempre en la portada: si el navegador, el visor o un enlace con # intentan dejarla en otra posición, se corrige hasta que la persona toque algo */
if (location.hash) { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} }
let tocado = false;
["wheel", "touchstart", "pointerdown", "keydown"].forEach(ev => addEventListener(ev, () => { tocado = true; }, { passive: true, once: true, capture: true }));
const aLaPortada = () => { if (!tocado && scrollY > 0) { scrollTo(0, 0); Y = 0; pedir(); } };
addEventListener("pageshow", aLaPortada);
addEventListener("load", () => { aLaPortada(); setTimeout(aLaPortada, 300); setTimeout(aLaPortada, 1200); });
if (document.fonts) document.fonts.ready.then(aLaPortada);
scrollTo(0, 0);
medir();
})();
