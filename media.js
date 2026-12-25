// フリーランス向けメディア（/media/）を書き出す。build.js から呼ぶ。
//   原稿: _media/articles/*.md（Jekyll が公開しない _ 始まりのフォルダ）
//   分類: _media/taxonomy.json（グループ → ハブ。ハブを足すときはここに足す）
//   出力: media/index.html／media/hub/<hub>/[<page>/]index.html／media/<slug>/index.html
//         media/search/index.html／media/search.json
// 外部ライブラリなし。Markdown は記事で使う書き方だけを解釈する（見出し・段落・箇条書き・表・引用・強調・リンク・:::view 等）。

const fs = require('fs'), path = require('path');

const PER_PAGE = 30;
const BOX = {
  view: 'エージェントベストの見解',
  point: 'ポイント',
  caution: '注意'
};

/* ---------- 記事末尾の「正社員の求人も見てみる」（2026-11-18） ----------
   運営会社の中途求人サイト jobs.agent-best.net の募集中の求人を、記事のハブ（職種）に合わせて4件出す。
   閲覧時に https://jobs.agent-best.net/data/group-jobs/<大分類slug>.json（jobsite の media-jobs.js が毎朝作る・CORS可）を読む。
   取れないときは hidden のまま＝何も出ない。フリーランスの記事なので控えめに、CTA帯の後ろに置く。
   税金・契約・法律などの記事は職種が決まらないので出さない。正社員との比較・年代別キャリアの記事はエンジニアの求人。
   リンクは utm_source=freelance&utm_medium=article-jobs&utm_campaign=<slug>、クリックは GA4 jobs_click（placement=freelance-article-jobs）。 */
const JOBS_GROUP_BY_HUB = {
  'pm-pmo': ['project-management', 'プロジェクト管理'],
  'it-consul': ['it-consultant', 'ITコンサルタント'], 'sap-erp': ['it-consultant', 'ITコンサルタント'],
  'biz-consul': ['consultant', 'コンサルタント'],
  backend: ['engineer', 'エンジニア'], frontend: ['engineer', 'エンジニア'], mobile: ['engineer', 'エンジニア'],
  'embedded-game': ['engineer', 'エンジニア'], 'infra-cloud': ['engineer', 'エンジニア'], 'data-ai': ['engineer', 'エンジニア'],
  security: ['engineer', 'エンジニア'], qa: ['engineer', 'エンジニア'],
  'web-design': ['design', 'デザイン'],
  'back-to-employee': ['engineer', 'エンジニア'], career: ['engineer', 'エンジニア'],
};
/* 閲覧時に動く部分。toString() でページに埋めるので、外の変数を参照しないこと */
function jobsCardsClient(placement, source) {
  var b = document.querySelector('[data-ab-jobs]');
  if (!b || !window.fetch) return;
  var d = b.dataset;
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var h = 0;
  for (var i = 0; i < d.slug.length; i++) h = (h * 31 + d.slug.charCodeAt(i)) >>> 0;
  var send = function () {
    if (window.gtag) window.gtag('event', 'jobs_click', { placement: placement, page_path: location.pathname });
  };
  b.querySelector('[data-ab-jobs-all]').addEventListener('click', send);
  fetch('https://jobs.agent-best.net/data/group-jobs/' + d.group + '.json')
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (x) {
      if (!x || !x.j || !x.j.length) return;
      var n = x.j.length, per = Math.min(4, n), st = (h * per) % n, pick = [];
      for (var k = 0; k < per; k++) pick.push(x.j[(st + k) % n]);
      var utm = '?utm_source=' + source + '&utm_medium=article-jobs&utm_campaign=' + encodeURIComponent(d.slug);
      var ul = b.querySelector('[data-ab-jobs-list]');
      ul.innerHTML = pick.map(function (j) {
        var base = j[6] === 's' ? 'https://skill.agent-best.net/' : 'https://jobs.agent-best.net/';
        return '<li><a href="' + esc(base + 'job/' + encodeURIComponent(j[0]) + '/' + utm) + '" target="_blank" rel="noopener">'
          + '<span class="abj-co">' + esc(j[1]) + '</span><span class="abj-name">' + esc(j[2]) + '</span>'
          + '<span class="abj-meta"><b>' + esc(j[3]) + '</b>' + (j[4] ? '・' + esc(j[4]) : '') + '</span></a></li>';
      }).join('');
      Array.prototype.forEach.call(ul.querySelectorAll('a'), function (a) { a.addEventListener('click', send); });
      if (x.n) b.querySelector('[data-ab-jobs-n]').textContent = '（' + Number(x.n).toLocaleString('ja-JP') + '件）';
      b.hidden = false;
    })
    .catch(function () {});
}
const JOBS_CARDS_CSS = '<style>.abj{margin:28px 0;padding:16px 18px;border:1px solid #d8dee6;border-radius:8px;background:#f7f9fb;color:#1f2933}.abj a{color:#0b4f8a}.abj-eyebrow{margin:0 0 2px;font-size:.75rem;font-weight:700;color:#5b6573}.abj-title{margin:0 0 4px;font-weight:700}.abj-lead{margin:0 0 10px;font-size:.82rem;color:#5b6573}.abj ul{list-style:none;margin:0;padding:0;display:grid;gap:8px}.abj li{margin:0;padding:0}.abj li:before{content:none}.abj li a{display:grid;gap:2px;padding:10px 12px;border:1px solid #d8dee6;border-radius:6px;background:#fff;color:#1f2933;text-decoration:none}.abj li a:hover{border-color:#0b2a4a}.abj-co{font-size:.76rem;color:#5b6573}.abj-name{font-weight:700;line-height:1.5;color:#0b2a4a}.abj-meta{font-size:.8rem}.abj-meta b{color:#c2410c}.abj-all{margin:10px 0 0;font-size:.88rem}.abj-note{margin:6px 0 0;font-size:.72rem;color:#5b6573}</style>';
function jobsCards(a, esc) {
  const g = JOBS_GROUP_BY_HUB[a.hub];
  if (!g) return '';
  const all = `https://jobs.agent-best.net/jobs/${g[0]}/?utm_source=freelance&utm_medium=article-jobs&utm_campaign=${encodeURIComponent(a.slug)}`;
  return `${JOBS_CARDS_CSS}<aside class="abj" data-ab-jobs hidden data-group="${g[0]}" data-slug="${esc(a.slug)}" aria-label="正社員の求人">
  <p class="abj-eyebrow">正社員の求人も見てみる</p>
  <p class="abj-title">${esc(g[1])}の募集中の求人</p>
  <p class="abj-lead">業務委託と比べてみたい方へ。運営会社の中途採用の求人サイトから、いま募集中の求人です。</p>
  <ul data-ab-jobs-list></ul>
  <p class="abj-all"><a href="${all}" target="_blank" rel="noopener" data-ab-jobs-all>${esc(g[1])}の求人<span data-ab-jobs-n></span>をすべて見る →</a></p>
  <p class="abj-note">株式会社エージェントベストの求人サイト（jobs.agent-best.net）に掲載中の求人です。応募は無料で、当社から企業へ推薦する形で選考が進みます。</p>
</aside><script>(${jobsCardsClient.toString()})("freelance-article-jobs","freelance");</script>`;
}

