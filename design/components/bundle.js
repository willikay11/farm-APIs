/* @ds-bundle: {"format":4,"namespace":"TeaFarmManager","components":[{"name":"Button"},{"name":"StatusPill"},{"name":"SyncBadge"},{"name":"WorkerCard"},{"name":"NumberPad"},{"name":"StatCard"},{"name":"AlertCard"}]} */
(function () {
  var React = window.React;
  var h = React.createElement;

  function cx() {
    var out = [];
    for (var i = 0; i < arguments.length; i++) if (arguments[i]) out.push(arguments[i]);
    return out.join(' ');
  }

  var ICONS = {
    check: [['path', { d: 'M5 12.5l4.5 4.5L19 7.5' }]],
    warn: [['path', { d: 'M12 3.5L2.5 20h19L12 3.5z' }], ['path', { d: 'M12 10v4.5' }], ['path', { d: 'M12 17.4v.1' }]],
    danger: [['circle', { cx: 12, cy: 12, r: 9 }], ['path', { d: 'M12 7.5v5.5' }], ['path', { d: 'M12 16.4v.1' }]],
    info: [['circle', { cx: 12, cy: 12, r: 9 }], ['path', { d: 'M12 11v5.5' }], ['path', { d: 'M12 7.6v.1' }]],
    cloud: [['path', { d: 'M7 18.5h10a4 4 0 0 0 .4-7.98A6 6 0 0 0 6 9.6 4.5 4.5 0 0 0 7 18.5z' }]],
    cloudOff: [['path', { d: 'M7 18.5h10a4 4 0 0 0 .4-7.98A6 6 0 0 0 6 9.6 4.5 4.5 0 0 0 7 18.5z' }], ['path', { d: 'M4 4l16 16' }]],
    clock: [['circle', { cx: 12, cy: 12, r: 9 }], ['path', { d: 'M12 7v5l3.5 2' }]],
    backspace: [['path', { d: 'M9 5h11v14H9l-6-7z' }], ['path', { d: 'M12 9l6 6M18 9l-6 6' }]],
    checkCircle: [['circle', { cx: 12, cy: 12, r: 9 }], ['path', { d: 'M7.5 12.5l3 3 6-6' }]]
  };

  function Icon(props) {
    var parts = ICONS[props.name] || [];
    return h('svg', {
      className: cx('tfm-icon', props.className), viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', focusable: 'false'
    }, parts.map(function (p, i) { return h(p[0], Object.assign({ key: i }, p[1])); }));
  }

  var TONE_ICON = { ok: 'checkCircle', warn: 'warn', danger: 'danger', info: 'info' };

  function Button(props) {
    var variant = props.variant || 'filled', mode = props.mode || 'field';
    var rest = Object.assign({}, props);
    ['variant', 'mode', 'icon', 'block', 'className', 'children'].forEach(function (k) { delete rest[k]; });
    return h('button', Object.assign({ type: 'button' }, rest, {
      className: cx('tfm', 'tfm-btn', 'tfm-btn--' + variant, 'tfm-btn--' + mode, props.block && 'tfm-btn--block', props.className)
    }), props.icon ? h(Icon, { name: props.icon }) : null, props.children);
  }

  function StatusPill(props) {
    var tone = props.tone || 'ok';
    return h('span', { className: cx('tfm', 'tfm-pill', 'tfm-pill--' + tone, props.className) },
      h(Icon, { name: props.icon || TONE_ICON[tone] }), props.children);
  }

  var SYNC_TEXT = {
    sw: { synced: 'Imetumwa', pending: 'Inasubiri kutumwa', offline: 'Nje ya mtandao' },
    en: { synced: 'Synced', pending: 'Waiting to send', offline: 'Offline, saved on phone' }
  };
  var SYNC_ICON = { synced: 'check', pending: 'clock', offline: 'cloudOff' };

  function SyncBadge(props) {
    var state = props.state || 'synced', lang = props.lang || 'sw';
    var label = props.label || (SYNC_TEXT[lang] || SYNC_TEXT.en)[state];
    return h('span', { className: cx('tfm', 'tfm-sync', 'tfm-sync--' + state, props.className), role: 'status' },
      h('span', { className: 'tfm-sync__dot' }, h(Icon, { name: SYNC_ICON[state] })),
      h('span', null, label),
      props.time ? h('span', { className: 'tfm-sync__time tfm-num' }, props.time) : null);
  }

  function initials(name) {
    return (name || '').split(/[\s&]+/).filter(Boolean).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join('');
  }

  function WorkerCard(props) {
    var kind = props.kind || 'salaried';
    var meta = props.meta || (kind === 'day'
      ? 'Kibarua · KES 13/kg'
      : 'Mshahara · lengo ' + (props.target != null ? props.target : 16) + ' kg');
    return h('button', {
      type: 'button', onClick: props.onClick, 'aria-pressed': !!props.selected,
      className: cx('tfm', 'tfm-worker', props.selected && 'tfm-worker--selected', props.className)
    },
      props.photo
        ? h('img', { className: 'tfm-worker__photo', src: props.photo, alt: '' })
        : h('span', { className: 'tfm-worker__photo', 'aria-hidden': 'true' }, initials(props.name)),
      h('span', { className: 'tfm-worker__body' },
        h('span', { className: 'tfm-worker__name', style: { display: 'block' } }, props.name),
        h('span', { className: 'tfm-worker__meta', style: { display: 'block' } }, meta)),
      props.kgToday != null ? h('span', { className: 'tfm-worker__kg tfm-num' }, props.kgToday + ' kg') : null,
      props.selected ? h(Icon, { name: 'checkCircle', className: 'tfm-worker__check' }) : null);
  }

  function NumberPad(props) {
    var value = props.value != null ? String(props.value) : '';
    var unit = props.unit || 'kg';
    function press(k) {
      if (!props.onChange) return;
      var next = value;
      if (k === 'back') next = value.slice(0, -1);
      else if (k === '.') { if (value.indexOf('.') === -1) next = (value || '0') + '.'; }
      else {
        var dec = value.split('.')[1];
        if (dec != null && dec.length >= (props.decimals != null ? props.decimals : 1)) return;
        if (value.replace('.', '').length >= (props.maxDigits || 4)) return;
        next = value === '0' ? k : value + k;
      }
      props.onChange(next);
    }
    var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'];
    return h('div', { className: cx('tfm', 'tfm-pad', props.className) },
      props.label ? h('div', { className: 'tfm-pad__label' }, props.label) : null,
      h('div', { className: 'tfm-pad__display', 'aria-live': 'polite' },
        h('span', { className: cx('tfm-pad__value', 'tfm-num', !value && 'tfm-pad__value--empty') }, value || '0'),
        h('span', { className: 'tfm-pad__unit' }, unit)),
      h('div', { className: 'tfm-pad__keys' }, keys.map(function (k) {
        return h('button', {
          key: k, type: 'button', className: 'tfm-key tfm-num', onClick: function () { press(k); },
          'aria-label': k === 'back' ? (props.backLabel || 'Futa') : k === '.' ? 'decimal point' : k
        }, k === 'back' ? h(Icon, { name: 'backspace' }) : k);
      })),
      props.onDone ? h(Button, { mode: 'field', block: true, icon: 'check', onClick: props.onDone, disabled: !value || Number(value) === 0 }, props.doneLabel || 'Hifadhi · Save') : null);
  }

  function StatCard(props) {
    return h('div', { className: cx('tfm', 'tfm-stat', props.className) },
      h('div', { className: 'tfm-stat__label' }, props.label),
      h('div', { className: 'tfm-stat__value' },
        h('span', { className: 'tfm-stat__num tfm-num' }, props.value),
        props.unit ? h('span', { className: 'tfm-stat__unit' }, props.unit) : null),
      (props.note || props.status) ? h('div', { className: 'tfm-stat__note' },
        props.status ? h(StatusPill, { tone: props.status.tone }, props.status.label) : null,
        props.note ? h('span', null, props.note) : null) : null);
  }

  function AlertCard(props) {
    var tone = props.tone || 'warn';
    return h('div', { className: cx('tfm', 'tfm-alert', 'tfm-alert--' + tone, props.className), role: tone === 'danger' ? 'alert' : 'status' },
      h('span', { className: 'tfm-alert__icon' }, h(Icon, { name: TONE_ICON[tone] })),
      h('div', { className: 'tfm-alert__body' },
        h('div', { className: 'tfm-alert__head' },
          h('span', { className: 'tfm-alert__title' }, props.title),
          props.time ? h('span', { className: 'tfm-alert__time tfm-num' }, props.time) : null),
        props.children ? h('p', { className: 'tfm-alert__text' }, props.children) : null,
        props.actionLabel ? h('div', { className: 'tfm-alert__actions' },
          h(Button, { variant: 'text', mode: 'owner', onClick: props.onAction }, props.actionLabel)) : null));
  }

  var api = { Button: Button, StatusPill: StatusPill, SyncBadge: SyncBadge, WorkerCard: WorkerCard, NumberPad: NumberPad, StatCard: StatCard, AlertCard: AlertCard, Icon: Icon };
  window.TeaFarmManager = Object.assign(window.TeaFarmManager || {}, api);
})();
