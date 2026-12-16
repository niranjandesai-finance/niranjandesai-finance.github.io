/* Markets page — reads the Portfolio Construction Lab's own published data
 * (same pipeline, same GitHub Actions secrets — no key of any kind here,
 * no second pipeline). If the Lab's branch with this data hasn't been
 * merged/deployed yet, every section degrades to a clear "not published yet"
 * state rather than erroring or showing stale/fake numbers. */
(function () {
  var LAB = 'https://niranjandesai-finance.github.io/portfolio-construction-lab/data/';
  var LAB_URL = 'https://niranjandesai-finance.github.io/portfolio-construction-lab/';

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function fmtPct(v, d) { if (v == null) return '—'; var n = (v * 100).toFixed(d == null ? 2 : d); return (v > 0 ? '+' : '') + n + '%'; }
  function fmtNum(v, d) { if (v == null) return '—'; return Number(v).toLocaleString('en-IN', { maximumFractionDigits: d == null ? 2 : d, minimumFractionDigits: d == null ? 2 : d }); }
  function fmtWhen(raw) {
    if (!raw) return '—';
    var d = new Date(raw);
    if (isNaN(d.getTime())) return raw;
    return d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' IST';
  }
  function fetchJSON(url) {
    return fetch(url, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }

  function statusChip(status) {
    if (status === 'ok') return '<span class="mkt-chip live">Live</span>';
    if (status === 'stale') return '<span class="mkt-chip stale">Stale</span>';
    return '<span class="mkt-chip pending">Unavailable</span>';
  }

  function pendingBanner(id, label) {
    $(id).innerHTML = '<div class="mkt-callout"><p><strong>' + esc(label) + ' data isn’t published yet.</strong> This page reads the same pipeline that powers the ' +
      '<a href="' + LAB_URL + '">Portfolio Construction Lab</a>’s Markets/Sectors/Economy tabs — once that’s live on its own main branch, these numbers appear here automatically, with no separate setup.</p></div>';
  }

  // ---------------- Markets ----------------
  function renderMarkets(d) {
    if (!d) { pendingBanner('mkt-markets-body', 'Markets'); return; }
    var idx = d.indices || {}, fx = d.fx || {}, glob = d.global || {}, rbi = d.rbi || {}, dam = d.damodaran || {};
    var core = idx.core || {};
    var tiles = [];
    function tile(label, val, sub, cls, tint) {
      return '<div class="mkt-tile" style="--tint:' + (tint || '#f3f1e6') + '"><div class="mkt-label">' + esc(label) + '</div>' +
        '<div class="mkt-val ' + (cls || '') + '">' + val + '</div><div class="mkt-sub">' + sub + '</div></div>';
    }
    ['NIFTY50', 'SENSEX', 'BANKNIFTY', 'INDIAVIX'].forEach(function (k) {
      var q = core[k]; if (!q) return;
      var up = q.chg_pct > 0, down = q.chg_pct < 0;
      tiles.push(tile(q.name || k, fmtNum(q.last, k === 'INDIAVIX' ? 2 : 2), fmtPct(q.chg_pct), up ? 'up' : down ? 'down' : '', '#e0ede1'));
    });
    if (fx.rates && fx.rates.USDINR) tiles.push(tile('USD / INR', '₹' + fmtNum(fx.rates.USDINR.last), fmtPct(fx.rates.USDINR.chg_pct), null, '#e0eaf5'));
    if (glob.us_10y) tiles.push(tile('US 10-Year Yield', fmtNum(glob.us_10y.last, 2) + '%', 'day chg ' + fmtNum(glob.us_10y.chg, 2) + ' pp', null, '#fae6d5'));
    if (rbi.rates && rbi.rates.repo_rate != null) tiles.push(tile('RBI Repo Rate', fmtNum(rbi.rates.repo_rate, 2) + '%', 'as of ' + esc(rbi.as_of || ''), null, '#e7efe6'));
    if (rbi.rates && rbi.rates.gsec_10y_fbil != null) tiles.push(tile('India 10Y G-Sec', fmtNum(rbi.rates.gsec_10y_fbil, 2) + '%', 'FBIL reference', null, '#e7efe6'));
    if (dam.india_total_erp != null) tiles.push(tile('India Equity Risk Premium', fmtNum(dam.india_total_erp, 2) + '%', 'Damodaran, NYU Stern', null, '#efe5f5'));
    $('mkt-markets-tiles').innerHTML = tiles.join('');
    $('mkt-markets-note').innerHTML = statusChip(idx.status) + ' Indices &amp; FX as of ' + esc(fmtWhen(idx.as_of)) + ' &middot; source: ' + esc(idx.source || 'Yahoo Finance') + '.';
  }

  // ---------------- Sectors ----------------
  var SECTOR_ORDER = ['banks', 'it', 'pharma', 'fmcg', 'auto', 'metals', 'energy', 'infra'];
  var SECTOR_COLORS = { banks: '#225db4', it: '#1b5041', pharma: '#7351b0', fmcg: '#a14524', auto: '#00653a', metals: '#8a4a16', energy: '#a1372a', infra: '#395679' };

  function renderSectors(d) {
    if (!d) { pendingBanner('mkt-sectors-body', 'Sectors'); return; }
    var perf = d.performance || {};
    var sectors = perf.sectors || {};
    var order = SECTOR_ORDER.filter(function (k) { return sectors[k]; });
    $('mkt-sectors-note').innerHTML = statusChip(perf.status) + ' Trailing 3-month returns, relative strength vs. Nifty 50 (100 = parity) and 1-month momentum &middot; as of ' + esc(fmtWhen(perf.as_of)) + '.';

    var rows = order.map(function (k) {
      var s = sectors[k], r = s.returns || {};
      return '<tr><td>' + esc(s.label) + '<small>' + esc(s.index_name) + '</small></td>' +
        '<td class="' + (r['1m'] > 0 ? 'pos' : r['1m'] < 0 ? 'neg' : '') + '">' + fmtPct(r['1m'], 1) + '</td>' +
        '<td class="' + (r['3m'] > 0 ? 'pos' : r['3m'] < 0 ? 'neg' : '') + '">' + fmtPct(r['3m'], 1) + '</td>' +
        '<td class="' + (r['1y'] > 0 ? 'pos' : r['1y'] < 0 ? 'neg' : '') + '">' + fmtPct(r['1y'], 1) + '</td>' +
        '<td>' + (s.relative_strength_vs_nifty_3m != null ? s.relative_strength_vs_nifty_3m.toFixed(1) : '—') + '</td>' +
        '<td>' + esc(s.quadrant || '—') + '</td></tr>';
    }).join('');
    $('mkt-sectors-table').innerHTML = '<thead><tr><th>Sector</th><th>1m</th><th>3m</th><th>1y</th><th>RS (3m)</th><th>Quadrant</th></tr></thead><tbody>' + rows + '</tbody>';

    if (window.Chart && order.length) {
      var ctx = $('mkt-sectors-chart').getContext('2d');
      new Chart(ctx, {
        type: 'bar',
        data: {
          labels: order.map(function (k) { return sectors[k].label; }),
          datasets: [{ label: '3-month return', data: order.map(function (k) { return (sectors[k].returns || {})['3m'] * 100; }), backgroundColor: order.map(function (k) { return SECTOR_COLORS[k]; }), borderRadius: 4 }],
        },
        options: {
          animation: false, plugins: { legend: { display: false } },
          scales: { y: { ticks: { callback: function (v) { return v + '%'; } } } },
        },
      });
    }
  }

  // ---------------- Economy ----------------
  var ECO_COUNTRIES_MAIN = ['IN', 'US', 'CN', 'GB', 'DE'];

  function latestOf(block, cc) {
    var c = (block.by_country || {})[cc];
    return c ? c.latest : null;
  }

  function renderEconomy(d) {
    if (!d) { pendingBanner('mkt-economy-body', 'Economy'); return; }
    var gdp = d.gdp_growth || {}, cpi = d.cpi_inflation || {}, une = d.unemployment || {};
    var countries = d.countries || {};
    var gdpIn = latestOf(gdp, 'IN'), cpiIn = latestOf(cpi, 'IN'), uneIn = latestOf(une, 'IN');
    function tile(label, latest, tint) {
      if (!latest) return '<div class="mkt-tile" style="--tint:' + tint + '"><div class="mkt-label">' + esc(label) + '</div><div class="mkt-val">—</div></div>';
      return '<div class="mkt-tile" style="--tint:' + tint + '"><div class="mkt-label">' + esc(label) + '</div><div class="mkt-val">' + latest.value.toFixed(2) + '%</div><div class="mkt-sub">observation ' + esc(latest.period) + '</div></div>';
    }
    $('mkt-economy-tiles').innerHTML = tile('India GDP Growth', gdpIn, '#e0ede1') + tile('India CPI Inflation', cpiIn, '#fae6d5') + tile('India Unemployment', uneIn, '#e0eaf5');
    $('mkt-economy-note').innerHTML = statusChip(gdp.status) + ' World Bank first, IMF World Economic Outlook where World Bank has no observation &middot; refreshed ' + esc(fmtWhen((d.meta || {}).generated_utc)) + '.';

    var rows = Object.keys(countries).map(function (cc) {
      var c = countries[cc];
      var g = latestOf(gdp, cc), ci = latestOf(cpi, cc), u = latestOf(une, cc);
      return '<tr><td>' + (c.flag || '') + ' ' + esc(c.name) + '</td>' +
        '<td>' + (g ? g.value.toFixed(2) + '%' : '—') + '</td>' +
        '<td>' + (ci ? ci.value.toFixed(2) + '%' : '—') + '</td>' +
        '<td>' + (u ? u.value.toFixed(2) + '%' : '—') + '</td></tr>';
    }).join('');
    $('mkt-economy-table').innerHTML = '<thead><tr><th>Country</th><th>GDP growth</th><th>CPI inflation</th><th>Unemployment</th></tr></thead><tbody>' + rows + '</tbody>';

    if (window.Chart) {
      var labels = []; var byCountry = {};
      ECO_COUNTRIES_MAIN.forEach(function (cc) {
        var c = (gdp.by_country || {})[cc];
        if (c && c.history) byCountry[cc] = c.history;
      });
      var allPeriods = {};
      Object.keys(byCountry).forEach(function (cc) { byCountry[cc].forEach(function (h) { allPeriods[h.period] = true; }); });
      labels = Object.keys(allPeriods).sort();
      var palette = ['#1b5041', '#a14524', '#395679', '#654174', '#8a4a16'];
      var datasets = ECO_COUNTRIES_MAIN.map(function (cc, i) {
        var hist = byCountry[cc] || [];
        var byPeriod = {}; hist.forEach(function (h) { byPeriod[h.period] = h.value; });
        return { label: (countries[cc] || {}).name || cc, data: labels.map(function (p) { return p in byPeriod ? byPeriod[p] : null; }), borderColor: palette[i % palette.length], backgroundColor: palette[i % palette.length], spanGaps: true, tension: .15, fill: false };
      });
      var ctx = $('mkt-economy-chart').getContext('2d');
      new Chart(ctx, {
        type: 'line',
        data: { labels: labels, datasets: datasets },
        options: { animation: false, plugins: { legend: { display: true, position: 'bottom' } }, scales: { y: { ticks: { callback: function (v) { return v + '%'; } } } } },
      });
    }
  }

  // ---------------- Boot ----------------
  function init() {
    fetchJSON(LAB + 'markets-data.json').then(renderMarkets).catch(function () { renderMarkets(null); });
    fetchJSON(LAB + 'sectors-data.json').then(renderSectors).catch(function () { renderSectors(null); });
    fetchJSON(LAB + 'economy-data.json').then(renderEconomy).catch(function () { renderEconomy(null); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
