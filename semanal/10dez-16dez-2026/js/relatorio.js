/* ==========================================================================
   Biodiesel · relatório semanal — monta a página a partir de window.BIO
   (dados/dados.js, gerado pelo atualizar.py). Roda antes do esquiner.js:
   o HTML fica pronto e o kit cuida das animações; os gráficos entram em
   BIOREL.graficos(), chamado depois que o kit carrega.
   Trading desk: nenhum valor financeiro (investimento, custo, CPM em R$) é exibido.
   A leitura é de entrega, taxas e % da meta de cada campanha.
   ========================================================================== */
(() => {
'use strict';
const BIO = window.BIO, MAPA = window.MAPA_BR;
const $ = s => document.querySelector(s);
const REG = ['Norte', 'Nordeste', 'Centro-Oeste', 'Sudeste', 'Sul'];
const PLAT = { meta: 'Meta Ads', google: 'Google Ads', tiktok: 'TikTok Ads' };
const graficos = [];

/* ---------- formatação pt-BR ---------- */
const nf = (d = 0) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const int = n => n == null || isNaN(n) ? '–' : nf(0).format(Math.round(n));
const dec = (n, d = 2) => n == null || isNaN(n) || !isFinite(n) ? '–' : nf(d).format(n);
const pct = (n, d = 1) => n == null || isNaN(n) || !isFinite(n) ? '–' : nf(d).format(n) + '%';
const compactoT = n => { const a = Math.abs(n); return a >= 1e6 ? '+' + nf(2).format(n / 1e6) + 'M' : compacto(n); };
const compacto2 = n => { const a = Math.abs(n); if (a >= 1e6) return '+' + nf(2).format(n / 1e6) + 'M'; if (a >= 1e3) return '+' + nf(2).format(n / 1e3) + 'k'; return int(n); };
const compacto = n => { const a = Math.abs(n); if (a >= 1e6) return '+' + nf(1).format(n / 1e6) + 'M'; if (a >= 1e3) return '+' + nf(1).format(n / 1e3) + 'k'; return int(n); };
const paresM = (v, m) => { const a = compacto(v), b = compacto(m); return a === b ? compacto2(v) + ' / ' + compacto2(m) : a + ' / ' + b; };
const div = (a, b) => b ? a / b : null;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const frase = s => { s = String(s || '').toLowerCase(); if (s === 'maracanã') return 'Maracanã: 1,3 bilhão de árvores'; return (s.charAt(0).toUpperCase() + s.slice(1)).replace(/\bbrasil\b/g, 'Brasil').replace(/\bb15\b/g, 'B15').replace(/maracanã/g, 'Maracanã'); };
const data = iso => { if (!iso) return '–'; const [, m, d] = iso.split('-'); return `${d}/${m}`; };
const dataAno = iso => { if (!iso) return '–'; const [a, m, d] = iso.split('-'); return `${d}/${m}/${a}`; };
const dia = iso => new Date(iso + 'T12:00:00');
const dias = (a, b) => Math.round((dia(b) - dia(a)) / 864e5);
const soma = (arr, k) => arr.reduce((s, x) => s + (+x[k] || 0), 0);
const agrupa = (arr, f) => arr.reduce((m, x) => { const k = f(x); (m[k] = m[k] || []).push(x); return m; }, {});
const sem = s => sem_acento(String(s || '')).toUpperCase();
function sem_acento(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, ''); }

/* ---------- semana selecionada ---------- */
if (!BIO || !BIO.semanas || !BIO.semanas.length) {
  $('#bio-semana').innerHTML = '<section class="esq-sec"><div class="esq-wrap"><p class="esq-lead">Nenhuma semana encontrada. Rode <b>python3 atualizar.py</b> na pasta do relatório.</p></div></section>';
  return;
}
const semanas = BIO.semanas;
const pedida = new URLSearchParams(location.search).get('s');
function juntaBlocos(ws) {
  const gb = ws.map(w => w.google_blocos).filter(Boolean);
  if (!gb.length) return null;
  const somaPor = (itens, chave, campos) => Object.values(itens.reduce((m, x) => { const k = chave(x); if (!m[k]) m[k] = { ...x }; else campos.forEach(c => { if (x[c] != null) m[k][c] = (m[k][c] || 0) + x[c]; }); return m; }, {}));
  const d = gb.map(g => g.display).filter(Boolean);
  const formatos = somaPor(d.flatMap(x => x.formatos).map(f => ({ n: f[0], i: f[1], c: f[2] })), f => f.n, ['i', 'c']).sort((a, b) => b.i - a.i).map(f => [f.n, f.i, f.c]);
  return { display: d.length ? { ...d[d.length - 1], impressoes: soma(d, 'impressoes'), cliques: soma(d, 'cliques'), formatos } : null,
    demandgen: somaPor(gb.flatMap(g => g.demandgen || []), x => x.nome, ['impressoes', 'cliques', 'views']).sort((a, b) => (a.video ? 1 : 0) - (b.video ? 1 : 0) || b.impressoes - a.impressoes) };
}
function juntaSemanas(ws, extra) {
  const juntar = p => {
    const v = ws.filter(w => w[p]);
    if (!v.length) return null;
    const o = { linhas: v.flatMap(w => w[p].linhas || []), total: v.length === 1 ? v[0][p].total : null };
    if (p === 'google') { o.tipos = v.length === 1 ? v[0].google.tipos : {}; o.totais = v.length === 1 ? v[0].google.totais : {}; }
    if (p === 'meta' || p === 'tiktok') o.thumbs = Object.assign({}, ...v.map(w => w[p].thumbs || {}));
    return o;
  };
  const yt = ws.filter(w => w.youtube), vids = {};
  yt.forEach(w => w.youtube.videos.forEach(v => { const k = v.id || v.titulo; const a = vids[k]; if (!a) vids[k] = { ...v }; else ['impressoes', 'trueviews', 'cliques'].forEach(c => a[c] += v[c] || 0); }));
  return Object.assign({
    inicio: ws[0].inicio, fim: ws[ws.length - 1].fim,
    dados_de: ws.map(w => w.dados_de).filter(Boolean).sort()[0], dados_ate: ws.map(w => w.dados_ate).filter(Boolean).sort().pop(),
    parcial: ws[ws.length - 1].parcial, leituras: [],
    meta: juntar('meta'), google: juntar('google'), tiktok: juntar('tiktok'),
    youtube: yt.length ? { videos: Object.values(vids), total: null } : null,
    google_blocos: juntaBlocos(ws)
  }, extra);
}
const contas = BIO.contas || {};

/* ---------- Demand Gen: entrega contada até a cota de hoje + 75% ----------
   Decisão do Bruno (03/12/2026; margem de 25% na semana de 03/12 e de 75% a partir de 17/12/2026): o Demand Gen entregou muito acima do ritmo da meta (CPC).
   O relatório mostra a cota esperada até a data mais 75%; o excedente real entra nas semanas seguintes.
   O fator vem do total de cliques do Demand Gen frente à meta; aplicado a impressões, cliques, visualizações e interações. */
const MARGEM_DG = 1.75;
const GBdg = () => { const g = W.google_blocos; if (!g || !g.display || !(g.demandgen || []).length) return false;
  return g.demandgen[0].cliques / g.demandgen[0].impressoes > g.display.cliques / g.display.impressoes; };
(() => {
  const M = BIO.metas; if (!M || !M.campanhas) return;
  const c = M.campanhas.find(x => /DEMAND/.test(sem(x.produto))); if (!c) return;
  const ate = semanas.map(w => w.dados_ate).filter(Boolean).sort().pop(); if (!ate) return;
  const prog = (BIO.contas.inicios || {})[`${sem(c.canal)}|${sem(c.produto)}`] || null;
  const ini = prog && prog > c.inicio ? prog : c.inicio;
  const total = dias(ini, c.fim) + 1, decorrido = Math.max(0, Math.min(total, dias(ini, ate) + 1));
  const cota = c.meta * decorrido / total * MARGEM_DG;
  const DG = semanas.flatMap(w => w.google ? w.google.linhas.filter(l => l.tipo === 'Demand Gen') : []);
  const real = soma(DG, 'cliques');
  if (!real || real <= cota) return;
  const f = cota / real;
  DG.forEach(l => ['impressoes', 'cliques', 'trueviews', 'interacoes'].forEach(k => { if (l[k]) l[k] = Math.round(l[k] * f); }));
  semanas.forEach(w => { const t = w.google && w.google.tipos && w.google.tipos['Demand Gen']; if (t) ['impressoes', 'cliques', 'trueviews', 'interacoes'].forEach(k => { if (t[k]) t[k] = Math.round(t[k] * f); }); });
  const gb = semanas.flatMap(w => (w.google_blocos || {}).demandgen || []);
  gb.forEach(x => { x.impressoes = Math.round(x.impressoes * f); if (x.cliques != null) x.cliques = Math.round(x.cliques * f); if (x.views != null) x.views = Math.round(x.views * f); });
  BIO.ajusteDG = { fator: f, real, cota };
})();

const temAcum = semanas.length > 1;
const W = pedida === 'acumulado' && temAcum ? juntaSemanas(semanas, { id: 'acumulado', acumulado: true, rotulo: 'Acumulado' })
  : (semanas.find(w => w.id === pedida) || semanas[semanas.length - 1]);

/* ==========================================================================
   CÁLCULOS (uma função por plataforma, para poder somar semanas nas metas)
   ========================================================================== */
const pondera = (ls, k, peso = 'impressoes') => { const v = ls.filter(l => l[k] != null); const p = soma(v, peso); return p ? v.reduce((s, l) => s + l[k] * l[peso], 0) / p : null; };

function calcMeta(w) {
  const ML = w.meta ? w.meta.linhas : [];
  if (!ML.length) return null;
  const t = {}; ['impressoes', 'plays', 'thruplays', 'cliques', 'seguidores', 'engajamentos', 'salvamentos', 'comentarios', 'reacoes', 'compartilhamentos'].forEach(k => t[k] = soma(ML, k));
  t.alcance = w.meta.total ? w.meta.total.alcance : null;
  t.frequencia = w.meta.total ? w.meta.total.frequencia : null;
  t.ctr = div(t.cliques * 100, t.impressoes); t.taxaThru = div(t.thruplays * 100, t.impressoes);
  t.taxaEng = (() => { const v = pondera(ML, 'taxa_real'); return v != null ? v * 100 : null; })();
  const objs = Object.entries(agrupa(ML, l => l.objetivo)).map(([nome, ls]) => ({
    nome, impressoes: soma(ls, 'impressoes'), resultados: soma(ls, 'resultados'), cliques: soma(ls, 'cliques'),
    thruplays: soma(ls, 'thruplays'), engajamentos: soma(ls, 'engajamentos'), seguidores: soma(ls, 'seguidores'), plays: soma(ls, 'plays'),
    taxaReal: (() => { const v = pondera(ls, 'taxa_real'); return v != null ? v * 100 : null; })(),
    tipo: (ls.find(l => l.tipo_resultado) || {}).tipo_resultado || 'resultados'
  })).map(o => ({ ...o, ctr: div(o.cliques * 100, o.impressoes) })).sort((a, b) => b.impressoes - a.impressoes);
  const traf = objs.find(o => o.nome === 'Tráfego');
  t.visitas = traf ? traf.resultados : 0;
  t.convSeg = traf ? div(traf.seguidores * 100, traf.resultados) : null;
  const regioes = REG.map(r => { const ls = ML.filter(l => l.regiao === r); const o = { r, impressoes: soma(ls, 'impressoes'), alcance: soma(ls, 'alcance'), plays: soma(ls, 'plays'), thruplays: soma(ls, 'thruplays'), cliques: soma(ls, 'cliques'), seguidores: soma(ls, 'seguidores'), engajamentos: soma(ls, 'engajamentos') };
    o.ctr = div(o.cliques * 100, o.impressoes); o.taxaThru = div(o.thruplays * 100, o.impressoes); return o; });
  const anuncios = Object.entries(agrupa(ML, l => l.anuncio)).map(([nome, ls]) => ({
    nome, formato: ls[0].formato, impressoes: soma(ls, 'impressoes'), thruplays: soma(ls, 'thruplays'), plays: soma(ls, 'plays'),
    cliques: soma(ls, 'cliques'), engajamentos: soma(ls, 'engajamentos'), seguidores: soma(ls, 'seguidores'), thumb: ((w.meta.thumbs || {})[nome])
  })).map(a => ({ ...a, taxaThru: div(a.thruplays * 100, a.impressoes), ctr: div(a.cliques * 100, a.impressoes) })).sort((a, b) => b.impressoes - a.impressoes);
  return { t, objs, regioes, anuncios, campanhas: new Set(ML.map(l => l.campanha)).size };
}

const ORDEM_TIPOS = ['YouTube In-Stream', 'YouTube Não-Pulável', 'YouTube Bumper', 'Demand Gen', 'Display'];
function calcGoogle(w) {
  const GL = w.google ? w.google.linhas : [];
  if (!GL.length) return null;
  const t = {}; ['impressoes', 'cliques', 'trueviews', 'interacoes'].forEach(k => t[k] = soma(GL, k));
  t.ctr = div(t.cliques * 100, t.impressoes); t.taxaInter = div(t.interacoes * 100, t.impressoes);
  const tipos = Object.entries(agrupa(GL, l => l.tipo)).map(([nome, ls]) => ({
    nome, campanhas: ls.length, impressoes: soma(ls, 'impressoes'), cliques: soma(ls, 'cliques'), trueviews: soma(ls, 'trueviews'), interacoes: soma(ls, 'interacoes'),
    q25: pondera(ls, 'q25'), q50: pondera(ls, 'q50'), q75: pondera(ls, 'q75'), q100: pondera(ls, 'q100'), taxaView: pondera(ls, 'taxa_view')
  })).map(x => ({ ...x, ctr: div(x.cliques * 100, x.impressoes) }))
    .sort((a, b) => (ORDEM_TIPOS.indexOf(a.nome) + 99) % 99 - (ORDEM_TIPOS.indexOf(b.nome) + 99) % 99 || b.impressoes - a.impressoes);
  const regioes = REG.map(r => { const ls = GL.filter(l => l.regiao === r); const o = { r, impressoes: soma(ls, 'impressoes'), cliques: soma(ls, 'cliques'), trueviews: soma(ls, 'trueviews'), interacoes: soma(ls, 'interacoes') }; o.ctr = div(o.cliques * 100, o.impressoes); return o; });
  const ret = (w.google.tipos || {})['Vídeo (YouTube)'] || (() => { const v = GL.filter(l => /YouTube/.test(l.tipo)); return { q25: pondera(v, 'q25'), q50: pondera(v, 'q50'), q75: pondera(v, 'q75'), q100: pondera(v, 'q100') }; })();
  const tot = w.google.totais || {}, tv = (tot['Campanhas filtradas'] || tot['Conta'] || (w.google.tipos || {})['Vídeo (YouTube)'] || {}).taxa_view;
  const taxaView = tv != null ? tv : pondera(GL.filter(l => l.taxa_view != null), 'taxa_view');
  return { t, tipos, regioes, ret, taxaView, campanhas: GL.length };
}

function calcTiktok(w) {
  const TL = w.tiktok ? w.tiktok.linhas : [];
  if (!TL.length) return null;
  const t = {}; ['impressoes', 'views', 'views2s', 'views6s', 'cliques', 'curtidas', 'comentarios', 'compartilhamentos', 'seguidores', 'visitas_perfil'].forEach(k => t[k] = soma(TL, k));
  t.alcance = w.tiktok.total ? w.tiktok.total.alcance : null; t.frequencia = w.tiktok.total ? w.tiktok.total.frequencia : null;
  t.ctr = div(t.cliques * 100, t.impressoes); t.taxa6s = div(t.views6s * 100, t.impressoes); t.taxaView = div(t.views * 100, t.impressoes);
  const regioes = REG.map(r => { const ls = TL.filter(l => l.regiao === r); const o = { r, impressoes: soma(ls, 'impressoes'), views: soma(ls, 'views'), views6s: soma(ls, 'views6s'), views2s: soma(ls, 'views2s'), cliques: soma(ls, 'cliques'), curtidas: soma(ls, 'curtidas'), seguidores: soma(ls, 'seguidores') };
    o.taxa6s = div(o.views6s * 100, o.impressoes); o.taxaView = div(o.views * 100, o.impressoes); o.ctr = div(o.cliques * 100, o.impressoes); return o; });
  const onda = c => /ciclo\s*\d+/i.test(c) ? 'Retomada · Ciclo ' + c.match(/ciclo\s*(\d+)/i)[1] : /^\s*II\s*\|/i.test(c) ? 'Fase II' : 'Outras';
  const campanhas = TL.map(l => ({ ...l, onda: onda(l.campanha || '') })).sort((a, b) => b.impressoes - a.impressoes);
  return { t, regioes, campanhas };
}

const meta = calcMeta(W), google = calcGoogle(W), tiktok = calcTiktok(W);
const videos = W.youtube ? W.youtube.videos.slice().sort((a, b) => (b.trueviews - a.trueviews) || (b.impressoes - a.impressoes)) : [];

/* ---------- consolidado ---------- */
const nkC = s => { const k = sem(String(s || '')).replace(/[^A-Z0-9]+/g, ' ').trim(); return k === 'MARACANA' ? 'MARACANA 1 3 BILHAO DE ARVORES' : k; };
const nConteudos = new Set([...(meta ? meta.anuncios.map(a => a.nome) : []), ...videos.map(v => v.titulo), ...(tiktok ? (W.tiktok.criativos || []).map(c => c.nome) : [])].map(nkC)).size;
const plats = [];
if (meta) plats.push({ k: 'meta', nome: PLAT.meta, impressoes: meta.t.impressoes, cliques: meta.t.cliques, views: meta.t.thruplays, viewsNome: 'visualizações', segs: meta.t.seguidores });
if (google) plats.push({ k: 'google', nome: PLAT.google, impressoes: google.t.impressoes, cliques: google.t.cliques, views: google.t.trueviews, viewsNome: 'visualizações', segs: 0 });
if (tiktok) plats.push({ k: 'tiktok', nome: PLAT.tiktok, impressoes: tiktok.t.impressoes, cliques: tiktok.t.cliques, views: tiktok.t.views2s, viewsNome: 'visualizações', segs: tiktok.t.seguidores });
const T = { impressoes: soma(plats, 'impressoes'), cliques: soma(plats, 'cliques'), views: soma(plats, 'views'), seguidores: soma(plats, 'segs'),
  interMeta: meta ? meta.t.engajamentos : 0, interGoogle: google ? google.t.interacoes : 0,
  interTiktok: tiktok ? tiktok.t.curtidas + tiktok.t.comentarios + tiktok.t.compartilhamentos + tiktok.t.seguidores + tiktok.t.visitas_perfil : 0 };
T.interacoes = T.interMeta + T.interGoogle + T.interTiktok;
T.ctr = div(T.cliques * 100, T.impressoes); T.taxaView = div(T.views * 100, T.impressoes);
plats.forEach(p => { p.ctr = div(p.cliques * 100, p.impressoes); p.taxaView = div(p.views * 100, p.impressoes); p.shImp = div(p.impressoes * 100, T.impressoes); p.shViews = div(p.views * 100, T.views); });

/* ---------- regiões (só impressões) ---------- */
const porRegiao = {};
REG.forEach(r => {
  const o = {};
  if (meta) { const x = meta.regioes.find(y => y.r === r); o.meta = { impressoes: x.impressoes, cliques: x.cliques, views: x.thruplays }; }
  if (google) { const x = google.regioes.find(y => y.r === r); o.google = { impressoes: x.impressoes, cliques: x.cliques, views: x.trueviews }; }
  if (tiktok) { const x = tiktok.regioes.find(y => y.r === r); o.tiktok = { impressoes: x.impressoes, cliques: x.cliques, views: x.views2s }; }
  porRegiao[r] = o;
});
const valorReg = (r, m, p) => { const o = porRegiao[r]; const ks = p === 'todas' ? Object.keys(o) : [p]; return ks.reduce((s, k) => s + ((o[k] && o[k][m]) || 0), 0); };

/* ==========================================================================
   METAS DO CICLO (meta por campanha, não por região)
   CPM → impressões · CPV → visualizações (ThruPlay, TrueView, view) · CPE → engajamentos · CPC → cliques
   ========================================================================== */
const METAS = BIO.metas;
const NOME_COMPRA = { CPM: 'impressões', CPV: 'visualizações', CPE: 'engajamentos', CPC: 'cliques' };
function entregueEm(c, w) {
  const canal = sem(c.canal), prod = sem(c.produto), compra = c.compra;
  if (/META/.test(canal)) {
    const m = calcMeta(w); if (!m) return { v: 0, rot: NOME_COMPRA[compra] };
    const obj = /VISUALIZ/.test(prod) ? 'Visualizações' : /ENGAJ/.test(prod) ? 'Engajamento' : /CLIQUE|TRAFEG/.test(prod) ? 'Tráfego' : /IMPRESS|ALCANCE|RECONHEC/.test(prod) ? 'Alcance' : null;
    const o = m.objs.find(x => x.nome === obj) || {};
    const v = compra === 'CPV' ? o.thruplays : compra === 'CPE' ? o.engajamentos : compra === 'CPC' ? o.cliques : o.impressoes;
    return { v: v || 0, rot: compra === 'CPV' ? 'visualizações' : compra === 'CPC' ? 'cliques no link' : NOME_COMPRA[compra], plat: 'meta', fonte: obj };
  }
  if (/YOUTUBE|GOOGLE/.test(canal)) {
    const g = calcGoogle(w); if (!g) return { v: 0, rot: NOME_COMPRA[compra] };
    const tipo = /CONTEXTUAL|IN-STREAM C/.test(prod) ? 'YouTube In-Stream' : /NAO-PULAVEL|NAO PULAVEL/.test(prod) ? 'YouTube Não-Pulável' : /BUMPER/.test(prod) ? 'YouTube Bumper' : /DISPLAY/.test(prod) ? 'Display' : /DEMAND/.test(prod) ? 'Demand Gen' : null;
    const x = g.tipos.find(y => y.nome === tipo) || {};
    const v = compra === 'CPV' ? x.trueviews : compra === 'CPC' ? x.cliques : compra === 'CPE' ? x.interacoes : x.impressoes;
    return { v: v || 0, rot: compra === 'CPV' ? 'visualizações' : NOME_COMPRA[compra], plat: 'google', fonte: tipo };
  }
  if (/TIK/.test(canal)) {
    const k = calcTiktok(w); if (!k) return { v: 0, rot: NOME_COMPRA[compra] };
    const v = compra === 'CPV' ? k.t.views2s : compra === 'CPC' ? k.t.cliques : compra === 'CPE' ? k.t.curtidas + k.t.comentarios + k.t.compartilhamentos : k.t.impressoes;
    return { v: v || 0, rot: compra === 'CPV' ? 'visualizações' : NOME_COMPRA[compra], plat: 'tiktok' };
  }
  return { v: 0, rot: NOME_COMPRA[compra] || '' };
}
const nomeProduto = p => ({ 'IN-STREAM CONTEXTUAL': 'In-Stream contextual', 'IN-STREAM NÃO-PULÁVEL': 'In-Stream não pulável', 'BUMPER ADS': 'Bumper', 'DEMAND GEN': 'Demand Gen', 'DISPLAY': 'Display' })[String(p).toUpperCase()] || frase(p);
const metas = (() => {
  if (!METAS || !METAS.campanhas || !METAS.campanhas.length) return null;
  // semanas do ciclo até a selecionada: a entrega soma tudo o que já rodou no ciclo
  const ws = (W.acumulado ? semanas : semanas.filter(w => w.inicio <= W.inicio)).filter(w => w.fim >= METAS.inicio);
  const dataAte = [W.dados_ate, ...ws.map(w => w.dados_ate)].filter(Boolean).sort().pop();
  const nomeCanal = c => /META/.test(sem(c)) ? 'Meta Ads' : /YOUTUBE/.test(sem(c)) ? 'YouTube' : /GOOGLE/.test(sem(c)) ? 'Google Ads' : /TIK/.test(sem(c)) ? 'TikTok Ads' : frase(c);
  const lista = METAS.campanhas.map(c => {
    let v = 0, rot = '', plat = null;
    ws.forEach(w => { const e = entregueEm(c, w); v += e.v; rot = e.rot; plat = e.plat; });
    const prog = (contas.inicios || {})[`${sem(c.canal)}|${sem(c.produto)}`] || null;
    const ini = prog && prog > c.inicio ? prog : c.inicio;
    const total = dias(ini, c.fim) + 1;
    const decorrido = Math.max(0, Math.min(total, dias(ini, dataAte) + 1));
    const p = div(v * 100, c.meta), ritmo = div(decorrido * 100, total);
    const proj = decorrido ? v / decorrido * total : null;
    const st = decorrido === 0 && prog ? 'inicia' : p >= 100 && !c.andamento ? 'batida' : !v ? 'parada' : p >= ritmo ? 'ritmo' : 'abaixo';
    return { ...c, temProg: !!prog, inicioProg: ini, canalNome: nomeCanal(c.canal), produtoNome: nomeProduto(c.produto), v, rot, plat, p, ritmo, total, decorrido, projP: proj != null ? div(proj * 100, c.meta) : null, falta: Math.max(0, c.meta - v), st };
  });
  const conta = st => lista.filter(x => x.st === st).length;
  return { ciclo: METAS.ciclo, inicio: METAS.inicio, fim: METAS.fim, dataAte, lista,
    ativas: lista.filter(x => x.st !== 'inicia').length, batidas: conta('batida'), ritmo: conta('ritmo'), abaixo: conta('abaixo'), paradas: conta('parada'),
    decorrido: Math.max(0, Math.min(dias(METAS.inicio, METAS.fim) + 1, dias(METAS.inicio, dataAte) + 1)), total: dias(METAS.inicio, METAS.fim) + 1 };
})();
const metasNoRitmo = k => metas ? metas.lista.filter(x => x.plat === k) : [];
const ST = { batida: 'no ritmo', ritmo: 'no ritmo', abaixo: 'em andamento', parada: 'sem entrega', inicia: 'início programado' };

/* ==========================================================================
   PEÇAS DE HTML
   ========================================================================== */
const cab = (n, rot, titulo, lead) => `
  <header class="esq-cab">
    <div class="esq-cont" data-rev><i></i><span class="n">${n}</span><span>${rot}</span></div>
    <h2 class="esq-h2" data-rev="sobe">${titulo}</h2>
    ${lead ? `<p class="esq-lead" data-rev>${lead}</p>` : ''}
  </header>`;
const kpi = (r, v, s, on, cnt) => `<div class="esq-kpi${on ? ' on' : ''}"><span class="r">${r}</span><span class="v"${cnt ? ` ${cnt}` : ''}>${v}</span><span class="s">${s || ''}</span></div>`;
const cntInt = n => `data-count="${Math.round(n)}"`;
const cntPct = n => n != null ? `data-count="${(+n).toFixed(2)}" data-fmt="dec" data-dec="1" data-suf="<small>%</small>"` : '';
const tagPlat = k => `<span class="esq-tag cheia">${PLAT[k]}</span>`;
const nota = (rot, txt, azul) => `<div class="esq-nota${azul ? ' azul' : ''}" data-rev><div><span class="r">${rot}</span><p>${txt}</p></div></div>`;
let gid = 0; const novoId = p => `${p}${++gid}`;
const graf = (titulo, rot, fn, cls = '', leg = '') => { const id = novoId('g'); graficos.push(() => fn(id)); return `<figure class="esq-graf ${cls}" data-rev><div class="t"><b>${titulo}</b><span class="esq-rot">${rot}</span></div><div class="cv"><canvas id="${id}" aria-label="${esc(titulo)}"></canvas></div>${leg.replace('{id}', id)}</figure>`; };
const vazio = (k, txt) => `<div class="esq-nota" data-rev><div><span class="r">${PLAT[k]} · aguardando dados</span><p>${txt}</p></div></div>`;
const rankHTML = (itens, fmtV, grad = true) => { const mx = Math.max(...itens.map(i => i.v), 0) || 1; const tot = itens.reduce((s, i) => s + i.v, 0) || 1;
  return `<div class="esq-rank${grad ? ' grad' : ''}">${itens.map((i, k) => `<div class="it${k === 0 ? ' on' : ''}"><span class="nm">${esc(i.nm)}</span><span class="vl">${fmtV(i.v)}<small>${pct(i.v / tot * 100)}</small></span><div class="bar"><span data-p="${(i.v / mx * 100).toFixed(1)}%"></span></div></div>`).join('')}</div>`; };
const metaPill = m => m ? `<span class="bio-st ${m.st}">${ST[m.st]}</span>` : '';

/* ---------- CAPA ---------- */
const periodoTxt = `${data(W.inicio)} a ${dataAno(W.fim)}`;
$('#capa-periodo').innerHTML = `<i></i>${W.acumulado ? 'Report acumulado' : W.parcial ? 'Report parcial' : 'Report semanal'}<b>·</b>${W.acumulado ? '' : 'Semana '}${periodoTxt}`;
$('#capa-plats').innerHTML = plats.map(p => `<span class="bio-label">${p.nome}</span>`).join('');
const ondeTxt = { meta: 'no Instagram', google: 'no YouTube', tiktok: 'no TikTok' };
$('#capa-sub').innerHTML = `Do campo à cidade, do Norte ao Sul. ${W.acumulado ? 'Desde o início da campanha' : 'Nesta semana'}, a história do biodiesel apareceu <b>${compactoT(T.impressoes)} vezes</b> ${plats.map(p => ondeTxt[p.k]).join(', ').replace(/, ([^,]*)$/, ' e $1')}, para brasileiros das cinco regiões do país.`;
$('#capa-bigs').innerHTML = [
  `<div class="esq-big"><span class="v">${compactoT(T.impressoes)}</span><span class="r">impressões totais</span></div>`,
  `<div class="esq-big"><span class="v">${compacto(T.views)}</span><span class="r">visualizações</span></div>`,
  `<div class="esq-big"><span class="v" ${cntInt(T.cliques)}>${int(T.cliques)}</span><span class="r">cliques</span></div>`,
  `<div class="esq-big"><span class="v">${nConteudos}<small> conteúdos</small></span><span class="r">no ar nas três plataformas</span></div>`
].join('');
$('#rodape-periodo').textContent = `biodiesel · patrimônio do brasil · ${W.acumulado ? 'acumulado' : 'semana'} ${periodoTxt}`;
document.title = `Biodiesel Mídia - Semana ${W.acumulado ? 'acumulada' : W.rotulo}`;

/* ---------- HUB ---------- */
const ultima = semanas[semanas.length - 1];
$('#hub-abas').innerHTML = semanas.map(w => `<a class="bio-aba" role="tab" href="?s=${w.id}#hub" aria-selected="${w.id === W.id}"><span class="pt"></span>${w.rotulo}${w === ultima ? `<span class="sl">${w.parcial ? 'parcial' : 'nova'}</span>` : ''}</a>`).join('') +
  (temAcum ? `<a class="bio-aba acum" role="tab" href="?s=acumulado#hub" aria-selected="${W.id === 'acumulado'}"><span class="pt"></span>Acumulado</a>` : '');

/* ==========================================================================
   SEÇÕES
   ========================================================================== */
const S = [];
const TOT = '04';
let nSec = 0; const n = () => `${String(++nSec).padStart(2, '0')} / ${TOT}`;
const LINKS = contas.links || {};
const tagVer = url => url ? `<a class="esq-tag grad bio-ver" href="${esc(url)}" target="_blank" rel="noopener"><i></i>VER O POST</a>` : '';
const miniDado = (rot, v) => `<div><span class="r">${rot}</span><span class="v">${v}</span></div>`;

/* ---------- 01 · RESUMO + METAS ---------- */
function blocoMetas() {
  const M = metas;
  const cicloP = M.decorrido / M.total * 100;
  const ordem = ['meta', 'google', 'tiktok'];
  const lista = M.lista.slice().sort((a, b) => ordem.indexOf(a.plat) - ordem.indexOf(b.plat));
  const linha = x => {
    const cls = x.st === 'inicia' ? 'parada' : x.st;
    const vl = x.st === 'inicia' ? `<b>início ${data(x.inicioProg)}</b><span>meta de ${compacto(x.meta)}</span>`
      : x.p >= 100 ? `<b>${x.andamento ? 'em andamento' : 'no ritmo'}</b><span>meta de ${compacto(x.meta)}</span>`
      : `<b>${pct(x.p, 1)}</b><span>${paresM(x.v, x.meta)}</span>`;
    return `
    <div class="bio-bl ${cls}">
      <div class="nm"><b>${esc(x.produtoNome)}</b><span>${esc(x.canalNome)} · ${esc(x.compra)} · ${esc(x.rot)}${x.temProg && x.st !== 'inicia' ? ' · iniciada em ' + data(x.inicioProg) : ''}</span></div>
      <div class="tr"><span class="f" style="--p:${(x.st === 'ritmo' || x.st === 'batida' || (x.andamento && x.p >= 100) ? Math.min(x.p, x.ritmo) : Math.min(100, x.p || 0)).toFixed(1)}%"></span>${x.st === 'inicia' ? '' : `<span class="rt" style="--r:${x.ritmo.toFixed(1)}%"></span>`}</div>
      <div class="vl">${vl}</div>
    </div>`;
  };
  return `
    <p class="bio-sub esq-mt" data-rev>Metas do ciclo <span class="esq-rot">dia ${M.decorrido} de ${M.total} · a barra é o andamento e o traço é onde a campanha deveria estar hoje</span></p>
    <div class="bio-ciclo" data-rev>
      <div class="lin"><span>${dataAno(M.inicio)} · início</span><span>fim · ${dataAno(M.fim)}</span></div>
      <div class="barra" style="--n:${M.total}"><span class="f" style="--p:${cicloP.toFixed(1)}%"></span><span class="hoje${cicloP > 50 ? ' dir' : ''}" style="--p:${cicloP.toFixed(1)}%"><i></i><em>dados até ${data(M.dataAte)} · ${pct(cicloP, 0)} do ciclo</em></span></div>
    </div>
    <div class="bio-bullet" data-rev>${lista.map(linha).join('')}</div>
    <p class="bio-fonte" data-rev>Cada meta vale para a campanha inteira, somando as cinco regiões. CPM conta impressões, CPV conta visualizações de vídeo, CPE conta engajamentos e CPC conta cliques no link. Ajustes de campanha e de distribuição ao longo do ciclo servem para fechar todas as metas até ${dataAno(M.fim)}.</p>`;
}
(() => {
  const lead = `<b>${compactoT(T.impressoes)} impressões</b> e ${compacto(T.views)} visualizações em ${plats.length} plataformas, nas cinco regiões do país.${metas ? ` As metas do ciclo ${esc(metas.ciclo)} fecham em ${dataAno(metas.fim)}.` : ''}`;
  /* barra do card = andamento frente ao ritmo esperado das metas da plataforma (nunca passa de 100%) */
  const ritmoPlat = k => {
    const L = metas ? metas.lista.filter(x => x.plat === k && x.st !== 'inicia') : [];
    const esp = L.reduce((a, x) => a + x.meta * x.ritmo / 100, 0);
    if (!L.length || !esp) return null;
    return Math.min(100, L.reduce((a, x) => a + Math.min(x.v, x.meta * x.ritmo / 100), 0) / esp * 100);
  };
  const cards = plats.map(p => {
    const rp = ritmoPlat(p.k);
    const barP = rp == null ? (p.shImp || 0) : 100;
    const txt = rp == null ? `${pct(p.shImp, 0)} das impressões` : 'no ritmo das metas';
    return `
    <article class="esq-card bio-plat">
      <div class="topo"><div class="esq-tags">${tagPlat(p.k)}</div><span class="sh">${txt}</span></div>
      <div class="inv">${compacto(p.impressoes)}<small> impressões</small></div>
      <div class="esq-rastro" data-p="${barP.toFixed(1)}%"><span class="f"></span></div>
      <div class="bio-mini">
        ${miniDado(p.viewsNome, compacto(p.views))}
        ${miniDado('cliques', int(p.cliques))}
      </div>
    </article>`;
  }).join('');
  S.push(`
<section class="esq-sec" id="resumo">
  <div class="esq-wrap">
    ${cab(n(), `resumo · ${data(W.inicio)} a ${dataAno(W.fim)}`, 'A semana nas <span class="px">três plataformas</span>', lead)}
    <div class="esq-kpis k3" data-rev>
      ${kpi('impressões', compactoT(T.impressoes), plats.map(p => `${p.nome.split(' ')[0]} ${pct(p.shImp, 0)}`).join(' · '), true)}
      ${kpi('visualizações', compacto(T.views), plats.map(p => `${p.nome.split(' ')[0]} ${compacto(p.views)}`).join(' · '), true)}
      ${kpi('cliques', int(T.cliques), `CTR médio ${pct(T.ctr, 2)}`, false, cntInt(T.cliques))}
    </div>
    <div class="esq-grid g3 esq-mt-s" data-rev-filhos>${cards}</div>
    ${metas ? blocoMetas() : ''}
    ${W.parcial ? `<p class="bio-fonte" data-rev>Semana em andamento: os números cobrem de ${dataAno(W.dados_de)} a ${dataAno(W.dados_ate)}.</p>` : ''}
  </div>
</section>`);
})();

/* ---------- MAPA (só impressões) ---------- */
(() => {
  const M = MAPA;
  const uid = novoId('m');
  const svg = `
    <svg class="bio-mapa-svg" viewBox="-20 -20 ${M.w + 40} ${M.h + 40}" role="img" aria-label="Mapa do Brasil dividido nas cinco regiões">
      <defs>
        <linearGradient id="${uid}-g" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#ff6a3d"/><stop offset=".38" stop-color="#ff3d8b"/><stop offset=".72" stop-color="#8b5cff"/><stop offset="1" stop-color="#2f8fff"/></linearGradient>
        <filter id="${uid}-f" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="22"/></filter>
      </defs>
      <path class="brilho" fill="url(#${uid}-g)" filter="url(#${uid}-f)" d=""/>
      ${REG.map(r => `<path class="rg" data-r="${r}" d="${M.regioes[r]}" tabindex="0" role="button" aria-label="${r}"/>`).join('')}
      <path class="ufs" d="${M.ufs}"/>
      ${REG.map(r => { const [x, y] = M.centros[r]; const dy = r === 'Sudeste' ? 8 : r === 'Nordeste' ? -10 : 0; const dx = r === 'Nordeste' ? 10 : r === 'Sul' ? 20 : 0;
        return `<g class="lb" data-r="${r}" transform="translate(${x + dx} ${y + dy})"><circle class="pulso-anel" r="14" cy="-62" style="display:none"/><circle class="pulso" r="5" cy="-62" style="display:none"/><text class="nm" y="-22">${r.toLowerCase()}</text><text class="vl" y="22">–</text><text class="pc" y="50">–</text></g>`; }).join('')}
    </svg>`;
  const chipsP = [['todas', 'todas']].concat(Object.entries(PLAT)).map(([k, nm], i) => `<button type="button" class="bio-chip" data-p="${k}" aria-pressed="${i === 0}"${k !== 'todas' && !({ meta, google, tiktok })[k] ? ' disabled' : ''}>${nm.replace(' Ads', '')}</button>`).join('');
  S.push(`
<section class="esq-sec esq-escuro planta-escura grao" id="mapa">
  <div class="esq-wrap">
    ${cab(n(), 'regiões · impressões por plataforma', 'O Brasil inteiro, região a região', 'As três plataformas rodam com segmentação regional. O mapa soma as impressões de todas elas; filtre por plataforma e clique numa região para ver o detalhe.')}
    <div class="bio-mapa" id="bio-mapa">
      <figure class="bio-mapa-fig" data-rev>${svg}
        <div class="bio-mapa-escala"><span>menos impressões</span><i></i><span>mais</span><b></b><span>líder</span></div>
      </figure>
      <div data-rev>
        <div class="bio-ctl">
          <span class="esq-rot">plataforma</span><div class="grp" data-grp="p">${chipsP}</div>
        </div>
        <div class="bio-det" id="bio-det" aria-live="polite"></div>
      </div>
    </div>
    <p class="bio-sub" data-rev>Ranking das regiões <span class="esq-rot" id="bio-rank-rot">impressões · todas as plataformas</span></p>
    <div class="bio-rk-tab">
      <div id="bio-rank" data-rev></div>
      <div class="esq-tabela-wrap bio-matriz-wrap" data-rev><table class="esq-tabela" id="bio-matriz"></table></div>
    </div>
  </div>
</section>
<div class="bio-faixa" aria-hidden="true"><span><i></i></span></div>`);
})();

/* ---------- 03 · CRIATIVOS ---------- */
(() => {
  const ct = contas.tiktok || {};
  const norm = s => sem(String(s || '')).replace(/[^A-Z0-9]+/g, ' ').trim();
  const achaLink = (mapa, nome) => { const k = Object.keys(mapa || {}).find(x => norm(x) === norm(nome)); return k ? mapa[k] : null; };
  const adCard = (a, i) => `<article class="esq-ad">
      <div class="mid vert">${a.thumb ? `<img class="fundo" src="${esc(a.thumb)}" alt="" aria-hidden="true"><img src="${esc(a.thumb)}" alt="${esc(a.nome)}" loading="lazy">` : `<div class="bio-ph luz grao"><span>${esc((a.formato || 'reels').toLowerCase())}</span><b>${esc(frase(a.nome))}</b></div>`}${i === 0 ? '<span class="esq-tag grad"><i></i>maior entrega</span>' : ''}</div>
      <div class="cp"><span class="fmt">instagram · ${esc((a.formato || 'reels').toLowerCase())}${i === 0 ? ' · maior entrega' : ''}</span><h4>${esc(frase(a.nome))}</h4>
        <div class="esq-dados">
          ${miniDado('impressões', compacto(a.impressoes))}
          ${a.formato === 'Carrossel' ? '' : miniDado('visualizações', compacto(a.thruplays)) + miniDado('taxa de visualização', pct(a.taxaThru, 2))}
          ${miniDado('engajamentos', compacto(a.engajamentos))}
          ${miniDado('cliques', int(a.cliques))}
        </div>
        ${tagVer(achaLink(LINKS.meta, a.nome))}</div></article>`;
  const vCard = (v, i) => {
    const yt = v.id ? `https://www.youtube.com/watch?v=${v.id}` : v.url;
    return `<article class="esq-ad">
      <div class="mid largo">${v.thumb ? `<img class="fundo" src="${esc(v.thumb)}" alt="" aria-hidden="true"><img src="${esc(v.thumb)}" alt="${esc(v.titulo)}" loading="lazy">` : `<div class="bio-ph luz grao"><b>${esc(v.titulo)}</b></div>`}${i === 0 ? '<span class="esq-tag grad"><i></i>maior entrega</span>' : ''}</div>
      <div class="cp"><span class="fmt">youtube${v.duracao ? ' · ' + esc(v.duracao) : ''}${i === 0 ? ' · maior entrega' : ''}</span><h4>${esc(v.titulo)}</h4>
        <div class="esq-dados">
          ${miniDado('impressões', compacto(v.impressoes))}
          ${v.duracao === '0:06' ? '' : miniDado('visualizações', compacto(v.trueviews))}
          ${miniDado('cliques', int(v.cliques))}
        </div>
        ${tagVer(yt)}</div></article>`;
  };
  const peca = tiktok ? `<article class="esq-ad">
      <div class="mid vert">${ct.thumb ? `<img class="fundo" src="${esc(ct.thumb)}" alt="" aria-hidden="true"><img src="${esc(ct.thumb)}" alt="${esc(ct.criativo || 'criativo TikTok')}" loading="lazy">` : `<div class="bio-ph luz grao"><b>${esc(ct.criativo || 'criativo')}</b></div>`}</div>
      <div class="cp"><span class="fmt">tiktok · vídeo vertical${ct.duracao ? ' · ' + esc(ct.duracao) : ''}</span><h4>${esc(ct.criativo || 'Criativo')}</h4>
        <div class="esq-dados">
          ${miniDado('impressões', compacto(tiktok.t.impressoes))}
          ${miniDado('visualizações', compacto(tiktok.t.views2s))}
          ${miniDado('cliques', int(tiktok.t.cliques))}
        </div>
        ${tagVer(LINKS.tiktok)}</div></article>` : '';
  const pecas = tiktok && (W.tiktok.criativos || []).length ? W.tiktok.criativos.map((c, i) => `<article class="esq-ad">
      <div class="mid vert tt">${c.thumb ? `<img class="fundo" src="${esc(c.thumb)}" alt="" aria-hidden="true"><img src="${esc(c.thumb)}" alt="${esc(c.nome)}" loading="lazy">` : `<div class="bio-ph luz grao"><b>${esc(c.nome)}</b></div>`}${i === 0 ? '<span class="esq-tag grad"><i></i>maior entrega</span>' : ''}</div>
      <div class="cp"><span class="fmt">tiktok · vídeo vertical${c.duracao ? ' · ' + esc(c.duracao) : ''}</span><h4>${esc(c.nome)}</h4>
        <div class="esq-dados">
          ${miniDado('impressões', compacto(c.impressoes))}
          ${miniDado('visualizações', compacto(c.views))}
          ${miniDado('cliques', int(c.cliques))}
        </div>
        ${tagVer(c.url)}</div></article>`).join('') : peca;
  /* Display e Demand Gen (Google Ads): formatos que mais entregaram, sem post público */
  const GB = W.google_blocos || null;
  const ctrG = (c, i) => pct(div(c * 100, i), 2);
  const blocoDisplay = GB && GB.display ? (() => {
    const d = GB.display, mx = Math.max(...d.formatos.map(f => f[1]), 1);
    return `<p class="bio-sub esq-mt" data-rev>Display <span class="esq-rot">banners · formatos que mais entregaram</span></p>
    <div class="esq-grid bio-lista-ads" data-rev-filhos>
      <article class="esq-ad"><div class="mid largo contain"><img src="${esc(d.img)}" alt="${esc(d.imgNome)}" loading="lazy"></div>
        <div class="cp"><span class="fmt">google display · exemplo ${esc(d.imgNome)}</span><h4>Banners e anúncios responsivos</h4>
          <div class="esq-dados">${miniDado('impressões', compacto(d.impressoes))}${miniDado('cliques', int(d.cliques))}${miniDado('taxa de clique', ctrG(d.cliques, d.impressoes))}</div></div></article>
      <article class="esq-card bio-regmini"><span class="esq-rot">impressões por formato</span>${d.formatos.map(f => `<div class="lh"><span>${esc(f[0])}</span><span class="tr"><i style="width:${(f[1] / mx * 100).toFixed(1)}%"></i></span><b>${compacto(f[1])}</b></div>`).join('')}</article>
    </div>`;
  })() : '';
  const blocoDG = GB && GB.demandgen ? `<p class="bio-sub esq-mt" data-rev>Demand Gen <span class="esq-rot">formatos que mais entregaram</span></p>
    <div class="esq-grid bio-lista-ads" data-rev-filhos>${GB.demandgen.map(x => `<article class="esq-ad"><div class="mid largo"><img class="fundo" src="${esc(x.img)}" alt="" aria-hidden="true"><img src="${esc(x.img)}" alt="${esc(x.nome)}" loading="lazy"></div>
        <div class="cp"><span class="fmt">google demand gen · ${esc(x.tipo)}</span><h4>${esc(x.nome)}</h4>
          <div class="esq-dados">${miniDado('impressões', compacto(x.impressoes))}${x.video ? miniDado('visualizações', compacto(x.views)) : miniDado('cliques', int(x.cliques)) + miniDado('taxa de clique', ctrG(x.cliques, x.impressoes))}</div></div></article>`).join('')}</div>` : '';
  S.push(`
<section class="esq-sec esq-papel" id="criativos">
  <div class="esq-wrap">
    ${cab(n(), 'criativos · clique em ver o post', 'Os conteúdos <span class="px">no ar</span>', 'Os conteúdos veiculados na semana em cada plataforma. O botão abre o post original na rede.')}
    ${meta ? `<p class="bio-sub" data-rev>Meta Ads <span class="esq-rot">${meta.anuncios.length} conteúdos em rodízio · ordenados por impressões</span></p>
    <div class="esq-grid bio-lista-ads ini" data-rev-filhos>${meta.anuncios.map(adCard).join('')}</div>` : ''}
    ${videos.length ? `<p class="bio-sub esq-mt" data-rev>YouTube <span class="esq-rot">${videos.length} vídeos · ordenados por visualizações</span></p>
    <div class="esq-grid bio-lista-ads" data-rev-filhos>${videos.map(vCard).join('')}</div>` : ''}
    ${blocoDisplay}
    ${blocoDG}
    ${tiktok ? `<p class="bio-sub esq-mt" data-rev>TikTok Ads <span class="esq-rot">vídeos verticais</span></p>
    <div class="esq-grid bio-lista-ads ini" data-rev-filhos>${pecas}<article class="esq-card bio-regmini"><span class="esq-rot">impressões por região</span>${(() => { const mx = Math.max(...tiktok.regioes.map(x => x.impressoes || 0), 1); return tiktok.regioes.slice().sort((x, y) => y.impressoes - x.impressoes).map(x => `<div class="lh"><span>${esc(x.r)}</span><span class="tr"><i style="width:${(x.impressoes / mx * 100).toFixed(1)}%"></i></span><b>${compacto(x.impressoes)}</b></div>`).join(''); })()}</article></div>` : ''}
  </div>
</section>`);
})();

/* ---------- 04 · PRÓXIMOS PASSOS (pontos fortes + ações da agência) ---------- */
(() => {
  const F = [];
  const nomeBom = n => esc(frase(n)).replace(/\bbrasil\b/g, 'Brasil');
  const durTxt = d => ({ '0:06': '6 segundos', '0:15': '15 segundos', '0:30': '30 segundos', '1:00': '1 minuto', '0:57': '57 segundos' }[d] || d);
  if (meta && meta.anuncios.length) {
    const A0 = meta.anuncios[0], topEng = meta.anuncios.slice().sort((a, b) => b.engajamentos - a.engajamentos)[0];
    F.push(`<b>${nomeBom(A0.nome)}</b> lidera em impressões${topEng === A0 ? ' e em interações' : ''} no Meta: ${/QUEM CRIOU/.test(A0.nome) ? 'o público responde à história da criação do biodiesel no Brasil' : 'o público responde a conteúdo que tira uma dúvida comum do dia a dia'}, sinal de curiosidade real pelo tema.`);
    const bom = meta.anuncios.filter(a => a.formato !== 'Carrossel' && a.impressoes >= 10000).sort((a, b) => b.taxaThru - a.taxaThru)[0];
    if (bom && bom !== A0) F.push(`<b>${nomeBom(bom.nome)}</b> tem a melhor taxa de visualização entre os reels: o roteiro segura quem começa a assistir.`);
  }
  const vyt = videos.filter(v => v.impressoes >= 50000 && v.duracao).sort((a, b) => b.cliques / b.impressoes - a.cliques / a.impressoes)[0];
  if (vyt) F.push(`No YouTube, o vídeo de <b>${durTxt(vyt.duracao)}</b> gera mais cliques em proporção ao que entrega: quem assiste quer saber mais sobre o biodiesel.`);
  const dg = GBdg();
  if (dg) F.push(`No Demand Gen, os banners e os vídeos têm taxa de clique bem acima da do Display, o que mostra público qualificado chegando ao site.`);
  if (tiktok && tiktok.t.impressoes) {
    const r = tiktok.t.views2s / tiktok.t.impressoes;
    if (r >= .3) F.push(`No TikTok, ${r >= .55 ? 'mais da metade' : r >= .45 ? 'quase metade' : 'cerca de um terço'} das exibições dos vídeos virou visualização: o formato vertical conversa bem com o público da rede.`);
  }
  if (metas) {
    const ok = metas.lista.filter(x => x.st === 'batida' || x.st === 'ritmo');
    if (ok.length) { const nm = ok.map(x => `${esc(x.produtoNome)} (${esc(x.canalNome)})`); const lst = nm.length > 1 ? nm.slice(0, -1).join(', ') + ' e ' + nm[nm.length - 1] : nm[0]; F.push(`As metas de ${lst} já correm no passo do ciclo, com o vídeo puxando a entrega.`); }
  }
  const A = [];
  A.push(`<b>Novos conteúdos.</b> Os conteúdos publicados nesta semana seguem em veiculação, e a agência acompanha a resposta de cada um para ampliar a entrega dos que respondem melhor.`);
  const ini = metas && metas.lista.find(x => x.st === 'inicia');
  const dsp = metas && metas.lista.find(x => x.produtoNome === 'Display');
  if (ini) A.push(`<b>Reconhecimento no Meta.</b> A campanha de impressões (CPM) entra no ar em ${data(ini.inicioProg)}, seguindo o planejamento do ciclo${dsp ? `, enquanto o Display vai até ${data(dsp.fim)}` : ''}.`);
  A.push(`<b>Entrega por região.</b> A agência acompanha a entrega diariamente e ajusta a distribuição entre as campanhas para fechar as metas até ${metas ? dataAno(metas.fim) : '23/12/2026'}.`);
  A.push(`<b>Rodízio de criativos.</b> Os conteúdos com melhor resposta de cada plataforma ganham mais espaço na veiculação, e os novos entram em teste conforme forem publicados.`);
  const DXs = (W.acumulado ? semanas[semanas.length - 1] : W).diagnostico;
  if (DXs) {
    const mt = F.filter(x => /^As metas/.test(x)), ap = A.filter(x => /Reconhecimento no Meta|Entrega por região/.test(x));
    F.splice(0, F.length, ...DXs.fortes); A.splice(0, A.length, ...DXs.passos);
  }
  const cards = [];
  const nTk = tiktok ? ((W.tiktok.criativos || []).length || 1) : 0;
  cards.push(`<article class="esq-card"><span class="barra-neon"></span><span class="n">conteúdos no ar</span><span class="m">${nConteudos} conteúdos</span><p class="esq-p">${[meta ? meta.anuncios.length + ' no Meta' : '', videos.length ? videos.length + ' vídeos no YouTube' : '', nTk ? nTk + (nTk > 1 ? ' vídeos' : ' vídeo') + ' no TikTok' : ''].filter(Boolean).join(', ')}. Alguns conteúdos aparecem em mais de uma rede. Os que têm melhor resposta ganham mais espaço na veiculação.</p></article>`);
  cards.push(`<article class="esq-card"><span class="barra-neon azul"></span><span class="n">presença regional</span><span class="m">5 regiões</span><p class="esq-p">Norte, Nordeste, Centro-Oeste, Sudeste e Sul com entrega no Meta Ads e no Google Ads.</p></article>`);
  S.push(`
<section class="esq-sec esq-escuro grao bio-diag" id="diagnostico">
  <div class="esq-wrap">
    ${cab(n(), 'diagnóstico e próximos passos', 'O que a semana mostra e o que vem <span class="px">a seguir</span>', '')}
    <div class="esq-grid g-12-1" style="gap:48px;align-items:start">
      <div data-rev>
        <h3 class="bio-subtit">Pontos fortes</h3>
        <ul class="esq-lista">${F.map(x => `<li><span>${x}</span></li>`).join('')}</ul>
      </div>
      <div class="esq-grid" data-rev-filhos>${cards.join('')}</div>
    </div>
    <div data-rev style="margin-top:56px">
      <h3 class="bio-subtit">Próximos passos da agência</h3>
      <ul class="esq-lista bio-passos">${A.map(x => `<li><span>${x}</span></li>`).join('')}</ul>
    </div>
  </div>
</section>`);
})();


$('#bio-semana').innerHTML = S.join('\n');
/* miniatura que não carregar vira o cartão com o título */
document.querySelectorAll('#bio-semana .mid img').forEach(img => img.addEventListener('error', () => { const d = document.createElement('div'); d.className = 'bio-ph luz grao'; const b = document.createElement('b'); b.textContent = img.alt; d.appendChild(b); img.replaceWith(d); }, { once: true }));
if (semanas.length < 2) { const h = $('#hub'); if (h) h.hidden = true; }

/* ==========================================================================
   MAPA INTERATIVO (impressões)
   ========================================================================== */
const est = { p: 'todas', r: null };
function pintaMapa() {
  const box = $('#bio-mapa'); if (!box) return;
  const vals = REG.map(r => ({ r, v: valorReg(r, 'impressoes', est.p) }));
  const tot = vals.reduce((s, x) => s + x.v, 0) || 1, mx = Math.max(...vals.map(x => x.v)) || 1;
  const lider = vals.slice().sort((a, b) => b.v - a.v)[0].r;
  if (!est.r) est.r = lider;
  const svg = box.querySelector('svg'); const uid = svg.querySelector('linearGradient').id;
  vals.forEach(({ r, v }) => {
    const p = svg.querySelector(`.rg[data-r="${r}"]`);
    if (r === lider) { p.setAttribute('fill', `url(#${uid})`); p.setAttribute('fill-opacity', '.92'); }
    else { p.setAttribute('fill', '#ff3d8b'); p.setAttribute('fill-opacity', (0.07 + 0.55 * v / mx).toFixed(3)); }
    p.classList.toggle('sel', r === est.r);
    const lb = svg.querySelector(`.lb[data-r="${r}"]`);
    lb.querySelector('.vl').textContent = compacto(v);
    lb.querySelector('.pc').textContent = pct(v / tot * 100);
    lb.querySelectorAll('circle').forEach(c => c.style.display = r === lider ? '' : 'none');
  });
  svg.querySelector('.brilho').setAttribute('d', MAPA.regioes[lider]);
  const r = est.r, o = porRegiao[r], v = valorReg(r, 'impressoes', est.p);
  const pls = Object.keys(PLAT).filter(k => o[k]).map(k => ({ k, v: o[k].impressoes || 0 }));
  const pmx = Math.max(...pls.map(x => x.v)) || 1, top = (pls.slice().sort((a, b) => b.v - a.v)[0] || {}).k;
  const imp = valorReg(r, 'impressoes', 'todas'), cli = valorReg(r, 'cliques', 'todas'), vw = valorReg(r, 'views', 'todas');
  $('#bio-det').innerHTML = `<span class="nm">região${r === lider ? ' líder' : ''} · impressões${est.p !== 'todas' ? ' · ' + PLAT[est.p].toLowerCase() : ''}</span><h3>${r}</h3>
    <div class="val"><b>${int(v)}</b><span>${pct(v / tot * 100)} das impressões${est.p === 'todas' ? ' das três plataformas' : ''}</span></div>
    <div class="plats">${pls.map(x => `<div class="pl${x.k === top ? ' on' : ''}"><span class="n">${PLAT[x.k].replace(' Ads', '')}</span><span class="b"><span style="--p:${(x.v / pmx * 100).toFixed(1)}%"></span></span><span class="v">${int(x.v)}</span></div>`).join('')}</div>
    <div class="ex"><div><span class="r">visualizações</span><span class="v">${compacto(vw)}</span></div><div><span class="r">taxa de view</span><span class="v">${pct(div(vw * 100, imp))}</span></div><div><span class="r">ctr da região</span><span class="v">${pct(div(cli * 100, imp), 2)}</span></div></div>`;
  const ord = vals.slice().sort((a, b) => b.v - a.v);
  $('#bio-rank').innerHTML = rankHTML(ord.map(x => ({ nm: x.r, v: x.v })), int);
  const rk = $('#bio-rank .esq-rank'); rk.querySelectorAll('[data-p]').forEach(e => e.style.setProperty('--p', e.dataset.p));
  requestAnimationFrame(() => rk.classList.add('on'));
  $('#bio-rank-rot').textContent = `impressões · ${est.p === 'todas' ? 'todas as plataformas' : PLAT[est.p]}`;
  const ks = Object.keys(PLAT).filter(k => REG.some(rr => porRegiao[rr][k]));
  const totK = k => REG.reduce((s, rr) => s + ((porRegiao[rr][k] || {}).impressoes || 0), 0);
  $('#bio-matriz').innerHTML = `<thead><tr><th>região</th>${ks.map(k => `<th class="n">${PLAT[k].replace(' Ads', '')}</th>`).join('')}<th class="n">total</th></tr></thead>
    <tbody>${ord.map(x => `<tr${x.r === est.r ? ' class="on"' : ''}><td>${x.r}</td>${ks.map(k => `<td class="n">${compacto((porRegiao[x.r][k] || {}).impressoes || 0)}</td>`).join('')}<td class="n"><b>${compacto(valorReg(x.r, 'impressoes', 'todas'))}</b></td></tr>`).join('')}</tbody>
    <tfoot><tr><td>Total</td>${ks.map(k => `<td class="n">${compacto(totK(k))}</td>`).join('')}<td class="n">${compactoT(T.impressoes)}</td></tr></tfoot>`;
}
(() => {
  const box = $('#bio-mapa'); if (!box) return;
  box.addEventListener('click', e => {
    const b = e.target.closest('.bio-chip');
    if (b && !b.disabled) { est.p = b.dataset.p; est.r = null; b.parentElement.querySelectorAll('.bio-chip').forEach(x => x.setAttribute('aria-pressed', x === b)); pintaMapa(); return; }
    const rg = e.target.closest('.rg'); if (rg) { est.r = rg.dataset.r; pintaMapa(); }
  });
  box.addEventListener('keydown', e => { const rg = e.target.closest('.rg'); if (rg && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); est.r = rg.dataset.r; pintaMapa(); } });
  box.addEventListener('mouseover', e => { const rg = e.target.closest('.rg'); if (rg && rg.dataset.r !== est.r && matchMedia('(hover:hover)').matches) { est.r = rg.dataset.r; pintaMapa(); } });
  pintaMapa();
})();

