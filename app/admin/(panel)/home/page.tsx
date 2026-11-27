'use client';
import { SettingsForm } from '@/components/admin/SettingsForm';
import { FieldInput } from '@/components/admin/Resource';

const NAMES: Record<string, string> = { categories: 'Shop by category', best: 'Best sellers', new: 'Fresh from the kitchen (new products)', story: 'Our story', why: 'Why families choose us', testimonials: 'Kind words (testimonials)', gallery: 'Inside our kitchen (gallery)', newsletter: 'Newsletter sign-up' };

export default function HomeContent() {
  return (
    <>
      <h1 className="h">Homepage</h1>
      <p className="hsub">Change the words and pictures on the home page, and choose which sections show and in what order. To rotate several hero pictures or schedule a festival banner, use <a href="/admin/banners">Banners</a>.</p>
      <SettingsForm section="home" title="Hero (top of the page)" fields={[
        { k: 'hero_eyebrow', label: 'Small line above the headline', type: 'text', wide: true },
        { k: 'hero_title', label: 'Headline', type: 'text', wide: true },
        { k: 'hero_sub', label: 'Subheading', type: 'textarea' },
        { k: 'hero_image', label: 'Hero picture', type: 'image' },
        { k: 'hero_alt', label: 'Hero picture description (for screen readers)', type: 'text', wide: true },
      ]}>
        {(v, set) => (
          <>
            <section className="card"><h2>Sections</h2><p className="muted" style={{ marginBottom: 10 }}>Tick to show. Use the arrows to change the order.</p>
              {(v.sections || []).map((s: any, i: number) => (
                <div key={s.key} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0', borderBottom: '1px solid #EFDFC7' }}>
                  <label className="chk" style={{ flex: 1 }}><input type="checkbox" checked={s.on} onChange={(e) => set('sections', v.sections.map((x: any, j: number) => (j === i ? { ...x, on: e.target.checked } : x)))} />{NAMES[s.key] || s.key}</label>
                  <button type="button" className="ib" aria-label="Move up" disabled={i === 0} onClick={() => { const a = [...v.sections]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; set('sections', a); }}>↑</button>
                  <button type="button" className="ib" aria-label="Move down" disabled={i === v.sections.length - 1} onClick={() => { const a = [...v.sections]; [a[i + 1], a[i]] = [a[i], a[i + 1]]; set('sections', a); }}>↓</button>
                </div>
              ))}
            </section>
            <section className="card"><h2>Our story</h2><div className="fg c2">
              <FieldInput f={{ k: 'story_title', label: 'Heading', type: 'text', wide: true }} v={v.story_title} set={(x) => set('story_title', x)} folder="site" />
              <FieldInput f={{ k: 'story_body', label: 'Story', type: 'textarea', hint: 'Leave a blank line between paragraphs.' }} v={v.story_body} set={(x) => set('story_body', x)} folder="site" />
              <FieldInput f={{ k: 'story_image', label: 'Picture', type: 'image' }} v={v.story_image} set={(x) => set('story_image', x)} folder="site" />
            </div></section>
            <section className="card"><h2>Why families choose us</h2>
              {(v.why || []).map((w: any, i: number) => (
                <div key={i} className="fg c2" style={{ paddingBottom: 10, marginBottom: 10, borderBottom: '1px solid #EFDFC7' }}>
                  <label className="f"><span>Point {i + 1}</span><input value={w.t} onChange={(e) => set('why', v.why.map((x: any, j: number) => (j === i ? { ...x, t: e.target.value } : x)))} /></label>
                  <label className="f"><span>Short explanation</span><input value={w.d} onChange={(e) => set('why', v.why.map((x: any, j: number) => (j === i ? { ...x, d: e.target.value } : x)))} /></label>
                  <div className="w"><button type="button" className="b dg s" onClick={() => set('why', v.why.filter((_: any, j: number) => j !== i))}>Remove point</button></div>
                </div>
              ))}
              {(v.why || []).length < 8 && <button type="button" className="b g s" onClick={() => set('why', [...(v.why || []), { t: '', d: '' }])}>+ Add point</button>}
            </section>
            <section className="card"><h2>Newsletter section</h2><div className="fg c2">
              <FieldInput f={{ k: 'newsletter_title', label: 'Heading', type: 'text' }} v={v.newsletter_title} set={(x) => set('newsletter_title', x)} folder="site" />
              <FieldInput f={{ k: 'newsletter_sub', label: 'Text', type: 'text' }} v={v.newsletter_sub} set={(x) => set('newsletter_sub', x)} folder="site" />
            </div></section>
          </>
        )}
      </SettingsForm>
    </>
  );
}
