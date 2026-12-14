import {
  CardBackgroundConfig,
  EventGuestExperienceConfig,
  formatEventDate,
  getDefaultGuestExperienceConfig,
  normalizeCardBackgroundConfig,
  normalizeGuestExperienceConfig,
  normalizeTemplateCustomConfig,
  RAM_MANDIR_THEME_SLUG,
  STANDARD_EMERALD_IVORY_PALETTE,
} from '@utsavly/shared';
import type { InvitationRenderData } from '@/components/themes/InvitationRenderer';

function esc(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeHref(url?: string | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return '';
}

function buildBackgroundCss(bg?: Partial<CardBackgroundConfig> | null): string {
  const cfg = normalizeCardBackgroundConfig(bg);
  if (cfg.mode === 'solid') {
    return `background: ${esc(cfg.solidColor)};`;
  }
  if (cfg.mode === 'gradient') {
    const dir =
      cfg.gradient.kind === 'radial'
        ? 'radial-gradient(circle,'
        : `linear-gradient(${cfg.gradient.direction || '135deg'},`;
    const stops =
      cfg.gradient.stops === 3 && cfg.gradient.color3
        ? `${cfg.gradient.color1}, ${cfg.gradient.color2}, ${cfg.gradient.color3}`
        : `${cfg.gradient.color1}, ${cfg.gradient.color2}`;
    return `background: ${dir} ${stops});`;
  }
  if (cfg.mode === 'pattern') {
    return `background-color: ${esc(cfg.pattern.baseColor)};`;
  }
  if (cfg.mode === 'image' && cfg.image.url) {
    const safeImg = safeHref(cfg.image.url);
    if (safeImg) {
      return `background-image: url('${esc(safeImg)}'); background-size: ${cfg.image.scaling === 'contain' ? 'contain' : cfg.image.scaling === 'original' ? 'auto' : 'cover'}; background-position: ${cfg.image.posX}% ${cfg.image.posY}%;`;
    }
  }
  return '';
}

export function generateStandaloneInvitationHtml(
  data: InvitationRenderData,
  guestConfigInput?: EventGuestExperienceConfig,
): string {
  const cfg = guestConfigInput
    ? normalizeGuestExperienceConfig(guestConfigInput, data.event.eventType)
    : data.guestConfig
      ? normalizeGuestExperienceConfig(data.guestConfig, data.event.eventType)
      : getDefaultGuestExperienceConfig(data.event.eventType);

  const s = cfg.sections;
  const isRamMandir = data.design.themeSlug === RAM_MANDIR_THEME_SLUG;
  const rmCfg = isRamMandir ? normalizeTemplateCustomConfig(data.design.templateConfig) : null;
  const p = isRamMandir && rmCfg
    ? {
        primary: rmCfg.colors.buttonColor || '#D97732',
        primaryDark: rmCfg.colors.coupleNameColor || '#A94F20',
        primaryLight: rmCfg.colors.headingColor || '#7C2923',
        accent: rmCfg.colors.borderColor || '#B58A42',
        goldHighlight: rmCfg.colors.secondaryBackground || '#E9D5B0',
        ivory: rmCfg.colors.primaryBackground || '#F9F3E7',
        rose: rmCfg.colors.headingColor || '#7C2923',
        text: rmCfg.colors.bodyTextColor || '#29221C',
        mutedText: '#5F4B3C',
      }
    : STANDARD_EMERALD_IVORY_PALETTE;
  const couple = data.design.coupleOrHostNames || data.event.hostNames || data.event.title;
  const parts = couple.split(/\s+(?:&|weds|and)\s+/i).filter(Boolean);
  const first = data.event.honoreePrimaryName?.trim() || parts[0] || couple;
  const second = data.event.honoreeSecondaryName?.trim() || parts[1] || '';
  const initials = `${(first[0] || 'A').toUpperCase()}&${(second[0] || 'A').toUpperCase()}`;

  const dateIso = data.event.mainEventDate || data.event.startDate;
  const parsedDate = new Date(dateIso);
  const dayNum = !Number.isNaN(parsedDate.getTime())
    ? String(parsedDate.getDate()).padStart(2, '0')
    : '14';
  const monthStr = !Number.isNaN(parsedDate.getTime())
    ? parsedDate.toLocaleDateString('en-IN', {
        timeZone: data.event.timezone || 'Asia/Kolkata',
        month: 'long',
        year: 'numeric',
      })
    : formatEventDate(dateIso, data.event.timezone);
  const weekday = !Number.isNaN(parsedDate.getTime())
    ? parsedDate.toLocaleDateString('en-IN', {
        timeZone: data.event.timezone || 'Asia/Kolkata',
        weekday: 'long',
      })
    : '';

  const venue = data.venues[0];
  const venueName = venue?.name || data.event.primaryVenueName || 'Celebration Venue';
  const venueAddress = [venue?.addressLine, venue?.city || data.event.city, venue?.state]
    .filter(Boolean)
    .join(', ');
  const mapsUrl = safeHref(venue?.googleMapsUrl || data.event.directionsUrl) || 'https://maps.google.com';
  const heroBgStyle = buildBackgroundCss(data.design.cardBackground);

  const crestSvg =
    s.sacredCrest === 'ganesha'
      ? '<svg viewBox="0 0 100 100" width="64" height="64" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="#f4da93" fill-opacity=".35" stroke="#b8892f" stroke-width="2"/><path d="M50 16 C32 32,32 52,50 66 C68 52,68 32,50 16Z" fill="#b8892f"/></svg>'
      : s.sacredCrest === 'mandala'
        ? '<svg viewBox="0 0 100 100" width="64" height="64" aria-hidden="true"><circle cx="50" cy="50" r="42" fill="none" stroke="#b8892f" stroke-width="2"/><rect x="22" y="22" width="56" height="56" transform="rotate(45 50 50)" fill="#f4da93" fill-opacity=".3" stroke="#b8892f" stroke-width="2"/><circle cx="50" cy="50" r="12" fill="#084c3e"/></svg>'
        : s.sacredCrest === 'rings'
          ? '<svg viewBox="0 0 100 100" width="64" height="64" aria-hidden="true"><circle cx="40" cy="54" r="17" fill="none" stroke="#084c3e" stroke-width="3"/><circle cx="60" cy="54" r="17" fill="none" stroke="#b8892f" stroke-width="3"/></svg>'
          : s.sacredCrest === 'mono'
            ? `<svg viewBox="0 0 100 100" width="68" height="68" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="#f4da93" fill-opacity=".28" stroke="#b8892f" stroke-width="2"/><text x="50" y="57" text-anchor="middle" font-size="23" font-weight="700" font-family="Cormorant Garamond,serif" fill="#084c3e">${esc(initials)}</text></svg>`
            : '<svg viewBox="0 0 100 100" width="64" height="64" aria-hidden="true"><circle cx="50" cy="50" r="36" fill="#b8892f"/><text x="50" y="61" text-anchor="middle" font-size="30" font-family="serif" fill="#fff7dc">ॐ</text></svg>';

  const functionsHtml = (data.functions || [])
    .map(
      (fn) => `
      <article class="fn-card">
        <div class="fn-kicker">${esc(fn.functionDate ? formatEventDate(fn.functionDate, data.event.timezone) : '')} • ${esc(fn.startTime)}</div>
        <h3>${esc(fn.title)}</h3>
        ${fn.venueName ? `<p class="fn-venue">${esc(fn.venueName)}</p>` : ''}
        ${fn.description ? `<p class="fn-desc">${esc(fn.description)}</p>` : ''}
        ${fn.dressCodeTitle || fn.dressCode ? `<span class="fn-dress">${esc(fn.dressCodeTitle || fn.dressCode)}</span>` : ''}
      </article>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(couple)} — ${isRamMandir ? 'Ram Mandir – Ayodhya' : 'Emerald &amp; Ivory'} Wedding Invitation</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Noto+Serif+Devanagari:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap">
<style>
  :root{--em:${p.primary};--em-d:${p.primaryDark};--em-l:${p.primaryLight};--gold:${p.accent};--gold-hi:${p.goldHighlight};--ivory:${p.ivory};--rose:${p.rose};--ink:${p.text};--muted:${p.mutedText}}
  *{box-sizing:border-box;margin:0}
  body{background:var(--ivory);color:var(--ink);font:400 15px/1.6 'Plus Jakarta Sans',system-ui,sans-serif;overflow-x:hidden}
  .marble{position:fixed;inset:0;pointer-events:none;z-index:0;opacity:${s.showMarbleVeining ? '.35' : '0'};background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='600' viewBox='0 0 600 600'%3E%3Cpath d='M-20 120 Q140 80 260 190 T620 140 M40 480 Q190 360 340 430 T610 310' fill='none' stroke='%23c4baa6' stroke-width='1.1' opacity='.6'/%3E%3C/svg%3E");background-size:520px 520px}
  main{position:relative;z-index:2;max-width:680px;margin:0 auto;padding:24px 16px 64px;text-align:center}
  h1,h2,h3,.serif{font-family:'Cormorant Garamond',Georgia,serif}
  .cinzel{font-family:'Cinzel','Cormorant Garamond',serif}
  .arch{border:1.5px solid var(--gold);border-radius:300px 300px 22px 22px;padding:48px 24px 36px;background:radial-gradient(circle at 50% 18%,#fff,var(--ivory) 76%);box-shadow:0 24px 60px rgba(8,76,62,.09),inset 0 0 0 7px rgba(255,253,248,.85),inset 0 0 0 8px rgba(184,137,47,.38);${heroBgStyle}}
  h1{font-size:clamp(2.4rem,6vw,3.8rem);color:var(--em);line-height:1.1;margin:14px 0}
  .amp{color:var(--rose);font-style:italic;margin:0 8px}
  .eyebrow{font:600 11px/1 'Cinzel',serif;letter-spacing:.22em;text-transform:uppercase;color:var(--gold)}
  .blessings{color:var(--muted);max-width:440px;margin:10px auto 18px;font-size:14px}
  .date-card,.fn-card,.map-card{margin-top:28px;border:1.5px solid rgba(184,137,47,.55);border-radius:20px;background:#fffdf8;padding:28px 20px;box-shadow:0 14px 32px rgba(8,76,62,.06)}
  .big-day{font:700 58px/1 'Cormorant Garamond',serif;color:var(--gold);margin:6px 0}
  .fn-grid{display:grid;gap:14px;margin-top:16px}
  .fn-card h3{font-size:26px;color:var(--em);margin:6px 0}
  .fn-kicker{font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--gold)}
  .fn-venue{font-weight:600;color:var(--ink);font-size:13.5px}
  .fn-desc{color:var(--muted);font-size:13px;margin-top:4px}
  .fn-dress{display:inline-block;margin-top:8px;padding:4px 12px;border-radius:999px;border:1px solid rgba(184,137,47,.4);font-size:11.5px;color:var(--em)}
  .rec{margin-top:28px;border-radius:24px;border:2px solid rgba(244,218,147,.7);padding:38px 22px;background:linear-gradient(150deg,var(--em-l),var(--em) 58%,var(--em-d));color:var(--gold-hi)}
  .btn{display:inline-flex;align-items:center;justify-content:center;padding:11px 22px;border-radius:999px;border:1.5px solid var(--gold);background:var(--em);color:#fffdf8;text-decoration:none;font-size:13px;font-weight:600;margin-top:14px}
  #intro{position:fixed;inset:0;z-index:40;background:linear-gradient(160deg,var(--em-d),var(--em) 55%,var(--em-d));color:var(--ivory);display:${s.showEnvelopeAnimation ? 'flex' : 'none'};flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px;text-align:center}
  .seal{width:76px;height:76px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 35% 30%,var(--gold-hi),var(--gold));color:var(--em-d);font:700 22px 'Cinzel',serif;border:2px solid #fff5d6}
</style>
</head>
<body>
<div class="marble" aria-hidden="true"></div>
<div id="intro">
  <div class="seal">${esc(initials)}</div>
  <h2 style="font-size:32px;color:#fffdf8">${esc(couple)}</h2>
  <p style="color:var(--gold-hi);font-size:13px">${esc(data.design.headline || 'Shubh Vivah')}</p>
  <button type="button" class="btn" onclick="document.getElementById('intro').style.display='none'">Open Invitation</button>
</div>
<main>
  <section class="arch">
    <div>${crestSvg}</div>
    ${isRamMandir && rmCfg?.content.showShloka && rmCfg.content.sanskritShloka ? `<p style="font-family:'Noto Serif Devanagari',serif;color:var(--em-l);font-size:14px;margin-top:10px">${esc(rmCfg.content.sanskritShloka)}</p>` : ''}
    <p class="eyebrow" style="margin-top:10px">${esc(isRamMandir ? rmCfg?.content.openingBlurb || 'With the blessings of Shri Ram' : data.design.subheadline || 'Together with our families')}</p>
    <h1>${esc(first)}${second ? `<span class="amp">&amp;</span>${esc(second)}` : ''}</h1>
    ${data.design.familyBlessings ? `<p class="blessings">${esc(data.design.familyBlessings)}</p>` : ''}
    <p style="font-style:italic;font-family:'Cormorant Garamond',serif;font-size:20px">${esc(data.design.invitationMessage)}</p>
    ${isRamMandir && rmCfg?.content.hindiInvitationText ? `<p style="font-family:'Noto Serif Devanagari',serif;margin-top:12px;font-size:15px">${esc(rmCfg.content.hindiInvitationText)}</p>` : ''}
  </section>

  <section class="date-card">
    <p class="eyebrow">Save the Date</p>
    <h2 style="font-size:30px;color:var(--em);margin:6px 0">${esc(data.design.headline || 'Wedding Celebration')}</h2>
    <p>${esc(weekday)}</p>
    <div class="big-day">${esc(dayNum)}</div>
    <p class="serif" style="font-size:24px">${esc(monthStr)}</p>
  </section>

  ${functionsHtml ? `<section style="margin-top:28px"><p class="eyebrow">Celebrations</p><h2 style="font-size:30px;color:var(--em);margin-top:6px">Wedding Festivities</h2><div class="fn-grid">${functionsHtml}</div></section>` : ''}

  <section class="map-card">
    <p class="eyebrow">Hospitality &amp; Directions</p>
    <h2 style="font-size:28px;color:var(--em);margin:6px 0">${esc(venueName)}</h2>
    ${venueAddress ? `<p style="color:var(--muted);font-size:13.5px">${esc(venueAddress)}</p>` : ''}
    <a class="btn" href="${esc(mapsUrl)}" target="_blank" rel="noopener noreferrer">Get Directions</a>
  </section>
</main>
</body>
</html>`;
}
