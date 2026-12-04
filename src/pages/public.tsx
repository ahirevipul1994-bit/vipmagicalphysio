import { Link, useParams } from 'wouter';
import { ArrowRight, Lock } from 'lucide-react';
import { services, type EnquiryKind } from '@/lib/business';
import { useI18n, type TKey } from '@/lib/i18n';
import { serviceDetails, education, articles, ebooks, faqs } from '@/lib/content';
import { PageHero, Reveal, ReviewBanner, ContactActions, useSeo, useOwnerContent, useSettings } from '@/components/site';
import NotFound from '@/pages/not-found';
import { Localized } from '@/components/localized';
import { CommunityLinks, ServiceVideos, WhatsAppAppointment } from '@/components/community';

const founderPortrait = `${import.meta.env.BASE_URL}images/dr-vipul-ahire.webp`;

function OwnerBody({ slug, fallback }: { slug: string; fallback: string[] }) {
  const page = useOwnerContent(slug);
  const paras = page ? page.body.split(/\n{2,}/) : fallback;
  return <Localized><div className="space-y-5 text-lg leading-relaxed">{paras.map((p, i) => <p key={i}>{p}</p>)}</div></Localized>;
}

export function AboutPage() {
  useSeo('About Dr. Vipul Ahire (Physio)', 'Meet the founder of VIP MAGICAL PHYSIO and our ethical, patient-centred care approach in Shirur.');
  const owner = useOwnerContent('about');
  return (<Localized>
    <PageHero kicker="About" title={owner?.title || 'Honest care, at a human pace.'} intro="VIP MAGICAL PHYSIO is led by Dr. Vipul Ahire (Physio) in Shirur, Pune District." />
    <section className="mx-auto grid max-w-5xl gap-12 px-5 py-16 md:grid-cols-[220px_1fr]">
      <figure className="max-w-xs md:max-w-none">
        <img src={founderPortrait} alt="Dr. Vipul Ahire (Physio)" width={800} height={1000} loading="lazy" decoding="async" className="aspect-[4/5] w-full rounded-[2rem] object-cover" />
        <figcaption className="mt-3 text-sm text-muted-foreground">Dr. Vipul Ahire (Physio)</figcaption>
      </figure>
      <div>
        <OwnerBody slug="about" fallback={[
          'The practice was set up for people who want to keep doing ordinary, important things: walking to the market, managing stairs, getting up after sitting, caring for grandchildren.',
          'Our approach is simple. We listen, we assess carefully, and we explain what we find in plain language. We set goals with you and your family, not for you.',
          'We will never pressure you into more sessions than you need, and we will tell you honestly if another professional is better placed to help.',
        ]} />
        <p className="mt-8 rounded-2xl bg-secondary p-5 text-sm text-muted-foreground">Professional qualifications and registration details will be published here once verified by the owner.</p>
      </div>
    </section>
  </Localized>);
}

export function ServicesPage() {
  useSeo('Physiotherapy services', 'Orthopaedic, neurological, post-operative, geriatric, home visit and online physiotherapy services in Shirur, Pune.');
  return (<Localized>
    <PageHero kicker="Services" title="Six ways we can help you move." intro="Every plan starts with an individual assessment. Nothing here is a promise of a specific result." />
    <section className="mx-auto grid max-w-7xl gap-5 px-5 py-16 md:grid-cols-2">
      {services.map((s, i) => (
        <Reveal key={s.slug} delay={(i % 2) * 80}>
          <Link href={`/services/${s.slug}`} data-testid={`card-service-${s.slug}`} className="lift group flex h-full flex-col rounded-3xl border border-border bg-card p-8">
            <span className="font-display text-accent">{String(i + 1).padStart(2, '0')}</span>
            <h2 className="font-display mt-3 text-3xl">{s.name}</h2>
            <p className="mt-2 text-lg text-muted-foreground">{s.description}</p>
            <span className="mt-auto inline-flex items-center gap-2 pt-6 font-semibold text-primary">Learn more <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
          </Link>
        </Reveal>
      ))}
    </section>
  </Localized>);
}

