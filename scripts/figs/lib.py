"""Tiny helpers for writing lesson-stop figures (chapter.fig). See src/components/lesson/StopFigure.jsx for the types."""


def T(v):
    """('ar', 'en') -> {'ar','en'}; None stays None; a plain str stays a str (language-neutral, e.g. a name)."""
    if v is None or isinstance(v, (str, dict)):
        return v
    ar, en = v
    return {'ar': ar, 'en': en}


def clean(d):
    return {k: v for k, v in d.items() if v is not None}


def N(t=None, d=None, c=None, ic=None, tone=None, tag=None, **kw):
    """a node / step / item"""
    if 'cond' in kw:
        kw['if'] = kw.pop('cond')
    return clean({'t': T(t), 'd': T(d), 'c': c, 'ic': ic, 'tone': tone, 'tag': T(tag), **{k: T(v) if isinstance(v, tuple) else v for k, v in kw.items()}})


def fig(type_, cap=None, **kw):
    out = {'type': type_}
    for k, v in kw.items():
        if v is None:
            continue
        out[k] = T(v) if isinstance(v, tuple) else v
    if cap:
        out['cap'] = T(cap)
    return out


def flow(steps, cap=None, via=None, vertical=None):
    return fig('flow', cap, steps=steps, via=[T(v) for v in via] if via else None, vertical=vertical)


def routes(rows, cap=None):
    return fig('routes', cap, rows=[clean({'h': T(h), 'tone': tone, 'steps': steps, 'via': [T(v) for v in via] if via else None}) for (h, tone, steps, *rest) in rows for via in [rest[0] if rest else None]])


def compare(cols, cap=None, keys=None):
    return fig('compare', cap, keys=[T(k) for k in keys] if keys else None,
               cols=[clean({'h': T(c.get('h')), 'c': c.get('c'), 'ic': c.get('ic'), 'tone': c.get('tone'), 'tag': T(c.get('tag')),
                            'rows': [r if isinstance(r, dict) else T(r) for r in c['rows']]}) for c in cols])


def matrix(cols, rows, cap=None, corner=None):
    """rows: (label or {'c':code}, [cells], tone?) ; cells 'y' 'n' '~' or ('ar','en') or {'c':code}"""
    out = []
    for r in rows:
        h, cells, *rest = r
        row = {'v': [x if x in ('y', 'n', '~') or isinstance(x, dict) else T(x) for x in cells]}
        if isinstance(h, dict) and 'c' in h:
            row['c'] = h['c']
            if 'h' in h:
                row['h'] = T(h['h'])
        else:
            row['h'] = T(h)
        if rest and rest[0]:
            row['tone'] = rest[0]
        out.append(row)
    return fig('matrix', cap, cols=[T(c) for c in cols], rows=out, corner=corner)


def layers(items, cap=None, top=None, bottom=None):
    return fig('layers', cap, items=items, top=top, bottom=bottom)


def ladder(items, cap=None):
    return fig('ladder', cap, items=items)


def anatomy(parts, cap=None, prompt=None):
    """parts: (token, ('ar','en') label or None, ('ar','en') detail or None, join?)"""
    out = []
    for p in parts:
        x, t, *rest = p
        d = rest[0] if len(rest) > 0 else None
        join = rest[1] if len(rest) > 1 else None
        out.append(clean({'x': x, 't': T(t), 'd': T(d), 'join': join or None}))
    return fig('anatomy', cap, parts=out, prompt=prompt)


def tree(root, cap=None):
    return fig('tree', cap, root=root)


def timeline(items, cap=None):
    return fig('timeline', cap, items=items)


def decide(q, out, cap=None):
    return fig('decide', cap, q=q, out=out)


def bars(items, cap=None):
    return fig('bars', cap, items=items)


def disks(groups, cap=None, file=None, total=None, fileLabel=None):
    groups = [clean({'h': T(g.get('h')), 'disks': g['disks']}) for g in groups]
    return fig('disks', cap, groups=groups, file=file, total=total, fileLabel=fileLabel)


def D(name, blocks, fail=None, size=None):
    return clean({'name': name, 'blocks': blocks, 'fail': fail, 'size': size})