module.exports = function buildMedia({dir, SITE_URL, SITE_NAME, FORM_URL, TALK_URL, esc, head, foot, write}){
  const src = path.join(dir, '_media');
  const tax = JSON.parse(fs.readFileSync(path.join(src, 'taxonomy.json'), 'utf8'));
  const projectHubs = ['pm-pmo', 'it-consul', 'biz-consul', 'sap-erp'];
  const HUB = {}; // slug → {label, group, cover}
  tax.groups.forEach(g => g.hubs.forEach(([slug, label]) => {
    HUB[slug] = {label, group: g.name, cover: projectHubs.includes(slug) ? 'projects' : g.cover};
  }));

  /* ---------- 原稿の読み込み ---------- */
  const artDir = path.join(src, 'articles');
  const files = fs.existsSync(artDir) ? fs.readdirSync(artDir).filter(f => f.endsWith('.md')) : [];
  const arts = files.map(f => parseArticle(path.join(artDir, f), f.replace(/\.md$/, '')))
    .filter(a => a.status !== 'draft')
    .sort((a, b) => (b.updated || b.pubDate).localeCompare(a.updated || a.pubDate) || a.slug.localeCompare(b.slug));
  const unknown = arts.filter(a => !HUB[a.hub]);
  if(unknown.length){
    console.error(`✖ taxonomy.json にないハブの記事があります: ${unknown.map(a => `${a.slug}（${a.hub}）`).join('、')}`);
    process.exit(1);
  }
  const bySlug = Object.fromEntries(arts.map(a => [a.slug, a]));
  const byHub = {};
  arts.forEach(a => (byHub[a.hub] = byHub[a.hub] || []).push(a));

  for(const cover of new Set(Object.keys(byHub).map(h => HUB[h].cover))){
    const coverDir = path.join(dir, 'assets', 'media-covers');
    if(!cover || !fs.existsSync(path.join(coverDir, cover + '.webp')) || !fs.existsSync(path.join(coverDir, cover + '-384.webp'))){
      throw new Error(`記事の画像が見つかりません: ${cover}`);
    }
  }

  fs.rmSync(path.join(dir, 'media'), {recursive: true, force: true});
  const urls = [];
  const artUrl = a => `/media/${a.slug}/`;
  const hubUrl = (h, p = 1) => `/media/hub/${h}/${p > 1 ? p + '/' : ''}`;
  // 記事ごとの画像（assets/media-cover/<slug>.webp・1200×630）。無い記事はグループ共通の画像に戻る。
  // 画像は C:\Users\user\content-expansion\tools\article-art\md_covers.py で作る（CLAUDE.md 参照）
  const ownCover = a => (a._cover ??= fs.existsSync(path.join(dir, 'assets', 'media-cover', a.slug + '.webp')) ? `/assets/media-cover/${a.slug}.webp` : '');
  const coverUrl = (a, small = false) => ownCover(a) || `/assets/media-covers/${HUB[a.hub].cover}${small ? '-384' : ''}.webp`;
  const coverSize = a => ownCover(a) ? {width: 1200, height: 630} : {width: 1200, height: 675};
  const thumbnail = a => ownCover(a)
    ? `<img class="thumb thumb-own" src="${ownCover(a)}" width="1200" height="630" alt="" loading="lazy" decoding="async">`
    : `<img class="thumb" src="${coverUrl(a, true)}" width="384" height="216" alt="" loading="lazy" decoding="async">`;

  const card = a => `<a class="card art-card" href="${artUrl(a)}">
  ${thumbnail(a)}
  <span class="art-hub">${esc(HUB[a.hub].label)}</span>
  <h3>${esc(a.title)}</h3>
  <p>${esc(a.description)}</p>
</a>`;
  const searchBox = `<form class="media-search" action="/media/search/" role="search">
  <input type="search" name="q" placeholder="記事を検索（例：インボイス、PMO 単価、準委任）" aria-label="記事を検索">
  <button class="btn btn-primary btn-sm" type="submit">検索</button>
</form>`;
  const ctaBand = (title = '次の案件探しを、任せてみませんか。') => `<div class="cta-band">
  <h2>${esc(title)}</h2>
  <p>ご登録は無料です。条件に合う案件だけを、ご本人の了承を得てからご提案します。</p>
  <div class="cta-row">
    <a class="btn btn-primary" href="${FORM_URL}" target="_blank" rel="noopener">無料で登録する</a>
    <a class="btn btn-ghost" href="/jobs/">案件を探す</a>
  </div>
</div>`;

  /* ---------- ポータル風の部品（サムネイル・カード・サイドバー） ---------- */
  // カテゴリのドット色をハブの slug から決める。
  const TH_COLORS = 10;
  const hubColor = h => { let x = 0; for(const c of h) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x % TH_COLORS; };
  const dateOf = a => `<time datetime="${esc(a.pubDate)}">${esc(a.pubDate.replace(/-/g, '.'))}</time>`;
  // 縦型カード（サムネ上・タイトル下）
  const tcard = (a, {desc = false, big = false} = {}) => `<a class="pt-card${big ? ' pt-card-big' : ''}" href="${artUrl(a)}">
  ${thumbnail(a)}
  <div class="pt-body"><span class="pt-meta"><span class="art-hub">${esc(HUB[a.hub].label)}</span>${dateOf(a)}</span>
  <h3>${esc(a.title)}</h3>${desc ? `\n  <span class="pt-desc">${esc(a.description)}</span>` : ''}</div>
</a>`;
  // 横型の小さいカード（サムネ左・タイトル右）
  const hcard = (a, tag = 'h3') => `<a class="pt-hcard" href="${artUrl(a)}">
  ${thumbnail(a)}
  <div class="pt-body"><span class="pt-meta"><span class="art-hub">${esc(HUB[a.hub].label)}</span>${dateOf(a)}</span>
  <${tag} class="pt-title">${esc(a.title)}</${tag}></div>
</a>`;
  // カテゴリ一覧（件数つき）。サイドバー用
  const sideCats = current => `<section class="side-box">
      <h2 class="side-h">カテゴリ一覧</h2>
      ${tax.groups.map(g => `<p class="side-group">${esc(g.name)}</p>
      <ul class="side-cats">${g.hubs.map(([h, label]) => `<li><a href="${hubUrl(h)}"${h === current ? ' aria-current="true"' : ''}><span class="dot th${hubColor(h)}" aria-hidden="true"></span>${esc(label)}<span class="cnt">${byHub[h] ? byHub[h].length : 0}</span></a></li>`).join('')}</ul>`).join('\n      ')}
    </section>`;
  const sideCta = `<section class="side-box side-cta">
      <h2 class="side-h">条件に合う案件だけ、知りたい方へ</h2>
      <p>ご登録は無料です。条件に合う案件だけを、ご本人の了承を得てからご提案します。</p>
      <a class="btn btn-primary" href="${FORM_URL}" target="_blank" rel="noopener">無料で登録する</a>
      <a class="btn btn-ghost" href="/jobs/">案件を探す</a>
    </section>`;
  // 「注目の記事」= ほかの記事の related から多く参照されている記事（アクセス数ではない。決定的）
  const inbound = {};
  arts.forEach(a => (a.related || []).forEach(s => { if(bySlug[s] && s !== a.slug) inbound[s] = (inbound[s] || 0) + 1; }));
  const noteworthy = [...arts].sort((a, b) => (inbound[b.slug] || 0) - (inbound[a.slug] || 0) || a.slug.localeCompare(b.slug)).slice(0, 8);

  /* ---------- トップ（ポータル風：カテゴリのタブ・ピックアップ・新着・カテゴリ別・サイドバー） ---------- */
  {
    // ピックアップ：グループごとの最新記事を1本ずつ、最大5本（決定的。arts は新しい順）
    const pickup = [];
    for(const a of arts){
      if(pickup.length >= 5) break;
      if(!pickup.some(x => HUB[x.hub].group === HUB[a.hub].group)) pickup.push(a);
    }
    const shown = new Set(pickup.map(a => a.slug));
    // 新着：これまでの「新着の記事」12本は必ずトップに残る（ピックアップに入ったもの以外をここに出す）
    const latest = arts.filter(a => !shown.has(a.slug)).slice(0, 12);
    const groupSecs = tax.groups.map((g, gi) => {
      const hubs = g.hubs.map(([h, label]) => `<a class="cat" href="${hubUrl(h)}">${esc(label)}${byHub[h] ? `（${byHub[h].length}）` : ''}</a>`).join('\n        ');
      const inGroup = arts.filter(a => HUB[a.hub].group === g.name);
      // 「もっと見る」はグループ内で記事がいちばん多いハブへ
      const main = g.hubs.map(([h]) => h).sort((x, y) => (byHub[y] || []).length - (byHub[x] || []).length)[0];
      return `<section class="pt-sec" id="g${gi + 1}">
      <div class="pt-sec-head"><h2>${esc(g.name)}</h2>${byHub[main] ? `<a class="pt-more" href="${hubUrl(main)}">${esc(HUB[main].label)}をもっと見る →</a>` : ''}</div>
      <p class="sub">${esc(g.desc)}</p>
      <div class="cat-list">
        ${hubs}
      </div>
      ${inGroup.length ? `<div class="pt-grid">${inGroup.slice(0, 6).map(a => tcard(a)).join('\n')}</div>` : ''}
    </section>`;
    }).join('\n    ');
    const tagCount = {};
    arts.forEach(a => (a.tags || []).forEach(t => { tagCount[t] = (tagCount[t] || 0) + 1; }));
    const topTags = Object.entries(tagCount).sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])).slice(0, 24).map(([t]) => t);
    const html = head({
      title: `フリーランスのお役立ち記事｜${SITE_NAME}`,
      desc: 'フリーランスのエンジニア・コンサル向けに、案件の探し方、単価の決まり方、業務委託契約、確定申告・インボイス、社会保険までを解説する記事集です。',
      canonical: '/media/'
    }) + `<main>
<section class="hero media-hero">
  <div class="wrap">
    <span class="eyebrow">フリーランスのエンジニア・コンサルの方へ</span>
    <h1>フリーランスの仕事とお金の<br>「分からない」を、ひとつずつ。</h1>
    <p class="lead">案件の探し方から、契約・税金・社会保険まで。業務委託の案件をご紹介している立場から、実務で役に立つことだけをまとめています。</p>
    ${searchBox}
  </div>
</section>
<nav class="pt-tabs" aria-label="記事のカテゴリ">
  <div class="wrap"><ul>
    <li><a href="#pickup">ピックアップ</a></li>
    <li><a href="#new">新着記事</a></li>
    ${tax.groups.map((g, gi) => `<li><a href="#g${gi + 1}">${esc(g.name)}</a></li>`).join('\n    ')}
  </ul></div>
</nav>
<div class="wrap pt-layout">
  <div class="pt-main">
    <section class="pt-sec" id="pickup">
      <div class="pt-sec-head"><h2>ピックアップ</h2></div>
      <div class="pt-feature">
        ${pickup[0] ? tcard(pickup[0], {desc: true, big: true}) : ''}
        <div class="pt-feature-list">
${pickup.slice(1).map(a => hcard(a)).join('\n')}
        </div>
      </div>
    </section>
    <section class="pt-sec" id="new">
      <div class="pt-sec-head"><h2>新着記事</h2><a class="pt-more" href="/media/all/">記事一覧（すべての記事） →</a><a class="pt-more" href="/media/search/">記事を検索 →</a></div>
      <div class="pt-grid">${latest.map(a => tcard(a)).join('\n')}</div>
    </section>
    ${groupSecs}
  </div>
  <aside class="pt-side" aria-label="記事のメニュー">
    <section class="side-box">
      <h2 class="side-h">注目の記事</h2>
      <ol class="side-num">${noteworthy.map(a => `<li><a href="${artUrl(a)}">${esc(a.title)}</a></li>`).join('')}</ol>
    </section>
    ${sideCats('')}
    <section class="side-box"><h2 class="side-h">記事一覧</h2><p><a href="/media/all/">すべての記事（${arts.length}本）の一覧 →</a></p></section>
    ${sideCta}
    <section class="side-box">
      <h2 class="side-h">タグ</h2>
      <div class="side-tags">${topTags.map(t => `<a href="/media/search/?q=${encodeURIComponent(t)}">#${esc(t)}</a>`).join('')}</div>
    </section>
  </aside>
