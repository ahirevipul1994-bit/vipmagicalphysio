import { useState } from 'react';
import { Activity, ArrowDown, ArrowRight, ArrowUpRight, Building2, House, Languages, MapPin, MessageCircle, Phone, Video } from 'lucide-react';
import { Link, useSearch } from 'wouter';
import heroImage from '../../site/assets/img/hero-hands.jpg';
import { useOwnerContent, useSeo, useSettings } from '@/components/site';
import { defaultSettings } from '@/lib/business';
import { useI18n } from '@/lib/i18n';
import './clinic.css';

const copy = {
  en: {
    location: 'Shirur, Pune · Physiotherapy clinic', headline: 'Move better.', headlineAccent: 'Live fuller.',
    intro: 'Personalised physiotherapy with Dr. Vipul Ahire. Visit the clinic in Shirur, ask for a home visit, or speak with us online.',
    explore: 'Explore your options', imageAlt: 'Physiotherapist supporting a patient’s shoulder during an assessment',
    imageLabel: 'Care that starts with listening', imageNote: 'One-to-one physiotherapy', spoken: 'Marathi, Hindi & English', byAppointment: 'By appointment',
    careKicker: 'Ways to get care', careTitle: 'Care that fits your life.', careIntro: 'Not sure where to start? Choose what works for you and we’ll help with the next step.',
    clinic: 'Visit the clinic', clinicText: 'Meet in person in Shirur for an assessment and a plan based on your goals.',
    home: 'Request a home visit', homeText: 'Ask about a visit in or around Shirur if getting to the clinic is difficult.',
    online: 'Consult online', onlineText: 'Talk through your goals by video. We’ll let you know if an in-person assessment is more appropriate.',
    clinicLink: 'Request a clinic visit', homeLink: 'Ask about home visits', onlineLink: 'Ask about online care',
    founderKicker: 'Meet your physiotherapist', founderTitle: 'Dr. Vipul Ahire', founderText: 'Your first visit is a chance to talk about the movements and everyday activities that matter to you. Dr. Vipul Ahire takes time to hear your goals and explain the options before you decide what comes next.',
    founderLink: 'About the clinic', learnKicker: 'Patient education', learnTitle: 'Keep learning between visits.',
    learnText: 'Browse articles, videos and guides about movement and rehabilitation.',
    clinicLocation: 'Shirur, Pune', bookIntro: 'Choose the kind of visit you’d like. Then message or call the clinic to ask about availability.',
    visitType: 'How would you like to be seen?', whatsappAction: 'Continue on WhatsApp', call: 'Call the clinic',
    visitLabel: 'Preferred visit:',
    bookingNote: 'WhatsApp opens with a draft. Nothing is sent until you send it. The clinic will confirm whether a visit is available. Please don’t include medical records.',
    request: 'Hello, I’d like to request a physiotherapy appointment with VIP Magical Physio.', reply: 'Could you let me know what times are available?',
  },
  hi: {
    location: 'शिरूर, पुणे · फिज़ियोथेरेपी क्लिनिक', headline: 'आसानी से चलें।', headlineAccent: 'खुलकर जिएँ।',
    intro: 'डॉ. विपुल आहिरे के साथ आपकी ज़रूरतों के अनुसार फिज़ियोथेरेपी। शिरूर के क्लिनिक आएँ, घर पर सत्र का अनुरोध करें या ऑनलाइन बात करें।',
    explore: 'देखभाल के विकल्प देखें', imageAlt: 'जाँच के दौरान मरीज़ के कंधे को सहारा देते फिज़ियोथेरेपिस्ट',
    imageLabel: 'देखभाल की शुरुआत आपकी बात सुनने से', imageNote: 'व्यक्तिगत फिज़ियोथेरेपी', spoken: 'मराठी, हिंदी और अंग्रेज़ी', byAppointment: 'अपॉइंटमेंट से',
    careKicker: 'देखभाल के तरीके', careTitle: 'आपकी दिनचर्या के अनुकूल देखभाल।', careIntro: 'पता नहीं कहाँ से शुरू करें? अपने लिए सुविधाजनक विकल्प चुनें। अगले कदम में हम मदद करेंगे।',
    clinic: 'क्लिनिक आएँ', clinicText: 'जाँच और अपने लक्ष्यों के अनुसार योजना के लिए शिरूर में मिलें।',
    home: 'घर पर सत्र का अनुरोध करें', homeText: 'क्लिनिक आना मुश्किल हो तो शिरूर और आसपास घर पर सत्र के बारे में पूछें।',
    online: 'ऑनलाइन सलाह लें', onlineText: 'वीडियो पर अपने लक्ष्यों के बारे में बात करें। आमने-सामने जाँच बेहतर होगी तो हम बताएँगे।',
    clinicLink: 'क्लिनिक की अपॉइंटमेंट माँगें', homeLink: 'घर पर सत्र के बारे में पूछें', onlineLink: 'ऑनलाइन सलाह के बारे में पूछें',
    founderKicker: 'अपने फिज़ियोथेरेपिस्ट से मिलें', founderTitle: 'डॉ. विपुल आहिरे', founderText: 'पहली मुलाक़ात में उन गतिविधियों के बारे में बात करें जो आपके लिए ज़रूरी हैं। कोई फ़ैसला लेने से पहले डॉ. विपुल आहिरे आपकी बात सुनेंगे और विकल्प समझाएँगे।',
    founderLink: 'क्लिनिक के बारे में', learnKicker: 'मरीज़ों के लिए जानकारी', learnTitle: 'मुलाक़ातों के बीच भी सीखते रहें।',
    learnText: 'चलने-फिरने और पुनर्वास पर लेख, वीडियो और गाइड देखें।',
    clinicLocation: 'शिरूर, पुणे', bookIntro: 'मुलाक़ात का प्रकार चुनें। फिर उपलब्ध समय पूछने के लिए क्लिनिक को संदेश भेजें या कॉल करें।',
    visitType: 'आप किस तरह मिलना चाहेंगे?', whatsappAction: 'WhatsApp पर आगे बढ़ें', call: 'क्लिनिक को कॉल करें',
    visitLabel: 'मुलाक़ात का पसंदीदा प्रकार:',
    bookingNote: 'WhatsApp में तैयार संदेश खुलेगा। आपके भेजने तक कुछ भी नहीं भेजा जाएगा। क्लिनिक समय की पुष्टि करेगा। मेडिकल रिकॉर्ड न भेजें।',
    request: 'नमस्ते, मुझे VIP Magical Physio में फिज़ियोथेरेपी की अपॉइंटमेंट चाहिए।', reply: 'कृपया उपलब्ध समय बताएं।',
  },
  mr: {
    location: 'शिरूर, पुणे · फिजिओथेरपी क्लिनिक', headline: 'सहज हालचाल करा.', headlineAccent: 'मनमोकळं जगा.',
    intro: 'डॉ. विपुल आहिरे यांच्यासोबत तुमच्या गरजेनुसार फिजिओथेरपी. शिरूरच्या क्लिनिकला भेट द्या, घरी भेटीची विनंती करा किंवा ऑनलाइन बोला.',
    explore: 'सेवेचे पर्याय पाहा', imageAlt: 'तपासणीदरम्यान रुग्णाच्या खांद्याला आधार देणारे फिजिओथेरपिस्ट',
    imageLabel: 'तुमचं ऐकून काळजीची सुरुवात', imageNote: 'वैयक्तिक फिजिओथेरपी', spoken: 'मराठी, हिंदी आणि इंग्रजी', byAppointment: 'पूर्वनियोजित भेट',
    careKicker: 'सेवेचे पर्याय', careTitle: 'तुमच्या दिनक्रमाला साजेशी सेवा.', careIntro: 'सुरुवात कुठून करावी हे ठरत नाहीये? सोयीचा पर्याय निवडा. पुढच्या टप्प्यासाठी आम्ही मदत करू.',
    clinic: 'क्लिनिकला भेट द्या', clinicText: 'शिरूरमध्ये प्रत्यक्ष भेटून तपासणी करा आणि तुमच्या उद्दिष्टांनुसार योजना ठरवा.',
    home: 'घरच्या भेटीची विनंती करा', homeText: 'क्लिनिकला येणं कठीण असल्यास शिरूर आणि आसपास घरच्या भेटीबद्दल विचारा.',
    online: 'ऑनलाइन सल्ला घ्या', onlineText: 'तुमच्या उद्दिष्टांबद्दल व्हिडिओवर बोला. प्रत्यक्ष तपासणी अधिक योग्य असल्यास आम्ही सांगू.',
    clinicLink: 'क्लिनिक भेटीची विनंती करा', homeLink: 'घरच्या भेटीबद्दल विचारा', onlineLink: 'ऑनलाइन सल्ल्याबद्दल विचारा',
    founderKicker: 'आपल्या फिजिओथेरपिस्टची ओळख', founderTitle: 'डॉ. विपुल आहिरे', founderText: 'पहिल्या भेटीत तुमच्यासाठी महत्त्वाच्या असलेल्या दैनंदिन हालचालींबद्दल बोला. पुढचं ठरवण्याआधी डॉ. विपुल आहिरे तुमची उद्दिष्टं ऐकून पर्याय समजावून सांगतील.',
    founderLink: 'क्लिनिकची ओळख', learnKicker: 'रुग्णांसाठी माहिती', learnTitle: 'दोन भेटींदरम्यान शिकत राहा.',
    learnText: 'हालचाल आणि पुनर्वसनाबद्दल लेख, व्हिडिओ आणि मार्गदर्शक पाहा.',
    clinicLocation: 'शिरूर, पुणे', bookIntro: 'भेटीचा प्रकार निवडा. उपलब्ध वेळ विचारण्यासाठी क्लिनिकला संदेश पाठवा किंवा फोन करा.',
    visitType: 'तुम्हाला कोणत्या प्रकारची भेट हवी आहे?', whatsappAction: 'WhatsApp वर पुढे जा', call: 'क्लिनिकला फोन करा',
    visitLabel: 'पसंतीचा भेटीचा प्रकार:',
    bookingNote: 'WhatsApp मध्ये तयार संदेश दिसेल. तुम्ही पाठवल्याशिवाय तो जाणार नाही. क्लिनिक उपलब्ध वेळेची खात्री करेल. वैद्यकीय अहवाल पाठवू नका.',
    request: 'नमस्कार, मला VIP Magical Physio येथे फिजिओथेरपी भेटीची विनंती करायची आहे.', reply: 'कृपया उपलब्ध वेळ कळवा.',
  },
};

