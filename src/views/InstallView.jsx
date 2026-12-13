import { useT } from '../lib/i18n.jsx'
import FeatureHero from '../components/FeatureHero.jsx'
import InstallSim from '../components/InstallSim.jsx'

/** #install (and #install-<stage>) — install Ubuntu Server yourself, screen by screen, like lesson 1.6. */
export default function InstallView({ route }) {
  const { p } = useT()
  return <div className="view install-view">
    <FeatureHero art="lab" icon="disk" eyebrow={p({ ar: 'محاكاة تثبيت Linux', en: 'Linux install simulator' })}
      title={p({ ar: 'ثبّت Ubuntu Server خطوة بخطوة', en: 'Install Ubuntu Server step by step' })}
      lead={p({ ar: 'الشاشات نفسها التي في درس 1.6. شغّل الجهاز، واضغط F12، وأكمل حتى تدخل إلى سيرفرك.', en: 'The same screens as lesson 1.6. Power on, press F12, and go all the way to logging in to your server.' })} />
    <InstallSim start={route.stage} />
  </div>
}