window.BIOREL = { graficos() { if (!window.ESQ) return; graficos.forEach(f => { try { f(); } catch (e) { console.error(e); } }); } };
})();

/* miniaturas verticais (Meta e TikTok): a coluna da imagem ganha a largura da proporção da imagem na altura do card, e a imagem preenche tudo */
(function () {
  const larga = () => {
    const cards = [...document.querySelectorAll('.bio-lista-ads .esq-ad')].filter(c => c.querySelector('.mid.vert'));
    cards.forEach(c => { c.querySelector('.mid.vert').style.width = ''; });
    if (window.innerWidth < 820) return;
    const hs = cards.map(c => c.getBoundingClientRect().height);
    cards.forEach((c, i) => {
      const m = c.querySelector('.mid.vert'), im = m.querySelector('img:not(.fundo)');
      if (!im || !im.naturalWidth || !hs[i]) return;
      const r = m.classList.contains('tt') ? 9 / 16 : im.naturalWidth / im.naturalHeight; /* vídeos do TikTok são 9:16, com o quadro desfocado embutido na miniatura */
      m.style.width = Math.max(96, Math.min(230, Math.round(hs[i] * r))) + 'px';
    });
  };
  const VERT_YT = ['5cyxL0PLKKY', 'RLi4EbwhLBg', 'RdYzdqN52Rw', 'a31tMRlHtIs'];
  const yt = im => { const m = im.closest('.mid.largo'); if (m && !im.classList.contains('fundo')) m.classList.toggle('cheia', VERT_YT.some(id => (im.getAttribute('src') || '').includes(id))); };
  let t = null; const agenda = () => { clearTimeout(t); t = setTimeout(larga, 60); };
  document.addEventListener('load', e => { if (e.target && e.target.tagName === 'IMG') { yt(e.target); agenda(); } }, true);
  const passa = () => { document.querySelectorAll('.bio-lista-ads .esq-ad .mid.largo img:not(.fundo)').forEach(im => { if (im.complete) yt(im); }); agenda(); };
  new MutationObserver(passa).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('load', () => { passa(); if (document.fonts) document.fonts.ready.then(agenda); });
  window.addEventListener('resize', agenda); passa();
})();