const careOptions = [
  { kind: 'CLINIC', label: 'clinic', detail: 'clinicText', action: 'clinicLink', icon: Building2 },
  { kind: 'HOME_VISIT', label: 'home', detail: 'homeText', action: 'homeLink', icon: House },
  { kind: 'ONLINE', label: 'online', detail: 'onlineText', action: 'onlineLink', icon: Video },
] as const;

export function ClinicHome() {
  const { lang, t } = useI18n();
  const text = copy[lang];
  const ownerContent = useOwnerContent('home');
  useSeo('Physiotherapy in Shirur, Pune', 'Physiotherapy with Dr. Vipul Ahire in Shirur, Pune. Request clinic care, a home visit or an online consultation.');

  return <div className="clinic-home">
    <section className="clinic-wrap clinic-hero" aria-labelledby="clinic-title">
      <div className="clinic-hero-copy">
        <p className="clinic-eyebrow"><span className="clinic-dot" />{text.location}</p>
        <h1 id="clinic-title" data-testid="text-hero-title">{ownerContent?.title || <>{text.headline}<br /><em>{text.headlineAccent}</em></>}</h1>
        <p className="clinic-hero-intro">{ownerContent?.body || text.intro}</p>
        <div className="clinic-actions">
          <Link href="/book" className="clinic-button" data-testid="link-hero-book">{t('heroCta')}<ArrowUpRight size={18} aria-hidden="true" /></Link>
          <a href="#care" className="clinic-button clinic-button-outline">{text.explore}<ArrowDown size={17} aria-hidden="true" /></a>
        </div>
      </div>
      <figure className="clinic-hero-picture">
        <img src={heroImage} width="1728" height="2304" alt={text.imageAlt} fetchPriority="high" />
        <figcaption><span className="clinic-photo-icon"><Activity size={22} aria-hidden="true" /></span><span><strong>{text.imageLabel}</strong><small>{text.imageNote}</small></span></figcaption>
      </figure>
    </section>

    <ul className="clinic-wrap clinic-facts" aria-label={text.location}>
      <li><MapPin aria-hidden="true" />{text.clinicLocation}</li>
      <li><Languages aria-hidden="true" />{text.spoken}</li>
      <li><Phone aria-hidden="true" />{text.byAppointment}</li>
    </ul>

    <section className="clinic-wrap clinic-care" id="care" aria-labelledby="care-title">
      <div className="clinic-section-head">
        <div><p className="clinic-eyebrow"><span className="clinic-dot" />{text.careKicker}</p><h2 id="care-title">{text.careTitle}</h2></div>
        <p>{text.careIntro}</p>
      </div>
      <div className="clinic-cards">
        {careOptions.map(({ kind, label, detail, action, icon: Icon }, index) => <article key={kind} className="clinic-card">
          <div className="clinic-card-top"><span className="clinic-card-icon"><Icon size={25} strokeWidth={1.6} aria-hidden="true" /></span><span aria-hidden="true">0{index + 1}</span></div>
          <h3>{text[label]}</h3><p>{text[detail]}</p>
          <Link href={`/book?kind=${kind}`} className="clinic-card-link">{text[action]}<ArrowUpRight size={17} aria-hidden="true" /></Link>
        </article>)}
      </div>
      <Link href="/services" className="clinic-text-link">{t('allServices')}<ArrowRight size={18} aria-hidden="true" /></Link>
    </section>

    <section className="clinic-wrap clinic-founder" aria-labelledby="founder-title">
      <img src="/images/dr-vipul-ahire.webp" width="800" height="1000" alt={text.founderTitle} loading="lazy" />
      <div><p className="clinic-eyebrow"><span className="clinic-dot" />{text.founderKicker}</p><h2 id="founder-title">{text.founderTitle}</h2><p>{text.founderText}</p><Link href="/about" className="clinic-button clinic-button-outline">{text.founderLink}<ArrowUpRight size={18} aria-hidden="true" /></Link></div>
    </section>

    <section className="clinic-wrap clinic-learn" aria-labelledby="learn-title">
      <div><p className="clinic-eyebrow"><span className="clinic-dot" />{text.learnKicker}</p><h2 id="learn-title">{text.learnTitle}</h2><p>{text.learnText}</p></div>
      <div className="clinic-actions">{([['/blog', 'blog'], ['/videos', 'videos'], ['/ebooks', 'ebooks']] as const).map(([href, label]) => <Link key={href} href={href} className="clinic-button clinic-button-outline">{t(label)}<ArrowUpRight size={17} aria-hidden="true" /></Link>)}</div>
    </section>
  </div>;
}