</div>
<div class="wrap">
  ${ctaBand()}
</div>
</main>
` + foot();
    write('media/index.html', html);
    urls.push('/media/');
  }

  /* ---------- ハブ（ページ送りつき） ---------- */
  for(const [h, info] of Object.entries(HUB)){
    const list = byHub[h] || [];
    const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
    for(let p = 1; p <= pages; p++){
      const items = list.slice((p - 1) * PER_PAGE, p * PER_PAGE);
      const nav = pages > 1 ? `<nav class="pager" aria-label="ページ送り">${Array.from({length: pages}, (_, i) => i + 1)
        .map(n => n === p ? `<span aria-current="page">${n}</span>` : `<a href="${hubUrl(h, n)}">${n}</a>`).join('')}</nav>` : '';
      const html = head({
        title: `${info.label}の記事一覧${p > 1 ? `（${p}ページ目）` : ''}｜フリーランスのお役立ち記事｜${SITE_NAME}`,
        desc: `フリーランス向け「${info.label}」の記事一覧（${list.length}本）。${info.group}に関する実務の疑問をまとめています。`,
        canonical: hubUrl(h, p),
        robots: list.length ? '' : 'noindex'
      }) + `<main class="wrap">
  <p class="crumbs"><a href="/">トップ</a> › <a href="/media/">お役立ち記事</a> › ${esc(info.label)}</p>
  <h1 class="page-title">${esc(info.label)}</h1>
  <p class="note">${esc(info.group)}／${list.length}本の記事</p>
  ${items.length ? `<div class="grid g2">${items.map(card).join('\n')}</div>` : '<div class="empty"><strong>記事を準備しています</strong>公開までしばらくお待ちください。</div>'}
  ${nav}
  ${ctaBand()}
