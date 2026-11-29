/* v742 品牌候選樣張：只產生靜態小畫面，不連遊戲、不讀寫存檔。內容取自 app-experience-v739/data.js 既有片段。 */
(function () {
  'use strict';

  var LETTER = ['你好。', '信收到了。紅燈、公車，還有那個看不清臉的女孩，我讀了好幾遍。', '你該不會真的遇到日本妖怪了吧？', '天氣轉涼了，你也要注意身體。'];
  var POSTS = [
    { author: '川原直人', text: '突然想起以前的運動會。我跑接力掉了一隻鞋，還是跑完了。最後第幾名倒忘了，有人還記得嗎？' },
    { author: '匿名成員', text: '校門前的麵包店重新開張了。有人還記得放學時排隊買的那一款嗎？' },
    { author: '匿名成員', text: '週末回去看了操場。樹長高了，跑道卻比記憶裡短。' }
  ];
  var CHAT = [
    { me: true, text: '是川原嗎？剛看到你在校友社團的貼文。我們以前同班。突然聯絡你，不好意思。' },
    { me: false, text: '是你啊。真的好久不見。' },
    { me: false, text: '不會。我還在上班，可能回得慢一點。' },
    { me: true, text: '沒關係。想問你一些以前的事。' },
    { me: false, text: '小學的事？' }
  ];
  var PENDING = '嗯，快畢業那陣子。你還記得嗎？';

  var SCHEMES = [
    {
      id: 's1', title: '方案一　航空郵簡 × 告示板',
      idea: '筆友像一張摺好的航空郵簡：淡藍紙、郵戳圖標、紅藍斜紋只用在信紙邊。Connect 像社區告示板網站：炭黑頂欄、芥黃記號、白色貼文卡。一個安靜、一個明亮。',
      mailTabs: 'bottom-line',
      mail: [
        ['#23406b', '航空藍', '品牌、標題列、主要按鈕'],
        ['#e9f0f4', '郵簡淡藍', 'App底與信紙'],
        ['#1b2838', '墨', '正文'],
        ['#566a7d', '灰藍', '寄件地、時間等次要字'],
        ['#b3362f', '郵戳紅', '「未讀」郵戳與斜紋；不單獨表示狀態']
      ],
      connect: [
        ['#2b2a27', '炭', '網站頂欄、圖標底'],
        ['#e1ad2f', '芥黃', '品牌記號、目前分頁底線'],
        ['#ecebe6', '牆灰', '網站底'],
        ['#fffefb', '貼紙白', '貼文卡、對方訊息'],
        ['#f3d58a', '淡芥黃', '自己的訊息（深字）'],
        ['#3c6a4e', '苔綠', '連結與焦點框']
      ]
    },
    {
      id: 's2', title: '方案二　夜燈信箋 × 開放廣場',
      idea: '筆友是夜裡開著桌燈讀信：深靛外殼、燈金圖標、暖色信紙卡；圖標是一封帶著虛點路徑、從遠處飄來的信。Connect 是明亮開放的網站：白底、青綠頂線、雙對話泡泡。',
      mailTabs: 'top-seg',
      mail: [
        ['#1e2446', '夜靛', 'App外殼、列表底'],
        ['#e2b866', '燈金', '品牌記號、「未讀」緞帶'],
        ['#f4eddf', '燈下信紙', '閱讀頁信紙卡'],
        ['#2b2a33', '墨', '信紙上的正文'],
        ['#aab3d6', '霧藍', '深底上的次要字']
      ],
      connect: [
        ['#0b7377', '青綠', '品牌、頂線、自己的訊息'],
        ['#e3f1f0', '淺青', '目前分頁、搜尋框'],
        ['#ffffff', '白', '網站底與貼文'],
        ['#182a2c', '深青墨', '正文'],
        ['#eef2f2', '霧白', '對方訊息']
      ]
    },
    {
      id: 's3', title: '方案三　郵票齒孔 × 圓桌',
      idea: '筆友像貼在信封角的郵票：齒孔邊圖標、林綠標題、紙色底，最貼近目前的紙墨畫面。Connect 是圍坐聊天的圓桌：紫色、膠囊分頁、圓角大卡片與膠囊對話泡泡。',
      mailTabs: 'bottom-icon',
      mail: [
        ['#35604f', '林綠', '品牌、標題列、主要按鈕'],
        ['#eef0e9', '紙', 'App底與信紙'],
        ['#22302a', '墨', '正文'],
        ['#5e6d64', '苔灰', '次要字'],
        ['#8a3b62', '梅紫', '「未讀」記號（附文字）']
      ],
      connect: [
        ['#4f43b0', '紫', '品牌、頂欄、自己的訊息'],
        ['#ecebfb', '淡紫', '目前分頁、圖標線'],
        ['#f7f6fb', '霧白紫', '網站底'],
        ['#221f3a', '深紫墨', '正文'],
        ['#ffffff', '白', '貼文卡、對方訊息']
      ]
    }
  ];

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function icon(id, cls) { return '<svg class="' + (cls || 'ui') + '" viewBox="0 0 24 24" aria-hidden="true"><use href="#' + id + '"/></svg>'; }
  function tile(id, cls) { return '<svg class="' + (cls || 'tile') + '" viewBox="0 0 48 48" aria-hidden="true"><use href="#' + id + '"/></svg>'; }
  function connectWord(cls) { return '<svg class="cword ' + (cls || '') + '" viewBox="-6 -18 312 64" role="img" aria-label="Connect"><use href="#connect-word" x="-6" y="-18" width="312" height="64"/></svg>'; }
  function mailWord(s) { return '<span class="mword mword-' + s.id + '">來自遠方</span>'; }

  /* ---------- 識別板 ---------- */
  function swatches(list) {
    return '<ul class="swatches">' + list.map(function (c) {
      return '<li><span class="chip" style="background:' + c[0] + '"></span><b>' + esc(c[1]) + '</b><code>' + c[0] + '</code><small>' + esc(c[2]) + '</small></li>';
    }).join('') + '</ul>';
  }
  function sizes(id) {
    return '<div class="sizes">' + ['light', 'dark'].map(function (bg) {
      return '<div class="size-row ' + bg + '"><span class="bg-label">' + (bg === 'light' ? '淺底' : '深底') + '</span>' +
        tile(id, 'tile t96') + tile(id, 'tile t48') + tile(id, 'tile t24') + '<span class="px">96／48／24px</span></div>';
    }).join('') + '</div>';
  }
  function board(s) {
    return '<div class="board">' +
      '<div class="brand-card mail-card ' + s.id + '"><h4>筆友 App</h4>' +
        '<div class="lockups"><div class="lockup light">' + tile(s.id + '-mail', 'tile t56') + mailWord(s) + '</div>' +
        '<div class="lockup dark">' + tile(s.id + '-mail', 'tile t56') + mailWord(s) + '</div></div>' +
        sizes(s.id + '-mail') + swatches(s.mail) + '</div>' +
      '<div class="brand-card connect-card ' + s.id + '"><h4>社群網站</h4>' +
        '<div class="lockups"><div class="lockup light">' + tile(s.id + '-connect', 'tile t56') + connectWord() + '</div>' +
        '<div class="lockup dark">' + tile(s.id + '-connect', 'tile t56') + connectWord() + '</div></div>' +
        sizes(s.id + '-connect') + swatches(s.connect) + '</div>' +
      '</div>';
  }

  /* ---------- 小畫面：筆友 ---------- */
  function unreadMark(s) {
    if (s.id === 's1') return '<span class="unread stamp">未讀</span>';
    if (s.id === 's2') return '<span class="unread ribbon">未讀</span>';
    return '<span class="unread chipmark"><i aria-hidden="true"></i>未讀</span>';
  }
  function mailTabs(s) {
    var tabs = [['i-inbox', '來信', true], ['i-draft', '草稿', false], ['i-sent', '寄出', false]];
    return '<nav class="m-tabs ' + s.mailTabs + '" aria-label="信件分頁">' + tabs.map(function (t) {
      return '<button type="button"' + (t[2] ? ' aria-current="page" class="on"' : '') + '>' + (s.mailTabs === 'bottom-icon' ? icon(t[0]) : '') + '<span>' + t[1] + '</span>' + (t[0] === 'i-inbox' ? '<span class="tab-dot" aria-label="有未讀"></span>' : '') + '</button>';
    }).join('') + '</nav>';
  }
  function mailHead(s, mode) {
    if (mode === 'list') {
      return '<header class="m-head">' + tile(s.id + '-mail', 'tile t28') + '<span class="m-title">' + mailWord(s) + '</span>' +
        '<button type="button" class="ib" aria-label="收起信件">' + icon('i-close') + '</button></header>';
    }
    return '<header class="m-head read">' +
      '<button type="button" class="ib" aria-label="返回信件">' + icon('i-back') + '</button>' +
      '<span class="m-title"><b>台灣的筆友</b><small>台灣 → 東京</small></span>' +
      '<button type="button" class="act">' + icon('i-reply') + '<span>回覆</span></button></header>';
  }
  function mailList(s) {
    var row = '<button type="button" class="m-row is-unread">' +
      '<span class="m-av" aria-hidden="true">' + tile(s.id + '-mail', 'tile t36') + '</span>' +
      '<span class="m-copy"><span class="m-line"><b>台灣的筆友</b>' + unreadMark(s) + '</span>' +
      '<span class="m-sub">台灣 → 東京</span>' +
      '<span class="m-prev">' + esc(LETTER[0] + LETTER[1]) + '</span></span></button>';
    var top = s.mailTabs === 'top-seg';
    return '<div class="phone">' + mailHead(s, 'list') + (top ? mailTabs(s) : '') +
      '<div class="scroll m-list" tabindex="0" aria-label="來信列表">' + row + '</div>' +
      (top ? '' : mailTabs(s)) + '</div>';
  }
  function mailRead(s) {
    return '<div class="phone">' + mailHead(s, 'read') +
      '<div class="scroll m-read" tabindex="0" aria-label="來信全文"><article class="paper">' +
      (s.id === 's1' ? '<div class="airmail" aria-hidden="true"></div>' : '') +
      (s.id === 's3' ? tile('s3-mail', 'tile t28 paper-stamp') : '') +
      LETTER.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
      '</article></div></div>';
  }

  /* ---------- 小畫面：Connect ---------- */
  function siteBar(s, active) {
    var tabs = [['i-group', '社團'], ['i-search', '搜尋'], ['i-chat', '訊息']];
    return '<header class="c-bar">' + tile(s.id + '-connect', 'tile t32') + connectWord('bar-word') +
      '<nav class="c-tabs" aria-label="Connect">' + tabs.map(function (t) {
        return '<button type="button"' + (t[1] === active ? ' aria-current="page" class="on"' : '') + '>' + icon(t[0]) + '<span>' + t[1] + '</span></button>';
      }).join('') + '</nav>' +
      '<button type="button" class="ib" aria-label="收起">' + icon('i-close') + '</button></header>';
  }
  function avatar(name) {
    if (name === '川原直人') return '<span class="c-av named" aria-hidden="true">川</span>';
    return '<span class="c-av anon" aria-hidden="true">' + icon('i-group') + '</span>';
  }
  function siteFeed(s) {
    var posts = POSTS.map(function (p) {
      return '<article class="c-post"><header>' + avatar(p.author) + '<span><b>' + esc(p.author) + '</b><small>校友社團</small></span></header><p>' + esc(p.text) + '</p>' +
        '<footer><button type="button" class="c-link" aria-pressed="false">' + icon('i-like') + '<span>讚</span></button>' +
        '<button type="button" class="c-link">' + icon('i-comment') + '<span>留言</span></button>' +
        (p.author === '川原直人' ? '<button type="button" class="c-story">' + icon('i-chat') + '<span>開始對話</span></button>' : '') +
        '</footer></article>';
    }).join('');
    return '<div class="site">' + siteBar(s, '社團') +
      '<div class="c-body"><aside class="c-side" aria-label="社團">' +
        '<button type="button" class="c-group on" aria-current="true">' + icon('i-group') + '<span>校友社團</span></button></aside>' +
      '<div class="scroll c-feed" tabindex="0" aria-label="校友社團貼文"><h3 class="c-h">校友社團</h3>' + posts + '</div></div></div>';
  }
  function siteChat(s) {
    var prev = null;
    var msgs = CHAT.map(function (m) {
      var head = (!m.me && prev !== 'other') ? '<span class="who">川原直人</span>' : '';
      prev = m.me ? 'me' : 'other';
      return '<div class="msg ' + (m.me ? 'me' : 'other') + '">' + head + '<p class="bubble"><span class="sr">' + (m.me ? '我說：' : '川原直人說：') + '</span>' + esc(m.text) + '</p></div>';
    }).join('');
    return '<div class="site">' + siteBar(s, '訊息') +
      '<div class="c-chat"><header class="c-thread"><button type="button" class="ib" aria-label="返回">' + icon('i-back') + '</button>' + avatar('川原直人') + '<b>川原直人</b><small>私人訊息</small></header>' +
      '<div class="scroll c-msgs" tabindex="0" aria-label="與川原直人的訊息紀錄">' + msgs + '</div>' +
      '<div class="c-compose"><div class="pending"><small>我的待送出訊息</small><span>' + esc(PENDING) + '</span></div>' +
      '<button type="button" class="send">送出訊息</button></div></div></div>';
  }

  function frame(s, kind, body, cap) {
    var bg = kind === 'mail' ? 'desk' : 'laptop';
    return '<figure class="shot"><div class="stage"><div class="frame ' + kind + ' ' + s.id + '"><div class="cg ' + bg + '" role="img" aria-label="' + (bg === 'desk' ? '東京的書桌前，雨天（既有CG）' : '東京的房間，筆電前（既有CG候選）') + '"></div>' + body + '</div></div>' +
      '<figcaption>' + cap + '<span class="scale-note"></span></figcaption></figure>';
  }

  function section(s) {
    return '<section class="scheme ' + s.id + '" aria-labelledby="h-' + s.id + '">' +
      '<h2 id="h-' + s.id + '">' + esc(s.title) + ' <em>Proposed</em></h2>' +
      '<p class="idea">' + esc(s.idea) + '</p>' + board(s) +
      '<h3 class="row-title">在遊戲畫面裡的樣子</h3>' +
      '<div class="shots">' +
        frame(s, 'mail', mailList(s), '來自遠方：來信列表（捲動區只有列表）') +
        frame(s, 'mail', mailRead(s), '來自遠方：讀信（返回、回覆在同一列）') +
        frame(s, 'connect', siteFeed(s), 'Connect：社團貼文（電腦場景，網站比例）') +
        frame(s, 'connect', siteChat(s), 'Connect：私人訊息（左對方、右自己）') +
      '</div></section>';
  }

  document.getElementById('schemes').innerHTML = SCHEMES.map(section).join('');

  /* ---------- 尺寸／字級切換與等比縮放 ---------- */
  var SIZES = { 568: [568, 320], 844: [844, 390] };
  var state = { size: '568', text: 'large' };
  try { var saved = JSON.parse(localStorage.getItem('amako-brand-v742') || 'null'); if (saved && SIZES[saved.size]) state = saved; } catch (e) { /* 無儲存也能正常顯示 */ }

  function fit() {
    var wh = SIZES[state.size];
    document.querySelectorAll('.stage').forEach(function (st) {
      var f = st.firstElementChild;
      var avail = st.parentElement.clientWidth;
      var k = Math.min(1, avail / wh[0]);
      f.style.width = wh[0] + 'px'; f.style.height = wh[1] + 'px';
      f.style.transform = 'scale(' + k + ')';
      st.style.width = (wh[0] * k) + 'px'; st.style.height = (wh[1] * k) + 'px';
      var note = st.parentElement.querySelector('.scale-note');
      note.textContent = k < 1 ? '（頁面較窄，縮放 ' + Math.round(k * 100) + '%）' : '（實際像素）';
    });
    /* 對話一開啟就停在最新訊息，和一般通訊軟體相同 */
    document.querySelectorAll('.c-msgs').forEach(function (el) { el.scrollTop = el.scrollHeight; });
  }
  function apply() {
    document.body.classList.toggle('large', state.text === 'large');
    document.body.classList.toggle('normal', state.text !== 'large');
    document.body.dataset.size = state.size;
    document.querySelectorAll('[data-size]').forEach(function (b) { if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', String(b.dataset.size === state.size)); });
    document.querySelectorAll('[data-text]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.text === state.text)); });
    try { localStorage.setItem('amako-brand-v742', JSON.stringify(state)); } catch (e) { /* 忽略 */ }
    fit();
  }
  document.querySelector('.controls').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.size) state.size = b.dataset.size;
    if (b.dataset.text) state.text = b.dataset.text;
    apply();
  });
  window.addEventListener('resize', fit);
  apply();
})();
