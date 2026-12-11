/* Course Studio helpers: read transcripts in several formats, build the course JSON, and an offline draft. */

/** Bookmarklet that runs on a Udemy course page (signed in) and downloads {course, sections[{title, lectures[{id,title,min,text}]}]}. */
export const BOOKMARKLET = `javascript:(async()=>{try{const slug=location.pathname.split('/')[2];const H={headers:{Accept:'application/json'}};const c=await(await fetch('/api-2.0/courses/'+slug+'/?fields[course]=id,title,url',H)).json();let u='/api-2.0/courses/'+c.id+'/subscriber-curriculum-items/?page_size=200&fields[lecture]=title,object_index,asset&fields[chapter]=title,object_index&fields[asset]=captions,time_estimation';const items=[];while(u){const j=await(await fetch(u,H)).json();items.push(...(j.results||[]));u=j.next}const out={course:{id:c.id,title:c.title,url:'https://www.udemy.com'+c.url},sections:[]};let s=null;let n=0;for(const it of items){if(it._class==='chapter'){s={title:it.title,lectures:[]};out.sections.push(s)}else if(it._class==='lecture'){if(!s){s={title:'Intro',lectures:[]};out.sections.push(s)}const caps=(it.asset&&it.asset.captions)||[];const cap=caps.find(x=>/^en/.test(x.locale_id||x.video_label||''))||caps[0];let text='';if(cap){try{const v=await(await fetch(cap.url)).text();text=v.split('\\n').filter(l=>l&&!/-->/.test(l)&&!/^\\d+$/.test(l)&&!/^WEBVTT/.test(l)).join(' ')}catch(e){}}if(text)n++;s.lectures.push({id:it.id,title:it.title,min:Math.round(((it.asset&&it.asset.time_estimation)||0)/60),text})}}const b=new Blob([JSON.stringify(out)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=slug+'-transcripts.json';a.click();alert('Learning Hub: '+out.sections.length+' sections, '+n+' lectures with captions. Drop the file in Course Studio.')}catch(e){alert('Learning Hub: open the course player page first ('+e.message+')')}})()`

const clean = s => String(s || '').replace(/\r/g, '').trim()
const stripCaps = t => t.split('\n').filter(l => l.trim() && !/-->/.test(l) && !/^\d+$/.test(l.trim()) && !/^WEBVTT/.test(l)).join(' ')

