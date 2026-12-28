// HomePlus card: the house of the logo (ink roof over a gold room) on warm paper, indigo ink type.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const DOMAIN = "homeplusb.ir";

export const styles = `
*{box-sizing:border-box;margin:0}
body{position:relative;width:1200px;height:630px;overflow:hidden;background:var(--surface);color:var(--fg);font-family:Pelak;font-weight:500}
.house{position:absolute;inset:0}
.house .room{fill:var(--primary)}
.house .roof{fill:none;stroke:var(--fg);stroke-width:30;stroke-linecap:round;stroke-linejoin:round}
.house .floor{fill:var(--fg)}
.photo{position:absolute;left:62px;top:75px;width:480px;height:480px;border-radius:40px;background:var(--on-scrim);box-shadow:0 24px 60px var(--shadow-color)}
.panel{position:absolute;inset:0 auto 0 0;width:300px;background:var(--primary)}
.art{position:absolute;object-fit:contain;filter:drop-shadow(0 10px 12px var(--shadow-color))}
.solo .art{left:140px;top:206px;width:350px;height:350px}
.group .art:nth-of-type(1){left:98px;top:192px;width:300px;height:360px}
.group .art:nth-of-type(2){left:318px;top:326px;width:225px;height:225px}
.group .art:nth-of-type(3){left:84px;top:396px;width:160px;height:160px}
.icon{position:absolute;left:205px;top:258px;width:220px;height:220px;color:var(--fg);stroke-width:1.3}
.badge{position:absolute;left:452px;top:112px;display:grid;place-items:center;width:140px;height:140px;border-radius:50%;background:var(--danger);color:var(--danger-fg);border:10px solid var(--surface);font-weight:900;font-size:78px;line-height:1}
.text{position:absolute;right:68px;top:78px;width:490px}
.eyebrow{display:flex;align-items:center;gap:14px;color:var(--primary-ink);font-weight:700;font-size:30px}
.eyebrow::before{content:"";width:44px;height:8px;border-radius:4px;background:var(--primary)}
h1{margin-top:20px;font-weight:900;font-size:80px;line-height:1.3;text-wrap:balance}
.subtitle{margin-top:18px;font-size:30px;line-height:1.6;color:var(--fg-muted)}
.foot{position:absolute;right:68px;bottom:44px;width:490px;display:flex;align-items:center;justify-content:space-between}
.brand{display:flex;align-items:center;gap:18px;font-weight:900;font-size:36px}
.brand img{height:112px}
.domain{direction:ltr;font-weight:700;font-size:28px;color:var(--fg-muted)}`;

const HOUSE = `<svg class="house" viewBox="0 0 1200 630"><path class="room" d="M92 270 315 92l223 178v292H92Z"/><path class="roof" d="M48 292 315 78l267 214"/><path class="floor" d="M0 562h630v68H0Z"/></svg>`;

export async function cardHtml({ eyebrow, title, subtitle, icon, badge, frame }, art, dataUri) {
  const pictures = art.map((src) => `<img class="art" src="${src}">`).join("");
  const glyph = icon ? renderToStaticMarkup(createElement(icon, { className: "icon" })) : "";
  const logo = await dataUri("public/brand/logo.png", "image/png");
  const stage = frame ? `<div class="panel"></div><div class="photo"></div>` : `${HOUSE}<div class="${art.length > 1 ? "group" : "solo"}">${pictures}</div>${glyph}`;
  return `${stage}
${badge ? `<div class="badge">${badge}</div>` : ""}
<div class="text"><p class="eyebrow">${eyebrow}</p><h1>${title}</h1><p class="subtitle">${subtitle}</p></div>
<div class="foot"><span class="brand"><img src="${logo}">هوم‌پلاس</span><span class="domain">${DOMAIN}</span></div>`;
}
