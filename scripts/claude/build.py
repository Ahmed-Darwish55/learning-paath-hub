"""Builds public/data/courses/claude.json from c1..c9.py.

    python3 scripts/claude/build.py
"""
import json, os, sys, importlib
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
root = os.path.dirname(os.path.dirname(here))
secs = []
for i in range(1, 10):
    try:
        secs.append(importlib.import_module('c%d' % i).SECTION)
    except ModuleNotFoundError:
        pass
course = {
    'id': 'claude', 'provider': 'Anthropic', 'url': 'https://academy.claude.com/',
    'instructor': 'Anthropic Academy',
    'title': {'ar': 'Claude خطوة بخطوة', 'en': 'Claude, step by step'},
    'scope': {'ar': 'كل مقررات Anthropic المجانية', 'en': 'Every free Anthropic course'},
    'intro': {'ar': 'مقرر واحد يجمع كل المقررات المجانية من Anthropic: الـ 30 مقررًا على Claude Academy، والـ 5 مقررات التفاعلية على GitHub. كل درس مكتوب من المادة الرسمية نفسها، ومعه رسم يشرح الفكرة وسؤال في كل محطة، ورابط إلى الدرس الأصلي.',
              'en': 'One course that gathers every free Anthropic course: the 30 courses on Claude Academy and the 5 interactive notebooks on GitHub. Every lesson is rewritten from the official material, with a drawing per idea, a check at every stop and a link to the original lesson.'},
    'sections': secs,
}
for s in secs:
    for l in s['lessons']:
        l['min'] = max(10, 6 * len(l['chapters']))  # study time in the hub, not the length of the source lessons
ids = set()
for s in secs:
    for l in s['lessons']:
        assert l['id'] not in ids, l['id']; ids.add(l['id'])
        for ch in l['chapters']:
            assert ch.get('check') or ch.get('do'), (l['id'], ch['id'])
            c = ch.get('check')
            if c: assert 0 <= c['a'] < len(c['o']['ar']), (l['id'], ch['id'])
    for q in s['quiz']:
        assert 0 <= q['a'] < len(q['o'])
out = os.path.join(root, 'public/data/courses/claude.json')
open(out, 'w', encoding='utf-8').write(json.dumps(course, ensure_ascii=False, indent=1) + '\n')
n = sum(len(s['lessons']) for s in secs); st = sum(len(l['chapters']) for s in secs for l in s['lessons'])
print(len(secs), 'sections,', n, 'lessons,', st, 'stops,', sum(1 for s in secs for l in s['lessons'] for c in l['chapters'] if c.get('fig')), 'figures')
