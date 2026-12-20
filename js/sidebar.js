/* ぱそトレ！ 右サイドバー（2026-12-17 全記事・ハブ展開）
   sitemap.xml の [INDEX] コメントから、検索候補とカテゴリ記事を生成する。
   読み込みに失敗したら、検索とカテゴリの枠ごと非表示にする（空枠を残さない）。 */
(function () {
    'use strict';

    var aside = document.querySelector('.sidebar');
    if (!aside) return;

    var searchBox = aside.querySelector('.sidebar-search');
    var categoryBox = aside.querySelector('.sidebar-category');
    var input = document.getElementById('sidebar-search-input');
    var results = document.getElementById('sidebar-search-results');
    var categoryList = document.getElementById('sidebar-category-list');
    var category = aside.dataset.category || '';
    var currentPage = location.pathname.split('/').pop();

    /* 「一覧を見る」はhubの記事一覧（2カラムのカード並び）へ直接飛ばす */
    var moreLink = aside.querySelector('.sidebar-category__more');
    if (moreLink && moreLink.getAttribute('href').indexOf('#') === -1) {
        moreLink.setAttribute('href', moreLink.getAttribute('href') + '#dynamic-sitemap-index');
    }



    /* おすすめ記事（固定枠・JS管理 2026-12-18）
       差し替えはこの配列だけを編集する。 */
    var recommendItems = [
        { href: 'column-typing-record.html', img: 'img/sidebar-recommend-record.jpg',
          title: 'タイピング練習の記録表をExcelで作る' },
        { href: 'guide-typing.html', img: 'img/sidebar-recommend-typing.jpg',
          title: 'タイピングの基本と上達のコツ' }
    ];
    var popularBox = aside.querySelector('.sidebar-popular');
    if (popularBox && !aside.querySelector('.sidebar-recommend')) {
        var recBox = document.createElement('section');
        recBox.className = 'sidebar-box sidebar-recommend';
        recBox.innerHTML = '<h2 class="sidebar-box__title">おすすめ記事</h2>' +
            recommendItems.map(function (it) {
                return '<a class="sidebar-card" href="' + it.href + '">' +
                    '<img src="' + it.img + '" alt="" style="flex:0 0 84px;width:84px;height:62px;object-fit:cover;border-radius:8px;">' +
                    '<span class="sidebar-card__title">' + it.title + '</span></a>';
            }).join('');
        popularBox.after(recBox);
    }

    /* SNSリンク：文字をアイコンだけに差し替える（2026-12-17 tak指示）
       HTMLは全ページ共通のまま、JSとCSSだけで完結させる。
       noteは公式ロゴ形状を無理に似せず、メモ帳のシンプルな形にする。 */
    var snsIcons = {
        'x.com': {
            label: 'X（旧Twitter）',
            svg: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3l-4.9-6.4L6.4 22H3.3l7.3-8.3L2.8 2h6.4l4.4 5.9L18.9 2zm-1.1 18h1.7L7.1 3.9H5.3L17.8 20z"/></svg>'
        },
        'instagram.com': {
            label: 'Instagram',
            svg: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="0.6" fill="currentColor" stroke="none"/></svg>'
        },
        'youtube.com': {
            label: 'YouTube',
            svg: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" fill-rule="evenodd" d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.3 5 12 5 12 5s-6.3 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8c1.5.4 7.8.4 7.8.4s6.3 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15.2V8.8L15.5 12 10 15.2z"/></svg>'
        },
        'note.com': {
            label: 'note',
            svg: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4.5"/></svg>'
        }
    };

    aside.querySelectorAll('.sidebar-profile__sns a').forEach(function (link) {
        var host = '';
        try { host = new URL(link.href).hostname.replace(/^www\./, ''); } catch (e) { return; }
        var icon = snsIcons[host];
        if (!icon) return;
        link.innerHTML = icon.svg;
        link.setAttribute('aria-label', icon.label);
        link.setAttribute('title', icon.label);
        link.classList.add('sidebar-profile__sns-icon');
    });

    var systemPages = ['index.html', 'play.html', 'test.html', 'about.html', 'contact.html', 'privacy.html', ''];

    function hideDynamicBoxes() {
        if (searchBox) searchBox.style.display = 'none';
        if (categoryBox) categoryBox.style.display = 'none';
    }

    fetch('./sitemap.xml')
        .then(function (res) {
            if (!res.ok) throw new Error('sitemap load failed');
            return res.text();
        })
        .then(function (rawText) {
            var articles = [];
            var blocks = rawText.match(/<url>([\s\S]*?)<\/url>/g) || [];
            blocks.forEach(function (block) {
                var locMatch = block.match(/<loc>(.*?)<\/loc>/);
                var metaMatch = block.match(/<!--\s*\[INDEX\]\s*(.*?)\s*\|\s*(.*?)\s*-->/);
                if (!locMatch || !metaMatch) return;
                var filename = locMatch[1].split('/').pop() || '';
                if (systemPages.indexOf(filename) !== -1 || filename.indexOf('hub-') === 0) return;
                articles.push({
                    url: filename,
                    title: metaMatch[1].trim(),
                    category: metaMatch[2].trim()
                });
            });
            if (!articles.length) throw new Error('no articles');

            if (categoryList && !category) {
                var cats={}; articles.forEach(function(a){(cats[a.category]=cats[a.category]||[]).push(a);});
                Object.keys(cats).forEach(function(c){cats[c].slice(-2).forEach(function(a){var l=document.createElement('a');l.className='sidebar-category__item';l.href=a.url;l.textContent=a.title;categoryList.appendChild(l);});});
                var h=categoryBox&&categoryBox.querySelector('h2,h3'); if(h)h.textContent='カテゴリ別 最新記事';
                if(moreLink)moreLink.style.display='none';
            }
            /* カテゴリ記事：同じカテゴリの全件（今の記事は除く） */
            if (categoryList && category) {
                /* PCスキルは windows / word / excel をまとめて出す */
                var categoryGroup = category === 'pcskills'
                    ? ['windows', 'word', 'excel']
                    : [category];
                var sameCategory = articles.filter(function (a) {
                    return categoryGroup.indexOf(a.category) !== -1 && a.url !== currentPage;
                });
                if (!sameCategory.length && categoryBox) {
                    categoryBox.style.display = 'none';
                } else {
                    sameCategory.forEach(function (a) {
                        var link = document.createElement('a');
                        link.className = 'sidebar-category__item';
                        link.href = a.url;
                        link.textContent = a.title;
                        categoryList.appendChild(link);
                    });
                }
            }

            /* 検索：タイトルに含まれる記事を最大8件、その場に出す */
            if (input && results) {
                input.addEventListener('input', function () {
                    var query = input.value.trim().toLowerCase();
                    results.innerHTML = '';
                    if (!query) return;
                    var hits = articles.filter(function (a) {
                        return a.title.toLowerCase().indexOf(query) !== -1;
                    }).slice(0, 8);
                    if (!hits.length) {
                        var none = document.createElement('li');
                        none.className = 'sidebar-search__none';
                        none.textContent = '該当する記事がありません';
                        results.appendChild(none);
                        return;
                    }
                    hits.forEach(function (a) {
                        var li = document.createElement('li');
                        li.className = 'sidebar-search__item';
                        var link = document.createElement('a');
                        link.href = a.url;
                        link.textContent = a.title;
                        li.appendChild(link);
                        results.appendChild(li);
                    });
                });
            }
        })
        .catch(hideDynamicBoxes);
})();
