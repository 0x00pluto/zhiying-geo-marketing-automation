(function () {
  var STYLES = [
    { id: 'bento',     file: 'bento.html',     label: '便当盒' },
    { id: 'minimal',   file: 'minimal.html',   label: '极简' },
    { id: 'saas',      file: 'saas.html',      label: 'SaaS' },
    { id: 'corporate', file: 'corporate.html', label: '政企' },
    { id: 'material',  file: 'material.html',  label: 'Material' },
    { id: 'brutal',    file: 'brutal.html',    label: '粗野' },
    { id: 'story',     file: 'story.html',     label: '叙事' },
    { id: 'magazine',  file: 'magazine.html',  label: '杂志' }
  ];

  var current = document.body.dataset.showcaseStyle;
  if (!current) return;

  document.body.classList.add('has-showcase-nav');

  var nav = document.createElement('nav');
  nav.className = 'showcase-nav';
  nav.setAttribute('aria-label', '风格切换');

  var linksHtml = STYLES.map(function (s) {
    var cls = s.id === current ? ' class="active"' : '';
    return '<a href="' + s.file + '"' + cls + '>' + s.label + '</a>';
  }).join('');

  nav.innerHTML =
    '<div class="showcase-nav-inner">' +
      '<a class="showcase-nav-home" href="index.html">← 总览</a>' +
      '<span class="showcase-nav-divider"></span>' +
      '<span class="showcase-nav-label">切换风格</span>' +
      '<div class="showcase-nav-links">' + linksHtml + '</div>' +
    '</div>';

  document.body.appendChild(nav);
})();
