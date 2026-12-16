"""Writes the hand-made stop figures into public/data/courses/linux.json (chapter.fig).

    python3 scripts/figs/build.py

Each sN.py holds F = {'lessonId/chapterId': fig}. A stop that is not listed gets no figure (on purpose)."""
import json, os, sys, importlib
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
root = os.path.dirname(os.path.dirname(here))
path = os.path.join(root, 'public/data/courses/linux.json')
src = open(path, encoding='utf-8').read()
course = json.loads(src)
F = {}
for m in ('s1', 's2', 's3', 's4'):
    try:
        F.update(importlib.import_module(m).F)
    except ModuleNotFoundError:
        pass
seen = set()
for s in course['sections']:
    for l in s['lessons']:
        for ch in l.get('chapters', []):
            key = l['id'] + '/' + ch['id']
            ch.pop('fig', None)
            if key in F:
                # keep key order readable: fig right after body
                items = list(ch.items()); out = {}
                for k, v in items:
                    out[k] = v
                    if k == 'body':
                        out['fig'] = F[key]
                if 'fig' not in out:
                    out['fig'] = F[key]
                ch.clear(); ch.update(out); seen.add(key)
missing = set(F) - seen
if missing:
    sys.exit('unknown stops: ' + ', '.join(sorted(missing)))
end = '\n' if src.endswith('\n') else ''
open(path, 'w', encoding='utf-8').write(json.dumps(course, ensure_ascii=False, indent=1) + end)
print(len(seen), 'figures written')