export function ServiceDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const s = services.find(x => x.slug === slug);
  const d = slug ? serviceDetails[slug] : undefined;
  useSeo(s?.name ?? 'Service', s?.description ?? 'Physiotherapy service');
  const owner = useOwnerContent(`service-${slug}`);
  if (!s || !d) return <NotFound />;
  const kind: EnquiryKind = slug === 'home-visit-physiotherapy' ? 'HOME_VISIT' : slug === 'online-consultation' ? 'ONLINE' : 'CLINIC';
  return (<Localized>
    <PageHero kicker="Service" title={owner?.title || s.name} intro={owner?.body || s.description} />
    <section className="mx-auto grid max-w-6xl gap-12 px-5 py-16 md:grid-cols-2">
      <div><h2 className="font-display text-3xl">Who it may help</h2><ul className="mt-5 space-y-3 text-lg">{d.forWhom.map(x => <li key={x} className="flex gap-3"><span className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-accent" />{x}</li>)}</ul></div>
      <div><h2 className="font-display text-3xl">How we approach it</h2><ol className="mt-5 space-y-4 text-lg">{d.approach.map((x, i) => <li key={x} className="flex gap-4"><span className="font-display text-2xl text-accent">{i + 1}</span>{x}</li>)}</ol></div>
      <p className="rounded-2xl bg-secondary p-6 text-lg md:col-span-2">{d.note}</p>
      <div className="space-y-6 md:col-span-2"><h2 className="font-display mb-6 text-3xl">Request this service</h2><Link className="clinic-button" href={`/book?kind=${kind}`}>Request an appointment<ArrowRight size={18} aria-hidden="true" /></Link></div>
    </section>
    <ServiceVideos service={slug}/>
  </Localized>);
}

export function EducationPage({ topic }: { topic: string }) {
  const { t } = useI18n();
  const e = education[topic]!;
  useSeo(e.title, e.summary);
  const owner = useOwnerContent(`education-${topic}`);
  const tabs: [string, TKey][] = [['pain', 'pain'], ['exercise', 'exercise'], ['healthy-ageing', 'ageing']];
  return (<Localized>
    <PageHero kicker="General education" title={owner?.title || e.title} intro={e.summary} />
    <section className="mx-auto max-w-3xl px-5 py-12">
      <nav className="mb-10 flex flex-wrap gap-2" aria-label="Topics">{tabs.map(([s, k]) => <Link key={s} href={`/education/${s}`} className={`rounded-full px-4 py-2 ${s === topic ? 'bg-primary text-primary-foreground' : 'bg-secondary'}`}>{t(k)}</Link>)}</nav>
      <OwnerBody slug={`education-${topic}`} fallback={e.body} />
      <p className="mt-10 border-l-4 border-accent pl-4 text-muted-foreground">This information is general and not individual advice. Please seek an assessment for guidance specific to you.</p>
    </section>
  </Localized>);
}

export function BlogPage() {
  useSeo('Articles', 'Practical, general movement articles for older adults and caregivers.');
  return (<Localized>
    <PageHero kicker="Articles" title="Notes for everyday movement." intro="Short, general guides. These are educational pieces, not personal advice." />
    <section className="mx-auto max-w-4xl space-y-6 px-5 py-14">
      {articles.map(a => (
        <Reveal key={a.slug}><article id={a.slug} className="rounded-3xl border border-border bg-card p-8" data-testid={`card-article-${a.slug}`}>
          <h2 className="font-display text-3xl">{a.title}</h2><p className="mt-2 text-muted-foreground">{a.summary}</p>
          <div className="mt-5 space-y-3 text-lg">{a.body.map(p => <p key={p}>{p}</p>)}</div>
        </article></Reveal>
      ))}
    </section>
  </Localized>);
}

export function EbooksPage() {
  useSeo('eBooks (coming later)', 'Planned plain-language guides. Not yet available.');
  return (<Localized>
    <PageHero kicker="eBooks" title="Guides in preparation." intro="These titles are planned and not yet available. There is no checkout or payment on this website." />
    <section className="mx-auto grid max-w-6xl gap-6 px-5 py-14 md:grid-cols-3">
      {ebooks.map((b, i) => (
        <div key={b.title} className="flex flex-col rounded-3xl border border-border bg-card p-6" data-testid={`card-ebook-${i}`}>
          <div className={`grid aspect-[3/4] place-items-center rounded-2xl p-6 text-center ${['bg-primary text-primary-foreground', 'bg-accent text-accent-foreground', 'bg-secondary'][i]}`}><span className="font-display text-3xl">{b.title}</span></div>
          <p className="mt-4 flex-1 text-muted-foreground">{b.blurb}</p>
          <span className="mt-4 inline-flex items-center gap-2 self-start rounded-full bg-muted px-4 py-2 text-sm font-medium"><Lock className="h-4 w-4" />Not yet available</span>
        </div>
      ))}
    </section>
  </Localized>);
}

export function FaqsPage() {
  useSeo('Frequently asked questions', 'Answers about requests, home visits, referrals and online consultations.');
  return (<Localized>
    <PageHero kicker="FAQs" title="Questions, answered plainly." />
    <section className="mx-auto max-w-3xl px-5 py-12">
      {faqs.map((f, i) => (
        <details key={i} className="group border-b border-border py-5" data-testid={`faq-${i}`}>
          <summary className="font-display flex cursor-pointer list-none items-center justify-between text-2xl">{f.q}<span className="ml-4 text-accent transition-transform group-open:rotate-45">+</span></summary>
          <p className="mt-3 text-lg text-muted-foreground">{f.a}</p>
        </details>
      ))}
    </section>
  </Localized>);
}

export function ContactPage() {
  useSeo('Contact', 'Send a general question or request to VIP MAGICAL PHYSIO, Shirur.');
  const { data } = useSettings();
  return (<Localized>
    <PageHero kicker="Contact" title="Ask us anything." intro={data?.location} />
    <section className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1fr_1.6fr]">
      <div className="space-y-4"><h2 className="font-display text-2xl">Direct contact</h2><ContactActions />{data?.email && <a href={`mailto:${data.email}`} className="block underline">{data.email}</a>}<p className="text-muted-foreground">Hours: {data?.hours}</p></div>
      <WhatsAppAppointment />
    </section>
    <CommunityLinks/>
  </Localized>);
}