</main>
` + foot();
      write(`media/hub/${h}/${p > 1 ? p + '/' : ''}index.html`, html);
      if(items.length) urls.push(hubUrl(h, p));
    }
  }

  /* ---------- 記事 ---------- */
  for(const a of arts){
    const {html: body, toc, faq} = renderMarkdown(a.body, esc, bySlug);
    const related = [
      ...(a.related || []).map(s => bySlug[s]).filter(Boolean),
      ...(byHub[a.hub] || []).filter(x => x.slug !== a.slug)
    ].filter((x, i, arr) => arr.indexOf(x) === i).slice(0, 6);
    // サイドバー：同じカテゴリの新しい記事（本文下の「あわせて読みたい」と重ならないもの）
    const sameHub = (byHub[a.hub] || []).filter(x => x.slug !== a.slug && !related.includes(x)).slice(0, 5);
    const hub = HUB[a.hub];
    const ld = [{
      '@context': 'https://schema.org', '@type': 'Article',
      headline: a.title, description: a.description,
      image: SITE_URL + coverUrl(a),
      datePublished: a.pubDate, dateModified: a.updated || a.pubDate,
      author: {'@type': 'Organization', name: '株式会社エージェントベスト', url: 'https://www.agent-best.net/'},
      publisher: {'@type': 'Organization', name: '株式会社エージェントベスト', logo: {'@type': 'ImageObject', url: `${SITE_URL}/assets/logo.png`}},
      mainEntityOfPage: `${SITE_URL}${artUrl(a)}`
    }, {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        {'@type': 'ListItem', position: 1, name: 'トップ', item: `${SITE_URL}/`},
        {'@type': 'ListItem', position: 2, name: 'お役立ち記事', item: `${SITE_URL}/media/`},
        {'@type': 'ListItem', position: 3, name: hub.label, item: `${SITE_URL}${hubUrl(a.hub)}`},
        {'@type': 'ListItem', position: 4, name: a.title}
      ]
    }];
    if(faq.length) ld.push({
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: faq.map(([q, ans]) => ({'@type': 'Question', name: q, acceptedAnswer: {'@type': 'Answer', text: ans}}))
    });
    const html = head({
      title: `${a.title}｜${SITE_NAME}`,
      desc: a.description,
      canonical: artUrl(a),
      image: {path: coverUrl(a), ...coverSize(a)}
    }).replace('</head>', `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n</head>`) + `<main class="wrap art-layout">
  <article class="art-main">
  <p class="crumbs"><a href="/">トップ</a> › <a href="/media/">お役立ち記事</a> › <a href="${hubUrl(a.hub)}">${esc(hub.label)}</a></p>
  <a class="art-hub" href="${hubUrl(a.hub)}">${esc(hub.label)}</a>
  <h1 class="art-title">${esc(a.title)}</h1>
  <p class="note">公開 ${esc(a.pubDate)}${a.updated && a.updated !== a.pubDate ? `／更新 ${esc(a.updated)}` : ''}　監修：株式会社エージェントベスト</p>
  <img class="article-cover" src="${coverUrl(a)}" width="${coverSize(a).width}" height="${coverSize(a).height}" alt="" fetchpriority="high" decoding="async">
  ${toc.length > 2 ? `<nav class="toc" aria-label="目次"><strong>目次</strong><ol>${toc.map(([id, t]) => `<li><a href="#${id}">${esc(t)}</a></li>`).join('')}</ol></nav>` : ''}
  <div class="art-body">