export function ClinicBooking() {
  const { lang, t } = useI18n();
  const preferred = new URLSearchParams(useSearch()).get('kind');
  const initialKind = careOptions.find(option => option.kind === preferred)?.kind ?? 'CLINIC';
  useSeo('Request an appointment', 'Request a clinic visit, home visit or online consultation by WhatsApp or phone.');
  return <BookingOptions key={initialKind} initialKind={initialKind} text={copy[lang]} title={t('heroCta')} />;
}

type CareKind = typeof careOptions[number]['kind'];

function BookingOptions({ initialKind, text, title }: { initialKind: CareKind; text: typeof copy.en; title: string }) {
  const { data = defaultSettings } = useSettings();
  const [kind, setKind] = useState(initialKind);
  const option = careOptions.find(option => option.kind === kind) ?? careOptions[0];
  const message = `${text.request}\n${text.visitLabel} ${text[option.label]}\n${text.reply}`;
  const whatsapp = `https://wa.me/${data.whatsapp}?text=${encodeURIComponent(message)}`;

  return <section className="clinic-wrap clinic-book" aria-labelledby="booking-title">
    <p className="clinic-eyebrow"><span className="clinic-dot" />{text.location}</p>
    <h1 id="booking-title">{title}</h1>
    <p className="clinic-hero-intro">{text.bookIntro}</p>
    <fieldset className="clinic-book-options">
      <legend>{text.visitType}</legend>
      <div className="clinic-cards">
        {careOptions.map(({ kind: value, label, detail, icon: Icon }) => <label className="clinic-card clinic-choice" key={value}>
          <input type="radio" name="visit-type" value={value} checked={kind === value} onChange={() => setKind(value)} />
          <span className="clinic-card-icon"><Icon size={24} strokeWidth={1.6} aria-hidden="true" /></span>
          <strong>{text[label]}</strong><span>{text[detail]}</span>
        </label>)}
      </div>
    </fieldset>
    <div className="clinic-actions">
      <a className="clinic-button" href={whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle size={19} aria-hidden="true" />{text.whatsappAction}<ArrowUpRight size={18} aria-hidden="true" /></a>
      <a className="clinic-button clinic-button-outline" href={`tel:${data.phone.replace(/[^\d+]/g, '')}`}><Phone size={17} aria-hidden="true" />{text.call}</a>
    </div>
    <p className="clinic-book-note">{text.bookingNote}</p>
  </section>;
}