/** Parse whatever the user dropped/pasted into {course, sections}. */
export async function parseInput({ files = [], text = '', title = '', url = '' }) {
  for (const f of files) if (/\.json$/i.test(f.name)) {
    const j = JSON.parse(await f.text())
    if (j?.sections) return { course: { title: j.course?.title || title, url: j.course?.url || url }, sections: j.sections }
  }
  const lectures = []
  for (const f of [...files].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))) {
    const raw = await f.text()
    lectures.push({ id: f.name, title: f.name.replace(/\.(vtt|srt|txt)$/i, '').replace(/^\d+[\s._-]*/, ''), text: /\.(vtt|srt)$/i.test(f.name) ? stripCaps(raw) : clean(raw) })
  }
  if (lectures.length) return { course: { title, url }, sections: [{ title: title || 'Section 1', lectures }] }
  // pasted text: "# Section" and "## Lecture" headings; without headings, one lecture
  const sections = []; let s = null, l = null
  for (const line of clean(text).split('\n')) {
    let m
    if ((m = /^#\s+(.+)/.exec(line))) { s = { title: m[1], lectures: [] }; sections.push(s); l = null; continue }
    if ((m = /^##\s+(.+)/.exec(line))) { if (!s) { s = { title: title || 'Section 1', lectures: [] }; sections.push(s) } l = { id: 'p' + (s.lectures.length + 1), title: m[1], text: '' }; s.lectures.push(l); continue }
    if (!line.trim()) continue
    if (!l) { if (!s) { s = { title: title || 'Section 1', lectures: [] }; sections.push(s) } l = { id: 'p1', title: title || 'Lecture 1', text: '' }; s.lectures.push(l) }
    l.text += (l.text ? ' ' : '') + line.trim()
  }
  return { course: { title, url }, sections }
}

export const slugId = t => 'g' + String(t || 'course').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '').slice(0, 18) + Date.now().toString(36).slice(-3)
const words = t => String(t || '').split(/\s+/).filter(Boolean).length
const CMD_RX = /\b(sudo\s+[a-z][\w.-]*(?:\s+-{1,2}[\w=-]+)*(?:\s+[\w./:@~-]+){0,4}|(?:ls|cd|mkdir|rm|cp|mv|chmod|chown|cat|grep|apt|apt-get|systemctl|docker|docker-compose|psql|ssh|scp|ping|curl|wget|tar|nano|df|du|free|ip|ss|useradd|usermod|passwd|kubectl|git)\s+-{0,2}[\w./:@~=-]+(?:\s+-{0,2}[\w./:@~=-]+){0,3})/g

const STOPW = new Set(['to', 'and', 'you', 'so', 'with', 'then', 'the', 'a', 'an', 'every', 'first', 'it', 'is', 'do', 'not', 'we', 'will', 'that', 'this', 'in', 'on', 'of', 'for', 'or', 'if', 'as', 'are', 'group', 'add', 'your'])
/** Keep the command word, then flags/args until an English word or the end of the sentence. */
function tidyCmd(raw) {
  const out = []
  for (const [i, w] of raw.trim().split(/\s+/).entries()) {
    const end = /[.,;:]$/.test(w) && !/^\.+$/.test(w), clean = w.replace(/[,;:]$/, '').replace(/(?<=\w)\.$/, '')
    if (i > 0 && STOPW.has(clean.toLowerCase()) && !(out[0] === 'sudo' && i === 1)) break
    out.push(clean); if (end) break
  }
  return out.join(' ')
}

/** No-AI draft: first sentences as summary, commands by pattern. Clearly marked as a draft in the UI. */
export function offlineSection(sec, si) {
  const lessons = sec.lectures.map((l, li) => {
    const sentences = String(l.text || '').split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(s => words(s) > 5)
    const pick = sentences.filter((_, i) => i % Math.max(1, Math.floor(sentences.length / 5)) === 0).slice(0, 5)
    const cmds = [...new Set((String(l.text || '').match(CMD_RX) || []).map(tidyCmd).filter(c => c.includes(' ')))].slice(0, 6).map(c => ({ c, ar: '', en: '' }))
    return { lec: String(l.id), title: l.title, ar: l.title, min: l.min || Math.max(1, Math.round(words(l.text) / 140)), summary: { ar: pick.length ? pick : ['(مفيش نص للمحاضرة دي)'], en: pick.length ? pick : ['(no transcript)'] }, points: { ar: [], en: [] }, cmds }
  })
  return { title: { ar: sec.title, en: sec.title }, summary: { ar: '', en: '' }, lessons, quiz: [] }
}

/** Assemble generated sections into the hub's course JSON. */
export function assemble({ id, title, url, sections, draft }) {
  return {
    id, provider: 'Udemy', url: url || '', status: 'ready', generated: true, draft: !!draft, icon: 'sparkle',
    title: { ar: title, en: title }, scope: { ar: `${sections.length} أقسام`, en: `${sections.length} sections` },
    sections: sections.map((s, si) => ({
      id: 's' + (si + 1), title: s.title, summary: s.summary,
      lessons: (s.lessons || []).map((l, li) => ({ ...l, id: `l-${si + 1}-${li + 1}`, lec: /^\d+$/.test(String(l.lec)) ? +l.lec : undefined })),
      quiz: s.quiz || []
    })),
    hours: Math.round(sections.reduce((a, s) => a + (s.lessons || []).reduce((b, l) => b + (l.min || 0), 0), 0) / 6) / 10
  }
}