${body}
  </div>
  ${a.sources && a.sources.length ? `<section class="sources"><h2>参考にした公的情報・資料</h2><ul>${a.sources.map(s => `<li><a href="${esc(s.u)}" target="_blank" rel="noopener nofollow">${esc(s.t)}</a></li>`).join('')}</ul>
  <p class="note">記事の内容は公開日時点の情報にもとづきます。制度や税率は変わることがあるため、手続きの前に必ず各機関の最新情報をご確認ください。</p></section>` : ''}
  ${ctaBand('条件に合う案件だけ、知りたい方へ')}${(jc => jc ? '\n  ' + jc : '')(jobsCards(a, esc))}
  ${related.length ? `<section class="related"><h2>あわせて読みたい</h2><div class="pt-grid">${related.map(x => tcard(x)).join('\n')}</div></section>` : ''}
  <p class="pt-more-row"><a class="pt-more" href="${hubUrl(a.hub)}">${esc(hub.label)}の記事をもっと見る →</a></p>
  </article>
  <aside class="art-side" aria-label="記事のメニュー">
    ${sameHub.length ? `<section class="side-box">
      <h2 class="side-h">${esc(hub.label)}の記事</h2>
      <div class="side-list">${sameHub.map(x => hcard(x, 'p')).join('\n')}</div>
      <a class="pt-more" href="${hubUrl(a.hub)}">もっと見る →</a>
    </section>` : ''}
    ${sideCats(a.hub)}
    <div class="side-sticky">${sideCta}</div>
  </aside>
