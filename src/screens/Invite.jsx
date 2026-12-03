import React from 'react';
import { useStore } from '../store.jsx';
import { useToast } from '../ui.jsx';
import { first, nextBirthday, dmy, DAYS, parseISO, initials } from '../util.js';
import { shareOut, inviteLink, makeCard } from '../share.js';

/* One button that writes the WhatsApp invite for you. If someone's birthday is within 10 days,
 * the invite is about that ("Leave Eli a birthday wish") and opens straight on their wish page. */
export function InviteButton({ className = 'btn', label = '💌 Invite family on WhatsApp' }) {
  const { invite, members, me, family } = useStore(); const toast = useToast();
  async function go() {
    if (!invite) return toast('Invite code still loading — try again in a moment');
    const b = members.map(nextBirthday).filter(x => x && x.days <= 10 && (!me || x.m.id !== me.id)).sort((x, y) => x.days - y.days)[0];
    const fam = (family && family.name) || 'our family';
    let text, link, card = null;
    if (b) {
      const nm = first(b.m.name), when = b.days === 0 ? 'today' : `on ${DAYS[parseISO(b.iso).getDay()]} ${dmy(b.iso)}`;
      text = `🎂 ${nm}${b.age ? ' turns ' + b.age : '’s birthday is'} ${when}!\nLeave a birthday wish (message, photo or short video) in ${fam} app — it stays a surprise until the day 🎁\n\nOne tap to join:`;
      link = inviteLink(invite, 'bday:' + b.m.id);
      card = await makeCard({ emoji: '🎂', title: b.age ? `${nm} turns ${b.age}!` : `${nm}’s birthday`, line: b.days === 0 ? 'Today!' : `${DAYS[parseISO(b.iso).getDay()]} ${dmy(b.iso)}`, sub: 'Leave a wish — it stays a surprise until the day', pic: b.m.pic, initials: initials(b.m.name), color: b.m.color });
    } else {
      text = `💚 Join ${fam} app — birthdays, photos, plans and everyone’s local time & weather in one place.\n\nOne tap to join (works on any phone, no app store):`;
      link = inviteLink(invite);
    }
    const r = await shareOut({ text, url: link, file: card, title: 'Join the family app' });
    if (r === 'whatsapp') toast('Opening WhatsApp…');
  }
  return <button className={className} onClick={go}>{label}</button>;
}
