/* 通用演示运行时：读取 window.__LESSON__ 与 window.__ALGORITHM__。
   三种视图：bars（一维柱状）/ cells（二维表格）/ panel（步骤面板）；
   两种驱动：algo（执行算法产出快照）/ steps（直接给出手写快照）。
   算法只负责产出快照，渲染与播放全在这里。 */
(function () {
  'use strict';

  var LESSON = (window.__LESSON__ && window.__LESSON__.lesson) || {};
  var ALG = window.__ALGORITHM__ || {};
  var DATA = LESSON.data || {};
  var VIZ = LESSON.viz || {};
  var KIND = VIZ.kind || 'bars';
  var hasAux = !!VIZ.aux;
  var maxValue = Number(DATA.maxValue) || 100;
  var showCounters = DATA.showCounters !== false;
  var MAX_STEPS = 5000;

  var COUNTER_LABELS = { compare: '比较', write: '写回' };
  if (DATA.counterLabels) {
    if (DATA.counterLabels.compare) COUNTER_LABELS.compare = String(DATA.counterLabels.compare);
    if (DATA.counterLabels.write) COUNTER_LABELS.write = String(DATA.counterLabels.write);
  }

  var BASE_MS = 340;
  var PACE = { split: 0.9, base: 0.55, copy: 0.3, compare: 1.15, write: 0.5, merged: 1.0 };

  function el(id) { return document.getElementById(id); }

  var barRow = el('barRow'), bufRow = el('bufRow'), idxRow = el('idxRow');
  var cellWrap = el('cellWrap');
  var panesWrap = el('panesWrap'), chainWrap = el('chainWrap');
  var panelText = el('panelText'), panelDetail = el('panelDetail'), panelStepNo = el('panelStepNo');
  var treeEl = el('tree'), logEl = el('log'), logCount = el('logCount');
  var opText = el('opText'), statsEl = el('stats'), diagEl = el('diag');
  var stepDetail = el('stepDetail');
  var playBtn = el('playBtn'), prevBtn = el('prevBtn'), nextBtn = el('nextBtn');
  var resetBtn = el('resetBtn'), shuffleBtn = el('shuffleBtn');
  var speedEl = el('speed'), speedLabel = el('speedLabel'), sizeEl = el('size');

  var state = {
    size: Number(DATA.defaultSize) || 8,
    seed: Number(DATA.seed) || 0,
    initial: [],
    initialCells: null,
    initialPanes: null,
    initialChain: null,
    params: {},
    snapshots: [],
    structure: null,
    idx: -1,
    playing: false,
    timer: null,
    speed: 2,
    error: null,
    barEls: [],
    bufEls: [],
    logEls: [],
    nodeEls: {},
    cellEls: [],
    emptyAux: [],
  };

  /* ---------- 工具 ---------- */

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeRng() {
    return state.seed ? mulberry32(state.seed) : Math.random;
  }

  function copyMarks(src) {
    var out = {};
    if (!src) return out;
    for (var k in src) {
      if (Object.prototype.hasOwnProperty.call(src, k)) out[k] = src[k];
    }
    return out;
  }

  function nullableArray(n) {
    var out = [];
    for (var i = 0; i < n; i++) out.push(null);
    return out;
  }

  function clone2D(grid) {
    if (!grid) return null;
    var out = [];
    for (var r = 0; r < grid.length; r++) out.push(grid[r].slice());
    return out;
  }

  function clonePanes(panes) {
    if (!panes) return null;
    var out = [];
    for (var i = 0; i < panes.length; i++) {
      var pane = panes[i] || {};
      var items = [];
      for (var j = 0; j < (pane.items || []).length; j++) {
        items.push({ text: pane.items[j] && pane.items[j].text, mark: (pane.items[j] && pane.items[j].mark) || '' });
      }
      out.push({ title: pane.title || '', items: items });
    }
    return out;
  }

  function cloneChain(chain) {
    if (!chain) return null;
    var nodes = [];
    for (var i = 0; i < (chain.nodes || []).length; i++) {
      nodes.push({ value: chain.nodes[i] && chain.nodes[i].value, mark: (chain.nodes[i] && chain.nodes[i].mark) || '' });
    }
    var pointers = [];
    for (var p = 0; p < (chain.pointers || []).length; p++) {
      pointers.push({ index: chain.pointers[p].index, label: chain.pointers[p].label });
    }
    return { nodes: nodes, edges: (chain.edges || []).slice(), pointers: pointers };
  }

  function snapshotOf(view, text, extra) {
    return {
      values: view.values ? view.values.slice() : null,
      marks: copyMarks(view.marks),
      aux: view.aux ? view.aux.slice() : null,
      auxMarks: copyMarks(view.auxMarks),
      cells: view.cells ? clone2D(view.cells) : null,
      cellMarks: copyMarks(view.cellMarks),
      panes: clonePanes(view.panes),
      chain: cloneChain(view.chain),
      counters: { compare: view.counters.compare, write: view.counters.write },
      activeNode: view.activeNode || null,
      doneNodes: (view.doneNodes || []).slice(),
      text: String(text == null ? '' : text),
      detail: String(extra.detail == null ? '' : extra.detail),
      type: extra.type || '',
      depth: extra.depth || 0,
    };
  }

  function normalizeSteps(steps) {
    var out = [];
    for (var i = 0; i < steps.length; i++) {
      var s = steps[i] || {};
      out.push({
        values: s.values ? s.values.slice() : null,
        marks: copyMarks(s.marks),
        aux: s.aux ? s.aux.slice() : null,
        auxMarks: copyMarks(s.auxMarks),
        cells: clone2D(s.cells),
        cellMarks: copyMarks(s.cellMarks),
        panes: clonePanes(s.panes),
        chain: cloneChain(s.chain),
        counters: s.counters || { compare: 0, write: 0 },
        activeNode: s.activeNode || null,
        doneNodes: s.doneNodes ? s.doneNodes.slice() : [],
        text: String(s.text == null ? '' : s.text),
        detail: String(s.detail == null ? '' : s.detail),
        type: s.type || '',
        depth: s.depth || 0,
      });
    }
    return out;
  }

  /* ---------- 生成快照 ---------- */

  function generate() {
    state.error = null;
    state.diag = null;

    if (ALG.steps && ALG.steps.length) {
      var fixed = normalizeSteps(ALG.steps);
      state.snapshots = fixed;
      state.structure = ALG.structure || null;
      state.initial = fixed[0].values ? fixed[0].values.slice() : [];
      state.initialCells = clone2D(fixed[0].cells);
      state.params = ALG.params || {};
      state.idx = -1;
      return;
    }

    var rng = makeRng();
    var packed = ALG.makeData ? (ALG.makeData(state.size, rng) || {}) : {};
    var values = packed.values ? packed.values.slice() : [];
    var cells = packed.cells ? clone2D(packed.cells) : null;
    var panes = clonePanes(packed.panes);
    var chain = cloneChain(packed.chain);
    state.initial = values.slice();
    state.initialCells = clone2D(cells);
    state.initialPanes = clonePanes(panes);
    state.initialChain = cloneChain(chain);
    state.params = packed.params || {};
    state.emptyAux = nullableArray(values.length);

    if (ALG.trace && typeof ALG.traceRun === 'function') {
      tracePath();
      return;
    }

    var view = {
      values: values.slice(),
      marks: {},
      aux: hasAux ? nullableArray(values.length) : null,
      auxMarks: {},
      cells: cells,
      cellMarks: {},
      panes: clonePanes(panes),
      chain: cloneChain(chain),
      counters: { compare: 0, write: 0 },
      activeNode: null,
      doneNodes: [],
    };

    var snapshots = [];
    var rec = {
      state: view,
      structure: null,
      emit: function (text, opts) {
        if (snapshots.length >= MAX_STEPS) {
          throw new Error('演示步数超过上限 ' + MAX_STEPS + '，可能存在死循环');
        }
        snapshots.push(snapshotOf(view, text, opts || {}));
        return view;
      },
    };

    try {
      if (typeof ALG.run !== 'function') throw new Error('算法未提供 run 实现');
      ALG.run({ values: values.slice(), cells: clone2D(cells), panes: clonePanes(panes), chain: cloneChain(chain), params: state.params }, rec);
    } catch (err) {
      state.error = err && err.message ? err.message : String(err);
    }

    state.snapshots = snapshots;
    state.structure = rec.structure || null;
    state.idx = -1;
  }

  /* ---------- 纠错模式：用用户自己的代码跑一遍 ---------- */

  function tracePath() {
    var expected = null;
    if (LESSON.diag && LESSON.diag.expect === 'sorted-asc') {
      expected = state.initial.slice().sort(function (a, b) { return a - b; });
    }
    var out = ALG.traceRun(ALG.trace.source, state.initial, {
      maxSteps: ALG.trace.maxSteps || 2000,
      expected: expected
    });
    state.snapshots = out.snapshots || [];
    state.structure = null;
    state.idx = -1;
    state.diag = {
      ok: !out.error && !out.truncated && (!expected || !out.firstMismatch),
      error: out.error,
      truncated: out.truncated,
      writes: out.writes,
      firstMismatch: out.firstMismatch,
      expected: expected,
      actual: out.finalValues
    };
  }

  /* ---------- 建 DOM ---------- */

  function buildTreeEl(node) {
    var wrap = document.createElement('div');
    wrap.className = 'tkid';

    var box = document.createElement('div');
    box.className = 'tnode';
    box.textContent = node.label == null ? String(node.id) : String(node.label);
    wrap.appendChild(box);
    state.nodeEls[node.id] = box;

    if (node.children && node.children.length) {
      var kids = document.createElement('div');
      kids.className = 'tkids';
      for (var i = 0; i < node.children.length; i++) kids.appendChild(buildTreeEl(node.children[i]));
      wrap.appendChild(kids);
    }
    return wrap;
  }

  function buildBars() {
    var i;
    var n = state.initial.length;
    if (!barRow) return;
    barRow.innerHTML = '';
    if (idxRow) idxRow.innerHTML = '';
    state.barEls = [];
    for (i = 0; i < n; i++) {
      var b = document.createElement('div');
      b.className = 'bar';
      var v = document.createElement('span');
      v.className = 'val';
      b.appendChild(v);
      barRow.appendChild(b);
      state.barEls.push(b);

      if (idxRow) {
        var x = document.createElement('div');
        x.textContent = i;
        idxRow.appendChild(x);
      }
    }

    if (bufRow) {
      bufRow.innerHTML = '';
      state.bufEls = [];
      for (i = 0; i < n; i++) {
        var c = document.createElement('div');
        c.className = 'buf-cell';
        bufRow.appendChild(c);
        state.bufEls.push(c);
      }
    }
  }

  function buildCells() {
    if (!cellWrap || !state.initialCells || !state.initialCells.length) return;
    var cells = state.initialCells;
    var rows = cells.length;
    var cols = cells[0] ? cells[0].length : 0;
    var colLabels = VIZ.colLabels && VIZ.colLabels.length ? VIZ.colLabels : null;
    var rowLabels = VIZ.rowLabels && VIZ.rowLabels.length ? VIZ.rowLabels : null;
    var rowOffset = colLabels ? 2 : 1;
    var colOffset = rowLabels ? 2 : 1;

    cellWrap.style.gridTemplateColumns = (rowLabels ? 'auto ' : '') + 'repeat(' + cols + ', minmax(' + (VIZ.cellWide ? 44 : 34) + 'px, auto))';
    cellWrap.innerHTML = '';
    state.cellEls = [];

    var r, c;
    if (colLabels) {
      for (c = 0; c < cols; c++) {
        var ch = document.createElement('div');
        ch.className = 'cell-head';
        ch.textContent = colLabels[c] == null ? '' : String(colLabels[c]);
        ch.style.gridRow = '1';
        ch.style.gridColumn = String(c + colOffset);
        cellWrap.appendChild(ch);
      }
    }

    for (r = 0; r < rows; r++) {
      if (rowLabels && rowLabels[r] != null) {
        var rh = document.createElement('div');
        rh.className = 'cell-head';
        rh.textContent = String(rowLabels[r]);
        rh.style.gridRow = String(r + rowOffset);
        rh.style.gridColumn = '1';
        cellWrap.appendChild(rh);
      }
      var rowEls = [];
      for (c = 0; c < cols; c++) {
        var cell = document.createElement('div');
        cell.className = 'cell';
        cell.style.gridRow = String(r + rowOffset);
        cell.style.gridColumn = String(c + colOffset);
        cellWrap.appendChild(cell);
        rowEls.push(cell);
      }
      state.cellEls.push(rowEls);
    }
  }

  function buildDom() {
    if (KIND === 'bars') buildBars();
    else if (KIND === 'cells') buildCells();

    if (treeEl) {
      treeEl.innerHTML = '';
      state.nodeEls = {};
      var st = state.structure;
      if (st && st.kind === 'tree' && st.root) treeEl.appendChild(buildTreeEl(st.root));
    }

    logEl.innerHTML = '';
    state.logEls = [];
    for (var i = 0; i < state.snapshots.length; i++) {
      var li = document.createElement('div');
      li.className = 'log-item';
      li.style.paddingLeft = (10 + (state.snapshots[i].depth || 0) * 14) + 'px';
      li.textContent = state.snapshots[i].text;
      logEl.appendChild(li);
      state.logEls.push(li);
    }
    logCount.textContent = '共 ' + state.snapshots.length + ' 步';
  }

  /* ---------- 渲染 ---------- */

  function renderBars(snap) {
    var n = state.initial.length;
    var values = snap && snap.values ? snap.values : state.initial;
    var marks = snap ? snap.marks : {};
    var aux = snap && snap.aux ? snap.aux : state.emptyAux;
    var auxMarks = snap ? snap.auxMarks : {};

    for (var i = 0; i < n; i++) {
      var b = state.barEls[i];
      if (!b) continue;
      var value = Number(values[i]);
      var pct = isFinite(value) ? Math.max(6, (value / maxValue) * 100) : 6;
      b.style.height = pct + '%';
      b.className = 'bar' + (marks[i] ? ' ' + marks[i] : '');
      b.firstChild.textContent = values[i] == null ? '' : String(values[i]);
    }

    for (var j = 0; j < state.bufEls.length; j++) {
      var c = state.bufEls[j];
      var st = auxMarks[j];
      var cls = 'buf-cell';
      if (st === 'cmp') cls += ' cmp';
      else if (st === 'used') cls += ' used';
      else if (st === 'ready') cls += ' filled';
      c.className = cls;
      var av = aux[j];
      c.textContent = (av === null || av === undefined) ? '' : String(av);
    }
  }

  function renderCells(snap) {
    var cells = snap && snap.cells ? snap.cells : state.initialCells;
    var marks = snap ? snap.cellMarks : {};
    if (!cells) return;
    for (var r = 0; r < state.cellEls.length; r++) {
      var rowEls = state.cellEls[r];
      var row = cells[r] || [];
      for (var c = 0; c < rowEls.length; c++) {
        var cell = rowEls[c];
        var value = row[c];
        var hasValue = value !== null && value !== undefined && value !== '';
        cell.textContent = hasValue ? String(value) : '';
        var mark = marks[r + ',' + c];
        cell.className = 'cell' + (hasValue ? ' filled' : '') + (mark ? ' ' + mark : '');
      }
    }
  }

  function renderPanel(snap) {
    if (!panelText) return;
    panelText.textContent = snap ? snap.text : '准备就绪 · 点 ▶ 播放，或用上一步/下一步单步观察';
    if (panelDetail) panelDetail.textContent = snap && snap.detail ? snap.detail : '';
    if (panelStepNo) {
      panelStepNo.textContent = snap ? 'STEP ' + (state.idx + 1) + ' / ' + state.snapshots.length : '';
    }
  }

  function autoDetail(snap) {
    if (!snap) return '';
    var parts = [];
    if (snap.values && snap.values.length) {
      var shown = snap.values.slice(0, 12).join(', ');
      parts.push('数组：[' + shown + (snap.values.length > 12 ? ', …' : '') + ']');
    }
    if (snap.cells) parts.push('表格 ' + snap.cells.length + '×' + (snap.cells[0] ? snap.cells[0].length : 0));
    if (snap.chain) {
      parts.push('箭头：' + (snap.chain.edges || []).join(' / '));
      parts.push('指针：' + (snap.chain.pointers || []).map(function (p) { return p.label + '@' + p.index; }).join('，'));
    }
    if (snap.panes) parts.push(snap.panes.map(function (p) { return p.title + '（' + p.items.length + ' 行）'; }).join('；'));
    if (snap.counters) {
      parts.push(COUNTER_LABELS.compare + ' ' + snap.counters.compare + ' 次 · ' + COUNTER_LABELS.write + ' ' + snap.counters.write + ' 次');
    }
    var prefix = snap.detail ? snap.detail + ' ｜ ' : '';
    return prefix + parts.join('；');
  }

  function renderDiag() {
    if (!diagEl) return;
    diagEl.innerHTML = '';
    var d = state.diag;
    if (!d) return;

    var line = document.createElement('div');
    line.className = 'diag-line ' + (d.ok ? 'ok' : 'bad');
    line.textContent = d.error
      ? '❌ 代码执行出错：' + d.error
      : d.truncated
        ? '⏸ 执行被截断：疑似死循环'
        : d.ok
          ? '✅ 结果与预期一致'
          : '❌ 结果与预期不一致';
    diagEl.appendChild(line);

    var ul = document.createElement('ul');
    function item(text) {
      var li = document.createElement('li');
      li.textContent = text;
      ul.appendChild(li);
    }

    if (d.firstMismatch) {
      item('第一个对不上的位置：下标 ' + d.firstMismatch.index +
        '，期望 ' + d.firstMismatch.expected + '，实际 ' + d.firstMismatch.actual);
    }
    if (d.actual && d.expected) {
      item('最终数组：[' + d.actual.join(', ') + ']');
      item('期望数组：[' + d.expected.join(', ') + ']');
    }
    item('写操作次数：' + d.writes + (d.writes === 0 ? '（一次都没改过数组，常见于「比较了但忘了交换」）' : ''));
    if (d.truncated) item('已在步数上限处截断：先检查循环的推进条件与退出条件');
    diagEl.appendChild(ul);
  }

  function renderPanes(snap) {
    if (!panesWrap) return;
    var panes = snap && snap.panes ? snap.panes : state.initialPanes;
    panesWrap.innerHTML = '';
    if (!panes) return;
    for (var p = 0; p < panes.length; p++) {
      var pane = panes[p] || {};
      var box = document.createElement('div');
      box.className = 'pane';
      var title = document.createElement('div');
      title.className = 'pane-title';
      title.textContent = pane.title || '';
      box.appendChild(title);
      var items = pane.items || [];
      for (var i = 0; i < items.length; i++) {
        var item = items[i] || {};
        var row = document.createElement('div');
        row.className = 'pane-item' + (item.mark ? ' ' + item.mark : '');
        row.textContent = String(item.text == null ? '' : item.text);
        box.appendChild(row);
      }
      panesWrap.appendChild(box);
    }
  }

  function renderChain(snap) {
    if (!chainWrap) return;
    var chain = snap && snap.chain ? snap.chain : state.initialChain;
    chainWrap.innerHTML = '';
    if (!chain || !chain.nodes || !chain.nodes.length) return;
    var labels = {};
    var pointers = chain.pointers || [];
    for (var p = 0; p < pointers.length; p++) labels[pointers[p].index] = pointers[p].label;
    for (var n = 0; n < chain.nodes.length; n++) {
      var node = chain.nodes[n] || {};
      var box = document.createElement('div');
      box.className = 'chain-node' + (node.mark ? ' ' + node.mark : '');
      box.textContent = String(node.value);
      if (labels[n]) {
        var tag = document.createElement('span');
        tag.className = 'chain-pointer';
        tag.textContent = labels[n];
        box.appendChild(tag);
      }
      chainWrap.appendChild(box);
      if (n < chain.nodes.length - 1) {
        var dir = (chain.edges && chain.edges[n]) || 'none';
        var arrow = document.createElement('span');
        arrow.className = 'chain-arrow' + (dir === 'bwd' ? ' bwd' : '');
        arrow.textContent = dir === 'bwd' ? '←' : dir === 'fwd' ? '→' : '·';
        chainWrap.appendChild(arrow);
      }
    }
  }

  function describeShape() {
    if (KIND === 'cells' && state.initialCells && state.initialCells.length) {
      return '表格 ' + state.initialCells.length + '×' + (state.initialCells[0] ? state.initialCells[0].length : 0);
    }
    if (KIND === 'panes') return state.initialPanes ? '双栏记录 ' + state.initialPanes.length + ' 列' : '';
    if (KIND === 'chain') return state.initialChain && state.initialChain.nodes ? '链表 ' + state.initialChain.nodes.length + ' 个节点' : '';
    if (KIND === 'bars') return 'n = ' + state.initial.length;
    return '';
  }

  function render() {
    var i;
    var snap = state.idx >= 0 ? state.snapshots[state.idx] : null;

    if (KIND === 'bars') renderBars(snap);
    else if (KIND === 'cells') renderCells(snap);
    else if (KIND === 'panes') renderPanes(snap);
    else if (KIND === 'chain') renderChain(snap);
    else if (KIND === 'panel') renderPanel(snap);

    for (i = 0; i < state.logEls.length; i++) {
      state.logEls[i].classList.toggle('cur', i === state.idx);
      state.logEls[i].classList.toggle('done', i < state.idx);
    }
    if (state.idx >= 0 && state.logEls[state.idx]) {
      var li = state.logEls[state.idx];
      var viewH = logEl.clientHeight || 320;
      if (li.offsetTop < logEl.scrollTop) {
        logEl.scrollTop = li.offsetTop;
      } else if (li.offsetTop + li.offsetHeight > logEl.scrollTop + viewH) {
        logEl.scrollTop = li.offsetTop + li.offsetHeight - viewH;
      }
    }

    var doneSet = {};
    if (snap) {
      for (i = 0; i < snap.doneNodes.length; i++) doneSet[snap.doneNodes[i]] = true;
    }
    var activeId = snap ? snap.activeNode : null;
    for (var id in state.nodeEls) {
      if (!Object.prototype.hasOwnProperty.call(state.nodeEls, id)) continue;
      var node = state.nodeEls[id];
      node.classList.toggle('done', !!doneSet[id]);
      node.classList.toggle('cur', id === activeId);
    }

    if (!snap) {
      opText.className = 'optext';
      opText.textContent = state.error
        ? '生成失败：' + state.error
        : '准备就绪 · 点 ▶ 播放，或用上一步/下一步单步观察';
      var extra = [];
      for (var key in state.params) {
        if (Object.prototype.hasOwnProperty.call(state.params, key) && typeof state.params[key] !== 'object') {
          extra.push(key + ' = ' + state.params[key]);
        }
      }
      var shape = describeShape();
      statsEl.textContent = (shape ? shape + ' · ' : '') +
        (extra.length ? extra.slice(0, 3).join(' · ') + ' · ' : '') +
        '共 ' + state.snapshots.length + ' 步';
    } else {
      var last = state.idx === state.snapshots.length - 1;
      opText.className = last ? 'optext done' : 'optext';
      opText.textContent = snap.text;
      var stats = '步 ' + (state.idx + 1) + ' / ' + state.snapshots.length;
      if (showCounters) {
        stats += ' · ' + COUNTER_LABELS.compare + ' ' + snap.counters.compare + ' 次 · ' +
          COUNTER_LABELS.write + ' ' + snap.counters.write + ' 次';
      }
      statsEl.textContent = stats;
    }
    playBtn.textContent = state.playing ? '⏸ 暂停' : '▶ 播放';
    if (stepDetail) stepDetail.textContent = snap ? autoDetail(snap) : '';
    renderDiag();
  }

  /* ---------- 播放控制 ---------- */

  function stopPlay() {
    state.playing = false;
    if (state.timer) { clearTimeout(state.timer); state.timer = null; }
  }

  function delayFor(snap) {
    var f = snap && snap.type ? (PACE[snap.type] || 1) : 1;
    return Math.max(20, (BASE_MS / state.speed) * f);
  }

  function tick() {
    if (!state.playing) return;
    if (state.idx >= state.snapshots.length - 1) {
      stopPlay();
      render();
      return;
    }
    state.idx += 1;
    render();
    state.timer = setTimeout(tick, delayFor(state.snapshots[state.idx]));
  }

  function togglePlay() {
    if (state.playing) { stopPlay(); render(); return; }
    if (!state.snapshots.length) return;
    if (state.idx >= state.snapshots.length - 1) state.idx = -1;
    state.playing = true;
    render();
    tick();
  }

  function stepBy(d) {
    if (state.playing) stopPlay();
    var target = state.idx + d;
    if (target < -1) target = -1;
    if (target > state.snapshots.length - 1) target = state.snapshots.length - 1;
    state.idx = target;
    render();
  }

  function regenerate() {
    stopPlay();
    generate();
    buildDom();
    render();
  }

  /* ---------- 绑定 ---------- */

  playBtn.addEventListener('click', togglePlay);
  prevBtn.addEventListener('click', function () { stepBy(-1); });
  nextBtn.addEventListener('click', function () { stepBy(1); });
  resetBtn.addEventListener('click', function () { stopPlay(); state.idx = -1; render(); });

  if (shuffleBtn) {
    shuffleBtn.addEventListener('click', function () {
      if (state.seed) state.seed = (state.seed * 1664525 + 1013904223) >>> 0;
      regenerate();
    });
  }

  speedEl.addEventListener('input', function () {
    state.speed = parseFloat(speedEl.value) || 1;
    speedLabel.textContent = '×' + state.speed;
  });

  if (sizeEl) {
    sizeEl.addEventListener('change', function () {
      var v = parseInt(sizeEl.value, 10);
      if (v) state.size = v;
      regenerate();
    });
  }

  /* ---------- 代码示例切换（C / C++ / Java / Python 等） ---------- */
  (function bindCodeTabs() {
    var tabs = document.querySelectorAll ? document.querySelectorAll('.code-tab') : [];
    if (!tabs || !tabs.length) return;
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function () {
        var lang = this.getAttribute('data-lang');
        for (var t = 0; t < tabs.length; t++) {
          var active = tabs[t].getAttribute('data-lang') === lang;
          tabs[t].className = 'code-tab' + (active ? ' active' : '');
        }
        var pres = document.querySelectorAll ? document.querySelectorAll('pre.code[data-lang]') : [];
        for (var p = 0; p < pres.length; p++) {
          pres[p].hidden = pres[p].getAttribute('data-lang') !== lang;
        }
      });
    }
  })();

  document.addEventListener('keydown', function (e) {
    var tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
    if (tag === 'select' || tag === 'input' || tag === 'button') return;
    if (e.key === ' ') { e.preventDefault(); togglePlay(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); stepBy(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); stepBy(1); }
  });

  state.speed = parseFloat(speedEl.value) || 2;
  speedLabel.textContent = '×' + state.speed;
  regenerate();
})();
