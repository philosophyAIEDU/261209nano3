/*!
 * Living Textbook — 학생용 교재 플레이어 (의존성 없음, 오프라인 동작)
 * 필로소피 AI 교육 · 살아 움직이는 교재
 * - 데이터: <script type="application/json" id="lt-data"> 안의 교재 JSON
 * - AI API 호출 기능과 API Key 입력 기능이 없습니다.
 * - 모든 텍스트는 textContent로만 표시합니다(HTML 삽입 없음).
 */
(function () {
  'use strict'
  var raw = document.getElementById('lt-data')
  if (!raw) return
  var tb
  try { tb = JSON.parse(raw.textContent || '{}') } catch (e) { document.body.textContent = '교재 데이터를 읽을 수 없습니다.'; return }

  var css = [
    ':root{--navy:#172B4D;--gold:#DDB76B;--ivory:#FAF8F3;--lav:#EDE9F7;--teal:#4C9C93;--ink:#26354A}',
    '*{box-sizing:border-box}body{margin:0;background:var(--ivory);color:var(--ink);font-family:"Pretendard Variable",Pretendard,-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;word-break:keep-all;line-height:1.6}',
    'button{font:inherit;cursor:pointer}:focus-visible{outline:3px solid var(--gold);outline-offset:2px}',
    '.lt-top{background:var(--navy);color:#fff;padding:20px 20px 0}.lt-top h1{margin:0;font-size:24px}.lt-top p{margin:4px 0 0;color:#ffffffb3;font-size:14px}',
    '.lt-scenes{display:flex;gap:6px;overflow-x:auto;padding:14px 0 0}.lt-scenes button{border:0;border-radius:10px 10px 0 0;padding:8px 14px;background:#ffffff1a;color:#fff;white-space:nowrap}.lt-scenes button[aria-selected=true]{background:var(--ivory);color:var(--navy);font-weight:700}',
    '.lt-wrap{max-width:1180px;margin:0 auto;padding:16px}',
    '.lt-modes{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}.lt-modes button{border:1px solid #172b4d26;background:#fff;border-radius:999px;padding:6px 14px;color:var(--navy);font-weight:600;font-size:14px}.lt-modes button[aria-pressed=true]{background:var(--navy);color:#fff}',
    '.lt-grid{display:grid;gap:16px;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr)}@media(max-width:860px){.lt-grid{grid-template-columns:1fr}}',
    '.lt-card{background:#fff;border:1px solid #172b4d1a;border-radius:16px;padding:16px;box-shadow:0 1px 2px #172b4d0f,0 4px 16px #172b4d0f}',
    '.lt-stage{position:relative;width:100%;overflow:hidden;border-radius:14px;background:#F4F1EA;border:1px solid #172b4d1a;touch-action:none;user-select:none}',
    '.lt-layer{position:absolute;pointer-events:none;transition:left .35s,top .35s}.lt-layer img{width:100%;height:100%;display:block}',
    '.lt-layer.sel img{filter:drop-shadow(0 0 6px #DDB76B)}.lt-layer.drag{cursor:grab;transition:none}.lt-layer.ok img{filter:drop-shadow(0 0 5px #4C9C93)}',
    '.lt-hot{position:absolute;border:2px dashed var(--teal);background:#4c9c9322;border-radius:8px}.lt-hot.circle{border-radius:50%}.lt-hot.on{border-color:var(--gold);background:#ddb76b55}',
    '.lt-tray{position:absolute;inset:auto 0 0 0;height:0}',
    '.lt-target{position:absolute;inset:0;pointer-events:none;opacity:.18;filter:grayscale(1)}',
    '.lt-info h2{margin:0;color:var(--navy);font-size:20px}.lt-info .en{color:#26354a99;font-size:14px}.lt-info h3{font-size:13px;color:#C99D45;margin:14px 0 4px}',
    '.lt-chip{display:inline-block;border-radius:999px;padding:2px 10px;font-size:12px;font-weight:700;background:#F6EBD3;color:var(--navy)}.lt-chip.ai{background:var(--teal);color:#fff}',
    '.lt-btn{border:1px solid #172b4d26;background:#fff;border-radius:10px;padding:7px 12px;color:var(--navy);font-weight:600;font-size:14px}.lt-btn.pri{background:var(--navy);color:#fff;border-color:var(--navy)}',
    '.lt-q button.ch{display:block;width:100%;text-align:left;margin:6px 0;border:1px solid #172b4d26;background:#fff;border-radius:10px;padding:8px 12px}.lt-q button.ch.right{background:#E7F3F1;border-color:var(--teal)}.lt-q button.ch.wrong{background:#FEF2F2;border-color:#fca5a5}',
    '.lt-msg{margin-top:10px;border-radius:10px;padding:10px 12px;font-size:14px}.lt-msg.ok{background:#E7F3F1;color:#357168}.lt-msg.hint{background:#FFF7ED;color:#7c2d12}',
    'textarea{width:100%;min-height:96px;border:1px solid #172b4d26;border-radius:10px;padding:10px;font:inherit}',
    'input[type=range]{width:100%;accent-color:var(--gold)}',
    '.lt-foot{color:#26354a99;font-size:12px;text-align:center;padding:24px 16px}',
    '.lt-cmp{position:relative;overflow:hidden;border-radius:14px;border:1px solid #172b4d1a;background:#fff}.lt-cmp img{display:block;width:100%}.lt-cmp .top{position:absolute;inset:0}.lt-cmp .bar{position:absolute;top:0;bottom:0;width:2px;background:var(--gold)}',
    '.lt-zoom{position:relative;overflow:hidden;border-radius:14px;border:1px solid #172b4d1a;background:#fff;touch-action:none}.lt-zoom .in{position:absolute;inset:0;transition:transform .3s}.lt-zoom img{width:100%;height:100%;object-fit:contain}',
    '.lt-pin{position:absolute;width:22px;height:22px;margin:-22px 0 0 -11px;border-radius:50% 50% 50% 0;transform-origin:bottom center;background:#dc2626;border:2px solid #fff;padding:0}',
    '.lt-narr{background:var(--lav);border-radius:12px;padding:10px 14px;margin-bottom:12px;color:var(--navy)}',
    '.lt-review{background:#F6EBD3;color:var(--navy);font-size:13px;padding:8px 16px;text-align:center}',
  ].join('\n')
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st)

  function el(tag, attrs, kids) {
    var e = document.createElement(tag)
    if (attrs) for (var k in attrs) {
      if (k === 'text') e.textContent = attrs[k]
      else if (k === 'class') e.className = attrs[k]
      else if (k === 'style') e.setAttribute('style', attrs[k])
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k])
      else e.setAttribute(k, attrs[k])
    }
    ;(kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c) })
    return e
  }
  function safeUrl(u) { return /^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : null }
  function provText(p) {
    if (!p) return ''
    if (p.kind === 'ai') return '실제 AI 생성 · ' + p.model + ' · ' + p.task
    if (p.kind === 'example') return '설명용 예제 (AI 생성 아님)'
    if (p.kind === 'upload') return '직접 업로드한 이미지'
    return '직접 편집한 결과'
  }

  /* ── 알파 채널 기반 클릭 판정 ── */
  var alphaCache = {}
  function preload(src) {
    if (alphaCache[src]) return
    alphaCache[src] = 'loading'
    var img = new Image()
    img.onload = function () {
      var s = Math.min(1, 256 / Math.max(img.naturalWidth || 256, img.naturalHeight || 256))
      var w = Math.max(1, Math.round((img.naturalWidth || 256) * s)), h = Math.max(1, Math.round((img.naturalHeight || 256) * s))
      var c = document.createElement('canvas'); c.width = w; c.height = h
      var ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, w, h)
      try { alphaCache[src] = { w: w, h: h, d: ctx.getImageData(0, 0, w, h).data } } catch (e) { alphaCache[src] = 'opaque' }
    }
    img.src = src
  }
  function hit(layers, px, py, ex, aspect, pos) {
    for (var i = layers.length - 1; i >= 0; i--) {
      var l = layers[i]; if (!l.visible) continue
      var p = pos ? pos[l.id] : { x: l.x, y: l.y }
      var cx = p.x + (l.explodeDx || 0) * ex + l.w / 2, cy = p.y + (l.explodeDy || 0) * ex + l.h / 2
      var r = -(l.rotation || 0) * Math.PI / 180
      var dx = (px - cx) * aspect, dy = py - cy
      var u = ((dx * Math.cos(r) - dy * Math.sin(r)) / aspect) / l.w + 0.5
      var v = (dx * Math.sin(r) + dy * Math.cos(r)) / l.h + 0.5
      if (u < 0 || v < 0 || u > 1 || v > 1) continue
      var c = alphaCache[l.src]
      if (!c || c === 'loading') continue
      if (c === 'opaque') return l.id
      var x = Math.min(c.w - 1, Math.floor(u * c.w)), y = Math.min(c.h - 1, Math.floor(v * c.h))
      if (c.d[(y * c.w + x) * 4 + 3] > 24) return l.id
    }
    return null
  }
  function home(l) { return l.home || { x: 0, y: 0, w: 1, h: 1 } }

  /* ── 상태 ── */
  var sceneIdx = 0, mode = null
  var root = el('div')
  document.body.appendChild(root)

  function modesFor(s) {
    var m = []
    var hasStage = (s.layers && s.layers.length) || s.base
    if (hasStage && ((s.layers && s.layers.some(function (l) { return !l.isBackground })) || (s.hotspots && s.hotspots.length))) m.push(['explore', '탐구'])
    else if (s.base && !s.compare) m.push(['explore', '보기'])
    if (s.layers && s.layers.length > 1) m.push(['explode', '분해'])
    if (s.layers && s.layers.some(function (l) { return l.assemble && !l.isBackground })) m.push(['assemble', '조립'])
    if (s.compare && s.base) m.push(['compare', '비교'])
    if ((s.zoomNotes && s.zoomNotes.length) || s.kind === 'zoom') m.push(['zoom', '확대 탐구'])
    if (s.questions && s.questions.length) m.push(['think', '사고력'])
    var qs = allQuiz(s); if (qs.length) m.push(['quiz', '퀴즈'])
    return m
  }
  function allQuiz(s) {
    var q = (s.quiz || []).slice()
    ;(s.layers || []).forEach(function (l) { if (l.info && l.info.quiz) q.push(l.info.quiz) })
    ;(s.hotspots || []).forEach(function (h) { if (h.info && h.info.quiz) q.push(h.info.quiz) })
    return q
  }

  function render() {
    root.textContent = ''
    var s = tb.scenes[sceneIdx]
    var modes = modesFor(s)
    if (!mode || !modes.some(function (m) { return m[0] === mode })) mode = modes.length ? modes[0][0] : null
    var top = el('header', { class: 'lt-top' }, [
      el('h1', { text: tb.title || '교재' }),
      el('p', { text: [tb.major, tb.course].filter(Boolean).join(' · ') + (tb.description ? ' — ' + tb.description : '') }),
    ])
    if (tb.scenes.length > 1) {
      var tabs = el('div', { class: 'lt-scenes', role: 'tablist', 'aria-label': '장면' })
      tb.scenes.forEach(function (sc, i) { tabs.appendChild(el('button', { role: 'tab', 'aria-selected': String(i === sceneIdx), text: (i + 1) + '. ' + sc.title, onclick: function () { sceneIdx = i; mode = null; render() } })) })
      top.appendChild(tabs)
    } else top.appendChild(el('div', { style: 'height:16px' }))
    root.appendChild(top)
    if (tb.reviewNote) root.appendChild(el('div', { class: 'lt-review', text: tb.reviewNote }))
    var wrap = el('main', { class: 'lt-wrap' })
    if (s.narrative) wrap.appendChild(el('div', { class: 'lt-narr', text: s.narrative }))
    var mb = el('div', { class: 'lt-modes', role: 'toolbar', 'aria-label': '학습 모드' })
    modes.forEach(function (m) { mb.appendChild(el('button', { 'aria-pressed': String(m[0] === mode), text: m[1], onclick: function () { mode = m[0]; render() } })) })
    wrap.appendChild(mb)
    var body = el('div')
    wrap.appendChild(body)
    root.appendChild(wrap)
    root.appendChild(el('footer', { class: 'lt-foot' }, [
      el('div', { text: 'Living Textbook · 필로소피 AI 교육 — AI에 사고를 맡기지 않고 AI로 사고를 확장합니다.' }),
      el('div', { text: '이 교재는 인터넷 연결이나 AI 호출 없이 동작합니다. 이미지 출처는 각 요소 설명에 표시됩니다.' }),
    ]))
    if (mode === 'explore' || mode === 'explode') renderStage(body, s, mode)
    else if (mode === 'assemble') renderAssemble(body, s)
    else if (mode === 'compare') renderCompare(body, s)
    else if (mode === 'zoom') renderZoom(body, s)
    else if (mode === 'think') renderThink(body, s)
    else if (mode === 'quiz') renderQuiz(body, allQuiz(s))
  }

  function stageBox(s) {
    var aspect = (s.base && s.base.width && s.base.height) ? s.base.width / s.base.height : (s.aspect || 4 / 3)
    var box = el('div', { class: 'lt-stage', style: 'aspect-ratio:' + aspect })
    return { box: box, aspect: aspect }
  }
  function layerEl(l, x, y) {
    var d = el('div', { class: 'lt-layer', style: 'left:' + x * 100 + '%;top:' + y * 100 + '%;width:' + l.w * 100 + '%;height:' + l.h * 100 + '%;transform:rotate(' + (l.rotation || 0) + 'deg);opacity:' + (l.visible ? 1 : 0) })
    d.appendChild(el('img', { src: l.src, alt: (l.info && l.info.name) || '', draggable: 'false' }))
    return d
  }

  function infoPanel(info, prov) {
    var p = el('div', { class: 'lt-card lt-info', 'aria-live': 'polite' })
    if (!info) { p.appendChild(el('p', { text: mode === 'explore' ? '그림 속 요소를 눌러 설명을 확인해 보세요.' : '슬라이더를 움직여 구성 요소를 분해해 보세요.' })); return p }
    p.appendChild(el('h2', { text: info.name || '' }))
    if (info.englishName) p.appendChild(el('div', { class: 'en', text: info.englishName }))
    if (prov) p.appendChild(el('div', { style: 'margin-top:6px' }, [el('span', { class: 'lt-chip' + (prov.kind === 'ai' ? ' ai' : ''), text: provText(prov) })]))
    function sec(t, v) { if (v) { p.appendChild(el('h3', { text: t })); p.appendChild(el('p', { text: v, style: 'margin:0;white-space:pre-wrap' })) } }
    sec('기본 설명', info.basic)
    if (info.advanced) {
      var adv = el('p', { text: info.advanced, style: 'margin:0;display:none;white-space:pre-wrap' })
      p.appendChild(el('h3', { text: '심화 설명' }))
      p.appendChild(el('button', { class: 'lt-btn', text: '심화 설명 보기', onclick: function (e) { adv.style.display = 'block'; e.target.remove() } }))
      p.appendChild(adv)
    }
    sec('관련 개념', info.related)
    if (info.links) {
      var links = String(info.links).split(/\s+/).map(safeUrl).filter(Boolean)
      if (links.length) { p.appendChild(el('h3', { text: '참고자료' })); links.forEach(function (u) { p.appendChild(el('div', {}, [el('a', { href: u, target: '_blank', rel: 'noopener noreferrer', text: u })])) }) }
    }
    sec('탐구 질문', info.inquiry)
    if (info.openQuestion) { p.appendChild(el('h3', { text: '생각해 보기' })); p.appendChild(el('p', { text: info.openQuestion, style: 'margin:0' })); p.appendChild(el('textarea', { 'aria-label': '나의 생각' })) }
    if (info.quiz) { p.appendChild(el('h3', { text: '확인 퀴즈' })); p.appendChild(quizEl(info.quiz)) }
    return p
  }

  function renderStage(body, s, m) {
    var g = el('div', { class: 'lt-grid' }), left = el('div'), right = el('div')
    var sb = stageBox(s), box = sb.box, ex = 0, sel = null, selHot = null
    var layers = s.layers || []
    layers.forEach(function (l) { preload(l.src) })
    function draw() {
      box.textContent = ''
      var sc = el('div', { style: 'position:absolute;inset:0;transition:transform .35s;transform:scale(' + (1 - 0.4 * ex) + ')' })
      box.appendChild(sc)
      if (s.base) sc.appendChild(el('img', { src: s.base.src, alt: s.title, style: 'position:absolute;inset:0;width:100%;height:100%;object-fit:fill;display:block' }))
      layers.forEach(function (l) { var d = layerEl(l, l.x + (l.explodeDx || 0) * ex, l.y + (l.explodeDy || 0) * ex); if (l.id === sel) d.classList.add('sel'); sc.appendChild(d) })
      if (m === 'explore') (s.hotspots || []).forEach(function (h) {
        var b
        if (h.shape === 'polygon') {
          var pts = []; for (var i = 0; i < h.points.length; i += 2) pts.push(h.points[i] * 100 + '% ' + h.points[i + 1] * 100 + '%')
          b = el('button', { class: 'lt-hot' + (selHot === h.id ? ' on' : ''), 'aria-label': h.info.name, style: 'inset:0;border:0;border-radius:0;clip-path:polygon(' + pts.join(',') + ')' })
        } else b = el('button', { class: 'lt-hot' + (h.shape === 'circle' ? ' circle' : '') + (selHot === h.id ? ' on' : ''), 'aria-label': h.info.name, style: 'left:' + h.points[0] * 100 + '%;top:' + h.points[1] * 100 + '%;width:' + h.points[2] * 100 + '%;height:' + h.points[3] * 100 + '%' })
        b.addEventListener('click', function (e) { e.stopPropagation(); selHot = h.id; sel = null; draw(); right.textContent = ''; right.appendChild(infoPanel(h.info, null)) })
        box.appendChild(b)
      })
    }
    box.addEventListener('click', function (e) {
      var r = box.getBoundingClientRect()
      var z = 1 - 0.4 * ex
      var id = hit(layers.filter(function (l) { return !l.isBackground || layers.length === 1 }), 0.5 + ((e.clientX - r.left) / r.width - 0.5) / z, 0.5 + ((e.clientY - r.top) / r.height - 0.5) / z, ex, sb.aspect)
      if (!id) return
      sel = id; selHot = null; draw()
      var l = layers.filter(function (x) { return x.id === id })[0]
      right.textContent = ''; right.appendChild(infoPanel(l.info, l.provenance))
    })
    left.appendChild(box)
    if (m === 'explode') {
      var lab = el('label', { style: 'display:block;margin-top:10px;font-weight:600;color:#172B4D', text: '분해 정도 0%' })
      var rng = el('input', { type: 'range', min: '0', max: '100', value: '0', 'aria-label': '분해 정도' })
      rng.addEventListener('input', function () { ex = rng.value / 100; lab.firstChild.textContent = '분해 정도 ' + rng.value + '%'; draw() })
      lab.appendChild(rng); left.appendChild(lab)
      var vis = el('div', { style: 'display:flex;flex-wrap:wrap;gap:6px;margin-top:8px' })
      layers.forEach(function (l) {
        var b = el('button', { class: 'lt-btn', 'aria-pressed': String(l.visible), text: (l.visible ? '👁 ' : '— ') + l.info.name })
        b.addEventListener('click', function () { l.visible = !l.visible; b.textContent = (l.visible ? '👁 ' : '— ') + l.info.name; b.setAttribute('aria-pressed', String(l.visible)); draw() })
        vis.appendChild(b)
      })
      left.appendChild(vis)
    }
    if (layers.length && layers.some(function (l) { return l.provenance && l.provenance.kind !== 'ai' }) === false) left.appendChild(el('p', { style: 'font-size:12px;color:#26354a99', text: '이 그림의 레이어는 실제 AI 레이어 분리 결과입니다. 가려졌던 부분은 AI가 재구성했을 수 있습니다.' }))
    if (!layers.length && (s.hotspots || []).length) left.appendChild(el('p', { style: 'font-size:12px;color:#26354a99', text: '점선 영역은 클릭 가능한 학습 영역(핫스팟)이며, 실제로 분리된 이미지 객체는 아닙니다.' }))
    right.appendChild(infoPanel(null))
    g.appendChild(left); g.appendChild(right); body.appendChild(g)
    draw()
  }

  function renderAssemble(body, s) {
    var g = el('div', { class: 'lt-grid' }), left = el('div'), right = el('div', { class: 'lt-card' })
    var sb = stageBox(s), box = sb.box
    var layers = s.layers, movable = layers.filter(function (l) { return l.assemble && !l.isBackground })
    var pos = {}, done = {}
    function bbox(l) {
      // 레이어에서 실제로 그려진(불투명) 부분의 범위 (무대 좌표)
      var c = alphaCache[l.src], h = home(l)
      if (!c || c === 'loading' || c === 'opaque') return { x: h.x, y: h.y, w: l.w, h: l.h }
      var minX = c.w, minY = c.h, maxX = -1, maxY = -1
      for (var y = 0; y < c.h; y++) for (var x = 0; x < c.w; x++) if (c.d[(y * c.w + x) * 4 + 3] > 24) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y }
      if (maxX < 0) return { x: h.x, y: h.y, w: l.w, h: l.h }
      return { x: h.x + (minX / c.w) * l.w, y: h.y + (minY / c.h) * l.h, w: ((maxX - minX + 1) / c.w) * l.w, h: ((maxY - minY + 1) / c.h) * l.h }
    }
    function scatter() {
      layers.forEach(function (l) { var h = home(l); pos[l.id] = { x: h.x, y: h.y } })
      var used = []
      movable.forEach(function (l, i) {
        var b = bbox(l), h = home(l), best = null
        // 무대 가장자리 근처의 후보 위치 중, 화면 안에 들어오면서 정답 위치에서 가장 먼 곳을 고릅니다.
        for (var k = 0; k < 12; k++) {
          var a = ((i * 5 + k) / 12) * Math.PI * 2
          var tx = 0.5 + Math.cos(a) * 0.42 - b.w / 2, ty = 0.5 + Math.sin(a) * 0.4 - b.h / 2
          tx = Math.max(0.01, Math.min(0.99 - b.w, tx)); ty = Math.max(0.01, Math.min(0.99 - b.h, ty))
          var dx = tx - b.x, dy = ty - b.y, cx = tx + b.w / 2, cy = ty + b.h / 2
          var near = used.reduce(function (m, u) { return Math.min(m, Math.sqrt((u[0] - cx) * (u[0] - cx) + (u[1] - cy) * (u[1] - cy))) }, 1)
          var d = Math.sqrt(dx * dx + dy * dy) + near * 1.5 // 정답에서 멀고, 다른 부품과 겹치지 않는 곳
          if (!best || d > best.d) best = { dx: dx, dy: dy, d: d, c: [cx, cy] }
        }
        used.push(best.c)
        pos[l.id] = { x: h.x + best.dx, y: h.y + best.dy }; done[l.id] = false
      })
    }
    scatter()
    var msg = el('div', { class: 'lt-msg hint', text: '흩어진 부품을 끌어서 원래 위치에 놓아 보세요. 희미한 윤곽이 도움이 됩니다.' })
    function draw() {
      box.textContent = ''
      if (s.base) box.appendChild(el('img', { src: s.base.src, alt: '', style: 'position:absolute;inset:0;width:100%;height:100%;object-fit:fill' }))
      layers.forEach(function (l) {
        if (!l.isBackground && l.assemble) { var t = layerEl(l, home(l).x, home(l).y); t.className = 'lt-target'; t.style.left = home(l).x * 100 + '%'; t.style.top = home(l).y * 100 + '%'; t.style.width = l.w * 100 + '%'; t.style.height = l.h * 100 + '%'; box.appendChild(t) }
      })
      layers.forEach(function (l) {
        var d = layerEl(l, pos[l.id].x, pos[l.id].y)
        if (l.assemble && !l.isBackground) { d.classList.add(done[l.id] ? 'ok' : 'drag'); if (!done[l.id]) bindDrag(d, l) }
        box.appendChild(d)
      })
    }
    var els = {}
    function bindDrag(d, l) {
      els[l.id] = d
      d.setAttribute('tabindex', '0'); d.setAttribute('role', 'button'); d.setAttribute('aria-label', l.info.name + ' (방향키로 이동, 엔터로 놓기)')
      d.addEventListener('keydown', function (e) {
        var k = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] }[e.key]
        if (k) { e.preventDefault(); pos[l.id].x += k[0]; pos[l.id].y += k[1]; d.style.left = pos[l.id].x * 100 + '%'; d.style.top = pos[l.id].y * 100 + '%' }
        if (e.key === 'Enter') check(l)
      })
    }
    // 무대 전체에서 한 번만 판정: 투명한 부분을 누르면 그 아래의 부품이 잡힙니다.
    box.addEventListener('pointerdown', function (e) {
      var r = box.getBoundingClientRect()
      var id = hit(movable.filter(function (x) { return !done[x.id] }), (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, 0, sb.aspect, pos)
      if (!id) return
      var l = movable.filter(function (x) { return x.id === id })[0], d = els[id]
      e.preventDefault(); box.setPointerCapture(e.pointerId)
      var sx = e.clientX, sy = e.clientY, o = { x: pos[id].x, y: pos[id].y }
      function mv(ev) { pos[id] = { x: o.x + (ev.clientX - sx) / r.width, y: o.y + (ev.clientY - sy) / r.height }; d.style.left = pos[id].x * 100 + '%'; d.style.top = pos[id].y * 100 + '%' }
      function upf() { box.removeEventListener('pointermove', mv); box.removeEventListener('pointerup', upf); box.removeEventListener('pointercancel', upf); check(l) }
      box.addEventListener('pointermove', mv); box.addEventListener('pointerup', upf); box.addEventListener('pointercancel', upf)
    })
    function check(l) {
      var h = home(l), dx = pos[l.id].x - h.x, dy = pos[l.id].y - h.y, dist = Math.sqrt(dx * dx + dy * dy)
      if (dist < 0.06) {
        pos[l.id] = { x: h.x, y: h.y }; done[l.id] = true
        var left = movable.filter(function (x) { return !done[x.id] }).length
        msg.className = 'lt-msg ok'; msg.textContent = '좋아요! ' + l.info.name + '을(를) 제자리에 놓았습니다.' + (left ? ' 남은 부품 ' + left + '개' : ' 모든 부품을 조립했습니다! 🎉')
        right.textContent = ''; right.appendChild(msg); right.appendChild(infoPanel(l.info, l.provenance)); right.appendChild(resetBtn)
      } else {
        var dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? '왼쪽' : '오른쪽') : (dy > 0 ? '위쪽' : '아래쪽')
        msg.className = 'lt-msg hint'
        msg.textContent = '힌트: ' + l.info.name + '은(는) 조금 더 ' + dir + '에 있어요.' + (dist < 0.15 ? ' 거의 다 왔습니다!' : '') + (l.info.basic ? ' (역할: ' + l.info.basic.slice(0, 40) + '…)' : '')
      }
      draw()
    }
    var resetBtn = el('button', { class: 'lt-btn', text: '처음부터 다시', onclick: function () { scatter(); msg.className = 'lt-msg hint'; msg.textContent = '부품을 다시 흩어 놓았습니다.'; right.textContent = ''; right.appendChild(msg); right.appendChild(resetBtn); draw() } })
    right.appendChild(msg); right.appendChild(resetBtn)
    layers.forEach(function (l) { preload(l.src) })
    left.appendChild(box)
    g.appendChild(left); g.appendChild(right); body.appendChild(g)
    draw()
    // 투명도 정보를 읽은 뒤 화면 안쪽으로 다시 흩어 놓기
    var tries = 0
    ;(function waitAlpha() {
      var ready = movable.every(function (l) { var c = alphaCache[l.src]; return c && c !== 'loading' })
      if (ready) { scatter(); draw() } else if (tries++ < 40) setTimeout(waitAlpha, 75)
    })()
  }

  function renderCompare(body, s) {
    var g = el('div', { class: 'lt-grid' }), left = el('div'), right = el('div', { class: 'lt-card' })
    var c = el('div', { class: 'lt-cmp' })
    c.appendChild(el('img', { src: s.compare.src, alt: s.compare.label || '비교 이미지' }))
    var top = el('div', { class: 'top' }, [el('img', { src: s.base.src, alt: '기준 이미지', style: 'background:#fff' })])
    var bar = el('div', { class: 'bar' })
    c.appendChild(top); c.appendChild(bar)
    var rng = el('input', { type: 'range', min: '0', max: '100', value: '50', 'aria-label': '비교 위치' })
    function upd() { top.style.clipPath = 'inset(0 ' + (100 - rng.value) + '% 0 0)'; bar.style.left = rng.value + '%' }
    rng.addEventListener('input', upd); upd()
    left.appendChild(c); left.appendChild(rng)
    left.appendChild(el('p', { style: 'font-size:13px', text: '왼쪽: 기준 · 오른쪽: ' + (s.compare.label || '비교 대상') }))
    right.appendChild(el('h2', { style: 'margin:0 0 8px;color:#172B4D;font-size:18px', text: '공통점과 차이점' }))
    right.appendChild(el('p', { style: 'margin:0 0 4px;font-weight:600', text: '공통점' })); right.appendChild(el('textarea', { 'aria-label': '공통점' }))
    right.appendChild(el('p', { style: 'margin:10px 0 4px;font-weight:600', text: '차이점' })); right.appendChild(el('textarea', { 'aria-label': '차이점' }))
    right.appendChild(el('p', { style: 'font-size:12px;color:#26354a99', text: '시각적 비교는 실제 효과를 검증한 실험 결과가 아닙니다. 어떤 근거로 판단했는지 함께 적어 보세요.' }))
    g.appendChild(left); g.appendChild(right); body.appendChild(g)
  }

  function renderZoom(body, s) {
    var g = el('div', { class: 'lt-grid' }), left = el('div'), right = el('div', { class: 'lt-card' })
    var src = s.base ? s.base.src : (s.layers && s.layers[0] && s.layers[0].src)
    var aspect = stageBox(s).aspect
    var z = el('div', { class: 'lt-zoom', style: 'aspect-ratio:' + aspect }), inner = el('div', { class: 'in' })
    inner.appendChild(el('img', { src: src, alt: s.title, draggable: 'false' }))
    var scale = 1, px = 0, py = 0
    function lim() { var m = (scale - 1) / 2; px = Math.max(-m, Math.min(m, px)); py = Math.max(-m, Math.min(m, py)) }
    function apply() { lim(); inner.style.transform = 'translate(' + px * 100 + '%,' + py * 100 + '%) scale(' + scale + ')'; pins.forEach(function (p) { p.style.transform = 'scale(' + 1 / scale + ')' }) }
    var pins = []
    ;(s.zoomNotes || []).forEach(function (n) {
      var p = el('button', { class: 'lt-pin', 'aria-label': n.title, style: 'left:' + n.x * 100 + '%;top:' + n.y * 100 + '%' })
      p.addEventListener('click', function (e) { e.stopPropagation(); go(n) }); pins.push(p); inner.appendChild(p)
    })
    z.appendChild(inner)
    z.addEventListener('wheel', function (e) { e.preventDefault(); scale = Math.max(1, Math.min(12, scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15))); apply() }, { passive: false })
    var drag = null
    z.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY, px: px, py: py }; z.setPointerCapture(e.pointerId) })
    z.addEventListener('pointermove', function (e) { if (!drag) return; var r = z.getBoundingClientRect(); px = drag.px + (e.clientX - drag.x) / r.width; py = drag.py + (e.clientY - drag.y) / r.height; inner.style.transition = 'none'; apply() })
    z.addEventListener('pointerup', function () { drag = null; inner.style.transition = '' })
    var note = el('div', { 'aria-live': 'polite' })
    function go(n) { scale = n.scale || 3; px = (0.5 - n.x) * scale; py = (0.5 - n.y) * scale; apply(); note.textContent = ''; note.appendChild(el('h3', { style: 'margin:0;color:#172B4D', text: n.title })); note.appendChild(el('p', { text: n.text })) }
    left.appendChild(z)
    var ctr = el('div', { style: 'display:flex;gap:6px;margin-top:8px' }, [
      el('button', { class: 'lt-btn', text: '확대 +', onclick: function () { scale = Math.min(12, scale * 1.4); apply() } }),
      el('button', { class: 'lt-btn', text: '축소 −', onclick: function () { scale = Math.max(1, scale / 1.4); apply() } }),
      el('button', { class: 'lt-btn', text: '원래 크기', onclick: function () { scale = 1; px = py = 0; apply() } }),
    ])
    left.appendChild(ctr)
    right.appendChild(el('p', { style: 'margin-top:0;font-weight:700;color:#172B4D', text: '관찰 포인트' }))
    ;(s.zoomNotes || []).forEach(function (n, i) { right.appendChild(el('button', { class: 'lt-btn', style: 'display:block;margin:4px 0;text-align:left;width:100%', text: (i + 1) + '. ' + n.title, onclick: function () { go(n) } })) })
    if (!(s.zoomNotes || []).length) right.appendChild(el('p', { text: '휠이나 버튼으로 확대하고 끌어서 이동하며 자세히 관찰해 보세요.' }))
    right.appendChild(note)
    g.appendChild(left); g.appendChild(right); body.appendChild(g)
  }

  function storeKey(q) { return 'lt-answer:' + (tb.id || '') + ':' + q }
  function renderThink(body, s) {
    var card = el('div', { class: 'lt-card' })
    if (s.base) card.appendChild(el('img', { src: s.base.src, alt: s.title, style: 'max-width:100%;max-height:320px;border-radius:12px;display:block;margin-bottom:12px' }))
    s.questions.forEach(function (q, i) {
      var box = el('div', { style: 'margin-bottom:18px' })
      box.appendChild(el('p', { style: 'font-weight:700;color:#172B4D;margin:0 0 6px', text: 'Q' + (i + 1) + '. ' + q.prompt }))
      var ta = el('textarea', { 'aria-label': '나의 답변' })
      try { ta.value = localStorage.getItem(storeKey(q.prompt)) || '' } catch (e) { /* 저장소 사용 불가 */ }
      ta.addEventListener('input', function () { try { localStorage.setItem(storeKey(q.prompt), ta.value) } catch (e) { /* 무시 */ } })
      box.appendChild(ta)
      var row = el('div', { style: 'display:flex;gap:6px;margin-top:6px;flex-wrap:wrap' })
      var out = el('div')
      if (q.hint) row.appendChild(el('button', { class: 'lt-btn', text: '힌트 보기', onclick: function () { out.textContent = ''; out.appendChild(el('div', { class: 'lt-msg hint', text: '힌트: ' + q.hint })) } }))
      if (q.sampleAnswer) row.appendChild(el('button', { class: 'lt-btn', text: '예시 답안 보기', onclick: function () {
        out.textContent = ''
        if (ta.value.trim().length < 10) out.appendChild(el('div', { class: 'lt-msg hint', text: '먼저 자신의 생각을 한두 문장 이상 적어 보세요.' }))
        else out.appendChild(el('div', { class: 'lt-msg ok', text: '예시 답안: ' + q.sampleAnswer + ' — 정답은 하나가 아닙니다. 나의 답과 비교해 보세요.' }))
      } }))
      box.appendChild(row); box.appendChild(out); card.appendChild(box)
    })
    card.appendChild(el('button', { class: 'lt-btn pri', text: '내 답변 파일로 저장', onclick: function () {
      var txt = (tb.title || '') + ' — ' + s.title + '\n\n' + s.questions.map(function (q, i) { var v = ''; try { v = localStorage.getItem(storeKey(q.prompt)) || '' } catch (e) { /* 무시 */ } return 'Q' + (i + 1) + '. ' + q.prompt + '\n' + v }).join('\n\n')
      var a = el('a', { href: URL.createObjectURL(new Blob([txt], { type: 'text/plain;charset=utf-8' })), download: 'my-answers.txt' }); document.body.appendChild(a); a.click(); a.remove()
    } }))
    card.appendChild(el('p', { style: 'font-size:12px;color:#26354a99', text: '답변은 이 브라우저에만 저장되며 자동으로 채점되지 않습니다. 교수님과 함께 토론해 보세요.' }))
    body.appendChild(card)
  }

  function quizEl(q) {
    var w = el('div', { class: 'lt-q' })
    w.appendChild(el('p', { style: 'font-weight:700;margin:0', text: q.question }))
    var out = el('div', { 'aria-live': 'polite' })
    var tries = 0
    q.choices.forEach(function (c, i) {
      var b = el('button', { class: 'ch', text: c })
      b.addEventListener('click', function () {
        tries++
        out.textContent = ''
        if (i === q.answer) { b.className = 'ch right'; out.appendChild(el('div', { class: 'lt-msg ok', text: '정답입니다! ' + (q.explanation || '') })) }
        else { b.className = 'ch wrong'; out.appendChild(el('div', { class: 'lt-msg hint', text: tries < 2 ? '다시 생각해 보세요. 관련 설명을 다시 확인해 보면 도움이 됩니다.' : '정답은 “' + q.choices[q.answer] + '”입니다. ' + (q.explanation || '') })) }
      })
      w.appendChild(b)
    })
    w.appendChild(out)
    return w
  }
  function renderQuiz(body, qs) {
    var card = el('div', { class: 'lt-card' })
    qs.forEach(function (q, i) { var d = el('div', { style: 'margin-bottom:18px' }); d.appendChild(el('span', { class: 'lt-chip', text: 'Q' + (i + 1) })); d.appendChild(quizEl(q)); card.appendChild(d) })
    body.appendChild(card)
  }

  render()
})()