</main>
` + foot();
    write(`media/${a.slug}/index.html`, html);
    urls.push(artUrl(a));
  }

  /* ---------- 記事一覧（すべての記事）/media/all/（2026-11-29） ----------
     全記事をトップから2クリック以内にするための一覧。フッター（build.js の foot）から直接リンクする。
     1ページ約1,200リンクを超えないよう2ページに分ける：エンジニア職種のハブ（ALL_SPLIT_HUBS）は /media/all/engineer/、
     それ以外（PM・コンサル・SAP・業界・独立・契約・お金・働き方、および新しく足したハブ）は /media/all/。 */
  {
    const ALL_SPLIT_HUBS = ['backend', 'frontend', 'web-design', 'mobile', 'embedded-game', 'infra-cloud', 'data-ai', 'security', 'qa'];
    const allPages = [
      {url: '/media/all/', file: 'media/all/index.html', name: '記事一覧（すべての記事）', short: 'PM・コンサル・独立・契約・お金・働き方ほか', inPage: h => !ALL_SPLIT_HUBS.includes(h)},
      {url: '/media/all/engineer/', file: 'media/all/engineer/index.html', name: '記事一覧（エンジニア職種）', short: '開発・インフラ・データ・セキュリティ・QAほか', inPage: h => ALL_SPLIT_HUBS.includes(h)}
    ];
    const pageOfHub = h => allPages.find(p => p.inPage(h));
    for(const pg of allPages){
      const groups = tax.groups.map(g => ({g, hubs: g.hubs.filter(([h]) => pg.inPage(h) && (byHub[h] || []).length)})).filter(x => x.hubs.length);
      const n = groups.reduce((s, x) => s + x.hubs.reduce((t, [h]) => t + byHub[h].length, 0), 0);
      const toc = tax.groups.map(g => {
        const hs = g.hubs.filter(([h]) => (byHub[h] || []).length);
        if(!hs.length) return '';
        return `<p class="side-group">${esc(g.name)}</p>
    <ul class="all-toc">${hs.map(([h, label]) => { const p = pageOfHub(h); return `<li><a href="${p === pg ? '' : p.url}#h-${h}">${esc(label)}（${byHub[h].length}）</a></li>`; }).join('')}</ul>`;
      }).join('\n    ');
      const html = head({
        title: `${pg.name}｜フリーランスのお役立ち記事｜${SITE_NAME}`,
        desc: `フリーランス向けお役立ち記事の一覧（${pg.short}・${n}本）。カテゴリごとに記事のタイトルを並べています。`,
        canonical: pg.url
      }) + `<style>.all-toc,.all-list{margin:6px 0 18px;padding-left:1.2em}.all-toc{display:flex;flex-wrap:wrap;gap:4px 18px;list-style:none;padding:0}.all-list li{margin:0 0 4px;line-height:1.6}.all-sec h2{margin:28px 0 4px}.all-sec h3{margin:18px 0 4px;font-size:1rem}</style>
