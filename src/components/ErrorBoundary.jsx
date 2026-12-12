import { Component } from 'react'
import { isChunkError, reloadOnce } from '../lib/fresh.js'

/** Never a black screen: a page that fails shows a clear card with one action.
 *  A failure caused by a new release (old code file gone) reloads by itself instead. */
export default class ErrorBoundary extends Component {
  state = { err: null }
  static getDerivedStateFromError(err) { return { err } }
  componentDidCatch(err) { if (isChunkError(err)) reloadOnce() }
  componentDidUpdate(prev) { if (prev.k !== this.props.k && this.state.err) this.setState({ err: null }) }
  render() {
    if (!this.state.err) return this.props.children
    const ar = (document.documentElement.lang || 'ar') === 'ar'
    const fresh = isChunkError(this.state.err)
    return <div className="view"><div className="card oops" role="alert">
      <h2 className="h2">{fresh ? (ar ? 'يوجد تحديث جديد للمنصة' : 'A new version is available') : (ar ? 'لم تُفتح هذه الصفحة' : 'This page did not open')}</h2>
      <p className="muted">{fresh ? (ar ? 'جارٍ تحميل أحدث نسخة. تقدّمك محفوظ.' : 'Loading the latest version. Your progress is saved.') : (ar ? 'حدثت مشكلة في العرض. تقدّمك محفوظ، حاول إعادة تحميل الصفحة.' : 'Something went wrong while showing it. Your progress is saved; try loading it again.')}</p>
      <div className="row"><button type="button" className="btn" onClick={() => location.reload()}>{ar ? 'أعد التحميل' : 'Reload'}</button>
        {!fresh && <a className="btn ghost" href="#home" onClick={() => this.setState({ err: null })}>{ar ? 'الرئيسية' : 'Home'}</a>}</div>
    </div></div>
  }
}
