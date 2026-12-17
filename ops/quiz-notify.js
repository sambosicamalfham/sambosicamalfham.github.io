/* 🔔 لعبة "مين بيعرفني أكثر؟": بيبعت إشعار لصاحب الاختبار لما حدا يخلّص.
   بيشتغل من GitHub Actions كل كم دقيقة. ما بيلمس إشي من المطعم. */
const admin = require('firebase-admin');
admin.initializeApp({credential: admin.credential.cert(JSON.parse(process.env.SA))});
const db = admin.firestore();
const SITE = 'https://sambosicamalfham.github.io/quiz/';

async function probe(){
  // فحص صلاحية الإرسال: توكن وهمي لازم يرجع "invalid token" مش "permission denied"
  const r = await admin.messaging().sendEachForMulticast({tokens: ['probe-invalid-token'], notification: {title: 'x', body: 'x'}});
  const e = r.responses[0].error;
  console.log('probe:', e ? e.code + ' — ' + e.message : 'sent?!');
  if(e && /permission|auth|credential|PERMISSION/i.test(e.code + e.message) && !/registration-token|invalid-argument/i.test(e.code)) process.exit(1);
}

(async () => {
  if(process.argv.includes('--probe')) return probe();
  const subs = await db.collection('quizPush').get();
  let sent = 0;
  for(const d of subs.docs){
    const p = d.data(), id = d.id, since = p.last || p.at;
    const plays = await db.collection('quizzes').doc(id).collection('plays').where('at', '>', since).orderBy('at').limit(20).get();
    if(plays.empty) continue;
    const rows = plays.docs.map(x => x.data());
    const last = rows[rows.length - 1].at;
    const title = rows.length === 1 ? '🔥 ' + rows[0].name + ' جاوب على اختبارك!' : '🔥 ' + rows.length + ' من صحابك جاوبوا على اختبارك!';
    const body = rows.length === 1 ? 'جاب ' + rows[0].score + '/10 — شوف مين بيعرفك أكثر 🏆'
      : rows.slice(0, 3).map(r => r.name + ' ' + r.score + '/10').join(' · ') + (rows.length > 3 ? ' …' : '');
    const link = SITE + '?q=' + id;
    const tokens = (p.tokens || []).filter(Boolean);
    let bad = [];
    if(tokens.length){
      const r = await admin.messaging().sendEachForMulticast({
        tokens,
        notification: {title, body},
        webpush: {notification: {icon: SITE + 'icon.png', badge: SITE + 'icon.png', tag: 'quiz-' + id, renotify: true}, fcmOptions: {link}}
      });
      r.responses.forEach((x, k) => {
        if(x.success) sent++;
        else if(['messaging/registration-token-not-registered', 'messaging/invalid-registration-token', 'messaging/invalid-argument'].includes(x.error.code)) bad.push(tokens[k]);
        else console.log('send error', id, x.error.code);
      });
    }
    const upd = {last};
    if(bad.length) upd.tokens = tokens.filter(t => !bad.includes(t));
    if(upd.tokens && !upd.tokens.length) await d.ref.delete(); else await d.ref.update(upd);
  }
  console.log('checked ' + subs.size + ' quizzes, sent ' + sent + ' notifications');
})().catch(e => { console.error(e); process.exit(1); });