<main class="wrap">
  <p class="crumbs"><a href="/">トップ</a> › <a href="/media/">お役立ち記事</a> › ${esc(pg.name)}</p>
  <h1 class="page-title">${esc(pg.name)}</h1>
  <p class="note">フリーランスのお役立ち記事 全${arts.length}本を、2ページに分けて一覧にしています。このページは${esc(pg.short)}の${n}本です。</p>
  <p>${allPages.map(p => p === pg ? `<strong>${esc(p.name)}</strong>` : `<a href="${p.url}">${esc(p.name)}</a>`).join('　／　')}</p>
  <nav aria-label="カテゴリ">
    ${toc}
  </nav>
  ${groups.map(({g, hubs}) => `<section class="all-sec">
  <h2>${esc(g.name)}</h2>
  ${hubs.map(([h, label]) => `<h3 id="h-${h}"><a href="${hubUrl(h)}">${esc(label)}</a>（${byHub[h].length}本）</h3>
  <ul class="all-list">${byHub[h].map(a => `<li><a href="${artUrl(a)}">${esc(a.title)}</a></li>`).join('')}</ul>`).join('\n  ')}
  </section>`).join('\n  ')}
  ${ctaBand()}
</main>
` + foot();
      write(pg.file, html);
      urls.push(pg.url);
    }
  }

  /* ---------- 検索 ---------- */
  write('media/search.json', JSON.stringify(arts.map(a => ({
    u: artUrl(a), t: a.title, d: a.description, h: HUB[a.hub].label, k: (a.tags || []).join(' '), img: coverUrl(a, true)
  }))));
  write('media/search/index.html', head({
    title: `記事を検索｜${SITE_NAME}`, desc: 'フリーランス向けのお役立ち記事を検索できます。', canonical: '/media/search/', robots: 'noindex'
  }) + `<main class="wrap narrow">
  <p class="crumbs"><a href="/">トップ</a> › <a href="/media/">お役立ち記事</a> › 検索</p>
  <h1 class="page-title">記事を検索</h1>
  ${searchBox}
  <p class="result-count" id="count"></p>
  <div class="grid" id="list"></div>
