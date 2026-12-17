"""Helpers for writing the Claude course (public/data/courses/claude.json).

Content rule: every stop is rewritten in فصحى from the official Anthropic material
(academy.claude.com lessons and github.com/anthropics/courses notebooks), one idea per line.
Figures are hand-written per stop with the StopFigure types (see scripts/figs/lib.py)."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'figs'))
from lib import *  # noqa: F401,F403  (N, flow, routes, compare, matrix, layers, ladder, anatomy, tree, timeline, decide, bars)

AC = 'https://academy.claude.com/courses/'
GH = 'https://github.com/anthropics/courses/tree/master/'


def it(t, d):
    return {'t': t, 'd': d}


def lst(lead, *pairs):
    """a definition list block: lst('عنوان:', ('مصطلح', 'شرح'), ...)"""
    return {'lead': lead, 'items': [it(t, d) for t, d in pairs]}


def Q(q, opts, a, why=None, hint=None):
    out = {'q': {'ar': q}, 'o': {'ar': list(opts)}, 'a': a}
    if why:
        out['why'] = {'ar': why}
    if hint:
        out['hint'] = {'ar': hint}
    return out


def S(id, t, body, fig=None, q=None, tip=None, warn=None, work=None, do=None):
    ar, en = t
    ch = {'id': id, 't': {'ar': ar, 'en': en}, 'body': {'ar': body}}
    if fig:
        ch['fig'] = fig
    if tip:
        ch['tip'] = {'ar': tip}
    if warn:
        ch['warn'] = {'ar': warn}
    if work:
        ch['work'] = {'ar': work}
    if q:
        ch['check'] = q
    if do:
        ch['do'] = {'task': {'ar': do[0]}, **({'sol': {'ar': do[1]}} if len(do) > 1 else {})}
    return ch


def L(id, en, ar, mins, url, learn, points, stops, links=None, src=None):
    out = {'id': id, 'min': mins, 'title': en, 'ar': ar, 'video': url,
           'learn': {'ar': learn}, 'points': {'ar': points}, 'chapters': stops}
    if src:
        out['src'] = src
    if links:
        out['links'] = links
    return out


def SEC(id, en, ar, summary, lessons, quiz):
    return {'id': id, 'title': {'ar': ar, 'en': en}, 'summary': {'ar': summary},
            'lessons': lessons, 'quiz': [{'q': {'ar': q}, 'o': list(o), 'a': a, 'why': {'ar': w}} for q, o, a, w in quiz]}
