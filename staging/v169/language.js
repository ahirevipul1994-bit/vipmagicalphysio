let pref
try{pref=localStorage.getItem('vmLanguage')}catch{}
const detected=(navigator.languages||[navigator.language]).map(l=>l.slice(0,2)).find(l=>['mr','hi','en'].includes(l))
location.replace('/'+(['en','mr','hi'].includes(pref)?pref:detected||'hi')+'/')