</main>
<script>
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const q = new URLSearchParams(location.search).get('q') || '';
document.querySelector('.media-search input').value = q;
fetch('/media/search.json').then(r => r.json()).then(all => {
  const words = q.toLowerCase().split(/\\s+/).filter(Boolean);
  const hit = words.length ? all.filter(a => words.every(w => (a.t + ' ' + a.d + ' ' + a.h + ' ' + a.k).toLowerCase().includes(w))) : [];
  document.getElementById('count').textContent = words.length ? '「' + q + '」の記事 ' + hit.length + '本' : 'キーワードを入れて検索してください';
  document.getElementById('list').innerHTML = hit.slice(0, 100).map(a => '<a class="card art-card" href="' + a.u + '">' + (a.img ? '<img class="thumb" src="' + esc(a.img) + '" width="384" height="216" alt="" loading="lazy" decoding="async">' : '') + '<span class="art-hub">' + esc(a.h) + '</span><h3>' + esc(a.t) + '</h3><p>' + esc(a.d) + '</p></a>').join('');
});
</script>
` + foot());

  console.log(`メディア: 記事 ${arts.length} 本・ハブ ${Object.keys(HUB).length} 件を書き出しました。`);
  return urls;
};

/* ---------- 原稿のパース ---------- */
// frontmatter は「key: value」。配列・オブジェクトは JSON で書く（tags: ["a","b"] / sources: [{"t":"…","u":"…"}]）
function parseArticle(file, slug){
  const raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if(!m){ console.error(`✖ frontmatter がありません: ${file}`); process.exit(1); }
  const a = {slug, body: m[2]};
  for(const line of m[1].split('\n')){
    const kv = line.match(/^([A-Za-z_]+):\s*(.*)$/);
    if(!kv) continue;
    let v = kv[2].trim();
    if(/^[\[{]/.test(v)){
      try{ v = JSON.parse(v); }catch(e){ console.error(`✖ ${file} の ${kv[1]} が JSON として読めません`); process.exit(1); }
    }else v = v.replace(/^"(.*)"$/, '$1');
    a[kv[1]] = v;
  }
  for(const k of ['title', 'description', 'hub', 'pubDate']){
    if(!a[k]){ console.error(`✖ ${file} に ${k} がありません`); process.exit(1); }
  }
  return a;
}

/* ---------- Markdown（記事で使う範囲だけ） ---------- */
// まだ書かれていない記事へのリンクは、文字だけにする（書かれた時点で自動でリンクになる）
function renderMarkdown(md, esc, bySlug){
  const toc = [], faq = [];
  let n = 0;
  const inline = s => esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => {
      const own = u.match(/^\/media\/([a-z0-9-]+)\/$/);
      if(own && !bySlug[own[1]] && !['search', 'hub'].includes(own[1])) return t;
      const ext = /^https?:/.test(u) && !u.startsWith('https://freelanceanken.com');
      return `<a href="${u}"${ext ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`;
    });
  const lines = md.split('\n');
  const out = [];
  let i = 0, inFaq = false, faqQ = null, faqA = [];
  const flushFaq = () => { if(faqQ){ faq.push([faqQ, faqA.join(' ').replace(/<[^>]+>/g, '')]); } faqQ = null; faqA = []; };

  function block(stopAt){
    const html = [];
    while(i < lines.length){
      const line = lines[i];
      if(stopAt && line.trim() === ':::') { i++; break; }
      if(!line.trim()){ i++; continue; }
      let mm;
      if((mm = line.match(/^:::(\w+)\s*(.*)$/))){
        i++;
        const kind = mm[1], label = mm[2] || BOX[kind] || '';
        const inner = block(true);
        html.push(`<aside class="box box-${kind}">${label ? `<p class="box-label">${esc(label)}</p>` : ''}${inner}</aside>`);
        continue;
      }
      if((mm = line.match(/^(#{2,4})\s+(.+)$/))){
        const lv = mm[1].length, text = mm[2].trim();
        i++;
        if(lv === 2){
          flushFaq();
          inFaq = /よくある(ご)?質問|FAQ/.test(text);
          const id = 's' + (++n);
          toc.push([id, text]);
          html.push(`<h2 id="${id}">${inline(text)}</h2>`);
        }else{
          if(inFaq && lv === 3){ flushFaq(); faqQ = text.replace(/^Q[.．:：]?\s*/, ''); }
          html.push(`<h${lv}>${inline(text)}</h${lv}>`);
        }
        continue;
      }
      if(/^\s*[-*]\s+/.test(line)){
        const items = [];
        while(i < lines.length && /^\s*[-*]\s+/.test(lines[i])){ items.push(lines[i].replace(/^\s*[-*]\s+/, '')); i++; }
        html.push(`<ul>${items.map(t => `<li>${inline(t)}</li>`).join('')}</ul>`);
        continue;
      }
      if(/^\s*\d+[.)]\s+/.test(line)){
        const items = [];
        while(i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])){ items.push(lines[i].replace(/^\s*\d+[.)]\s+/, '')); i++; }
        html.push(`<ol>${items.map(t => `<li>${inline(t)}</li>`).join('')}</ol>`);
        continue;
      }
      if(/^\|/.test(line)){
        const rows = [];
        while(i < lines.length && /^\|/.test(lines[i])){ rows.push(lines[i]); i++; }
        const cells = r => r.replace(/^\||\|\s*$/g, '').split('|').map(c => c.trim());
        const hasHead = rows[1] && /^\|?\s*:?-{2,}/.test(rows[1]);
        const headRow = hasHead ? cells(rows[0]) : null;
        const bodyRows = (hasHead ? rows.slice(2) : rows).map(cells);
        html.push(`<div class="table-wrap"><table>${headRow ? `<thead><tr>${headRow.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead>` : ''}<tbody>${bodyRows.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
        continue;
      }
      if(/^>\s?/.test(line)){
        const q = [];
        while(i < lines.length && /^>\s?/.test(lines[i])){ q.push(lines[i].replace(/^>\s?/, '')); i++; }
        html.push(`<blockquote><p>${q.map(inline).join('<br>')}</p></blockquote>`);
        continue;
      }
      // 段落
      const p = [];
      while(i < lines.length && lines[i].trim() && !/^(#{2,4}\s|:::|\s*[-*]\s+|\s*\d+[.)]\s+|\||>)/.test(lines[i])){ p.push(lines[i].trim()); i++; }
      const ph = `<p>${p.map(inline).join('<br>')}</p>`;
      if(inFaq && faqQ) faqA.push(ph);
      html.push(ph);
    }
    return html.join('\n');
  }
  const html = block(false);
  flushFaq();
  return {html, toc, faq};
}