export function VideosPage() {
  useSeo('Videos', 'Service-related videos and playlists from our channel. General education only; individual results vary.');
  return <Localized><PageHero kicker="Videos" title="Learn with Dr. Vipul Ahire." intro="Service-related videos and playlists from our channel. General education only; individual results vary."/><ServiceVideos/><CommunityLinks/></Localized>;
}

const policies: Record<string, { title: string; body: string[] }> = {
  privacy: { title: 'Privacy policy', body: ['This website does not collect appointment request details. If you contact the clinic by WhatsApp or phone, the clinic uses the information you share to respond.', 'Please do not submit medical records or detailed health information through this website.', 'You may ask us to access or correct your details using the contact methods published on this site.', 'YouTube is contacted only when you load a video or follow a link. YouTube’s privacy and cookie policies then apply.', 'Following Google, Instagram or WhatsApp links opens a third-party service governed by its own privacy policy. WhatsApp appointment requests are not stored by this website.'] },
  terms: { title: 'Terms of use', body: ['Website content is general information and is not a substitute for individual assessment or medical advice.', 'A message or call is a request only. The clinic confirms appointments personally.', 'In an emergency, contact local emergency services.'] },
  refund: { title: 'Refund policy', body: ['No online payments are taken on this website.', 'Any refund terms for in-person services will be published here after owner review.'] },
};
export function PolicyPage({ name }: { name: 'privacy' | 'terms' | 'refund' }) {
  const p = policies[name]!;
  useSeo(p.title, `${p.title} for VIP MAGICAL PHYSIO (draft).`);
  return (<Localized>
    <PageHero kicker="Policy draft" title={p.title} />
    <section className="mx-auto max-w-3xl px-5 py-12"><ReviewBanner>This text is a starting draft and must be reviewed before being relied on.</ReviewBanner><OwnerBody slug={name} fallback={p.body} /></section>
  </Localized>);
}
