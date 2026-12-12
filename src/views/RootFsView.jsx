import { useT } from '../lib/i18n.jsx'
import FeatureHero from '../components/FeatureHero.jsx'
import { LiquidButton } from '../components/liquid/Liquid.jsx'
import RootMap from '../components/RootMap.jsx'

/** #rootfs — the Linux root folder map as a standalone reference page. */
export default function RootFsView() {
  const { p } = useT()
  return <div className="view rootfs-view">
    <FeatureHero art="lab" icon="folder" eyebrow={p({ ar: 'خريطة فولدرات Linux', en: 'Linux folder map' })}
      title={p({ ar: 'كل فولدر في Linux بيعمل إيه؟', en: 'What does every Linux folder do?' })}
      lead={p({ ar: 'دوس على أي اسم في ls / أو في الشجرة. هتلاقي الشرح، اللي جوّاه، وأوامر تجرّبها.', en: 'Tap any name in ls / or in the tree for the explanation, what is inside, and commands to try.' })}>
      <LiquidButton color="lime" icon="terminal" label={p({ ar: 'جرّب في Linux Lab', en: 'Try it in Linux Lab' })} href="#lab" />
    </FeatureHero>
    <RootMap />
  </div>
}
