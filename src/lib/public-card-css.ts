/**
 * Critical CSS for the public card page (GET /[slug]).
 * It is inlined in <head> so the page renders with no blocking stylesheet request.
 */

const TEMPLATE_CSS = `
.card-template-free,.card-template-pro,.card-template-superpro{position:relative;overflow:hidden;isolation:isolate}
.card-template-free::before,.card-template-pro::before,.card-template-superpro::before{content:"";position:absolute;inset:0;background-size:cover;background-position:center center;background-repeat:repeat;opacity:.2;z-index:-1;pointer-events:none}
.template-free-matte{background-color:#f4eee6;color:#1a1a1a}
.template-free-matte::before{background-image:repeating-linear-gradient(0deg,rgba(120,95,60,.035) 0 1px,transparent 1px 4px),radial-gradient(120% 80% at 50% 0%,rgba(255,255,255,.5) 0%,transparent 70%);background-size:100% 100%;background-repeat:repeat;opacity:1}
.template-free-brutalist{background-color:#0b0b0b;color:#ffffff}
.template-free-brutalist::before{background-image:linear-gradient(160deg,rgba(255,212,0,.85) 0 34px,transparent 34px),linear-gradient(20deg,transparent 0 calc(100% - 26px),rgba(255,212,0,.7) calc(100% - 26px)),radial-gradient(circle at 90% 6%,transparent 0 42px,rgba(255,212,0,.6) 43px 47px,transparent 48px),radial-gradient(ellipse 45% 16% at 8% 100%,rgba(255,212,0,.22) 0%,transparent 100%);background-size:100% 100%;background-position:center center;background-repeat:no-repeat;opacity:1}
.template-free-carbon{background-color:#141414;color:#f5f5f5}
.template-free-carbon::before{background-image:repeating-linear-gradient(45deg,rgba(255,255,255,.05) 0 2px,transparent 2px 14px),repeating-linear-gradient(-45deg,rgba(255,255,255,.035) 0 2px,transparent 2px 14px);background-size:100% 100%;background-repeat:repeat;opacity:1}
.template-pro-aurora::before{background-image:radial-gradient(70% 40% at 50% 0%,rgba(255,255,255,.18) 0%,transparent 70%),repeating-linear-gradient(0deg,rgba(255,255,255,.035) 0 1px,transparent 1px 3px);background-size:100% 100%;background-repeat:repeat;opacity:.75}
.template-pro-glass::before{background-image:repeating-linear-gradient(115deg,rgba(255,255,255,.55) 0 1px,transparent 1px 120px),repeating-linear-gradient(25deg,rgba(255,255,255,.4) 0 1px,transparent 1px 160px),radial-gradient(60% 40% at 20% 0%,rgba(255,255,255,.7) 0%,transparent 70%);background-size:100% 100%;background-repeat:repeat;opacity:.5}
.template-pro-holo::before{background-image:repeating-linear-gradient(65deg,rgba(255,255,255,.75) 0 2px,transparent 2px 22px,rgba(255,255,255,.45) 22px 24px,transparent 24px 64px),radial-gradient(50% 30% at 80% 10%,rgba(255,255,255,.75) 0%,transparent 70%);background-size:100% 100%;background-repeat:repeat;opacity:.4}
.template-pro-memphis::before{background-image:radial-gradient(circle at 12% 12%,rgba(17,17,17,.9) 0 4px,transparent 5px),radial-gradient(circle at 88% 34%,rgba(17,17,17,.85) 0 5px,transparent 6px),radial-gradient(circle at 20% 78%,rgba(17,17,17,.8) 0 4px,transparent 5px),radial-gradient(circle at 70% 90%,rgba(17,17,17,.8) 0 4px,transparent 5px),linear-gradient(135deg,transparent 0 44%,rgba(255,255,255,.55) 44% 56%,transparent 56%),repeating-radial-gradient(circle at 82% 14%,rgba(17,17,17,.14) 0 1px,transparent 1px 7px);background-size:100% 100%;background-repeat:repeat;opacity:1}
.template-pro-grain::before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E"),radial-gradient(80% 50% at 50% 0%,rgba(255,255,255,.06) 0%,transparent 70%);background-size:140px 140px,100% 100%;background-repeat:repeat,no-repeat;opacity:.8}
.template-pro-satin::before{background-image:repeating-linear-gradient(118deg,rgba(255,255,255,.55) 0 3px,transparent 3px 16px,rgba(0,0,0,.04) 16px 18px,transparent 18px 46px),radial-gradient(60% 40% at 30% 0%,rgba(255,255,255,.6) 0%,transparent 70%);background-size:100% 100%;background-repeat:repeat;opacity:.55}
.template-super-kawaii::before{background-image:radial-gradient(circle at 12% 8%,rgba(255,255,255,.95) 0 18px,transparent 19px),radial-gradient(circle at 88% 22%,rgba(255,255,255,.9) 0 14px,transparent 15px),radial-gradient(circle at 22% 88%,rgba(255,255,255,.9) 0 16px,transparent 17px),radial-gradient(circle,rgba(247,168,196,.55) 0 3px,transparent 4px);background-size:100% 100%,100% 100%,100% 100%,26px 26px;background-repeat:no-repeat,no-repeat,no-repeat,repeat;opacity:.85}
.template-super-cyber::before{background-image:repeating-linear-gradient(90deg,rgba(56,189,248,.16) 0 1px,transparent 1px 48px),repeating-linear-gradient(0deg,rgba(56,189,248,.12) 0 1px,transparent 1px 48px),radial-gradient(circle at 18% 26%,rgba(56,189,248,.5) 0 2px,transparent 3px),radial-gradient(circle at 76% 68%,rgba(56,189,248,.45) 0 2px,transparent 3px);background-size:100% 100%,100% 100%,100% 100%,100% 100%;background-repeat:repeat,repeat,no-repeat,no-repeat;opacity:.7}
.template-super-marble::before{background-image:repeating-linear-gradient(124deg,rgba(255,255,255,.22) 0 2px,transparent 2px 18px,rgba(0,0,0,.08) 18px 22px,transparent 22px 54px),repeating-radial-gradient(ellipse 60% 40% at 30% 20%,rgba(255,255,255,.16) 0 3px,transparent 3px 26px);background-size:100% 100%,100% 100%;background-repeat:repeat,repeat;opacity:.45}
.template-super-pixel::before{background-image:radial-gradient(circle at 8px 8px,rgba(255,123,169,.75) 0 3px,transparent 4px),radial-gradient(circle at 26px 30px,rgba(255,255,255,.45) 0 2px,transparent 3px),linear-gradient(rgba(11,59,58,.18) 1px,transparent 1px),linear-gradient(90deg,rgba(11,59,58,.18) 1px,transparent 1px);background-size:48px 48px,48px 48px,16px 16px,16px 16px;background-repeat:repeat;opacity:.7}
.template-super-gold::before{background-image:repeating-linear-gradient(112deg,rgba(201,162,39,.22) 0 1px,transparent 1px 12px,rgba(201,162,39,.14) 12px 14px,transparent 14px 40px),radial-gradient(circle at 80% 14%,rgba(201,162,39,.35) 0 2px,transparent 3px);background-size:100% 100%,36px 36px;background-repeat:repeat,repeat;opacity:.8}
.template-super-leaf::before{background-image:repeating-linear-gradient(0deg,rgba(120,110,80,.05) 0 1px,transparent 1px 5px),radial-gradient(90% 60% at 50% 0%,rgba(255,255,255,.7) 0%,transparent 70%);background-size:100% 100%;background-repeat:repeat;opacity:.8}
.template-super-cyberpunk::before{background-image:repeating-linear-gradient(0deg,rgba(217,70,239,.18) 0 1px,transparent 1px 34px),repeating-linear-gradient(90deg,rgba(34,211,238,.12) 0 1px,transparent 1px 34px),repeating-linear-gradient(0deg,rgba(0,0,0,.35) 0 2px,transparent 2px 6px);background-size:100% 100%,100% 100%,100% 100%;background-repeat:repeat;opacity:.65}
.template-super-clay::before{background-image:radial-gradient(closest-side at 8% 12%,rgba(143,211,216,.55) 0%,transparent 100%),radial-gradient(closest-side at 94% 18%,rgba(247,201,168,.6) 0%,transparent 100%),radial-gradient(closest-side at 12% 92%,rgba(168,196,232,.5) 0%,transparent 100%),radial-gradient(closest-side at 90% 88%,rgba(231,168,216,.5) 0%,transparent 100%);background-size:46% 26%,42% 24%,40% 22%,44% 24%;background-repeat:no-repeat;opacity:.9}
.template-super-chrome::before{background-image:repeating-linear-gradient(112deg,rgba(255,255,255,.9) 0 2px,transparent 2px 14px,rgba(110,113,128,.25) 14px 16px,transparent 16px 44px),radial-gradient(circle at 84% 10%,rgba(255,255,255,.95) 0 3px,transparent 4px);background-size:100% 100%,44px 44px;background-repeat:repeat,repeat;opacity:.75}
.template-super-blur::before{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='0.4'/%3E%3C/svg%3E");background-size:120px 120px;background-repeat:repeat;opacity:.3}
.card-ornament{position:absolute;inset:0;z-index:0;max-width:100%;max-height:100%;overflow:hidden;pointer-events:none;background-repeat:no-repeat}
.ornament-botanical{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'%3E%3Cg fill='none' stroke='%23D4AF37' stroke-opacity='0.55' stroke-width='1.2' stroke-linecap='round'%3E%3Cpath d='M150 10C110 40 70 80 20 150'/%3E%3Cpath d='M120 36c-22-8-38-2-46 14 20 6 36 0 46-14z'/%3E%3Cpath d='M124 34c8 20 2 36-14 46-6-20 0-36 14-46z'/%3E%3C/g%3E%3C/svg%3E");background-size:160px 160px;background-position:right top,left bottom;opacity:.9}
.ornament-leaf{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180' viewBox='0 0 160 160'%3E%3Cg fill='none' stroke='%235E7A4A' stroke-opacity='0.5' stroke-width='1.4' stroke-linecap='round'%3E%3Cpath d='M150 10C110 40 70 80 20 150'/%3E%3Cpath d='M120 36c-22-8-38-2-46 14 20 6 36 0 46-14z'/%3E%3Cpath d='M124 34c8 20 2 36-14 46-6-20 0-36 14-46z'/%3E%3Cpath d='M88 68c-22-6-38 0-44 16 20 6 34-2 44-16z'/%3E%3Cpath d='M92 66c8 20 2 36-14 44-6-18 0-34 14-44z'/%3E%3Cpath d='M58 102c-18-4-30 2-36 14 16 4 28-2 36-14z'/%3E%3C/g%3E%3C/svg%3E");background-size:180px 180px;background-position:right top;opacity:.95}
.ornament-gold{background-image:linear-gradient(135deg,rgba(201,162,39,.55) 0 2px,transparent 2px),linear-gradient(-135deg,rgba(201,162,39,.55) 0 2px,transparent 2px);background-size:90px 90px,90px 90px;background-position:left top,right bottom;opacity:.9}
.ornament-kawaii{background-image:radial-gradient(circle at 10% 6%,rgba(255,255,255,.95) 0 16px,transparent 17px),radial-gradient(circle at 26% 10%,rgba(255,255,255,.9) 0 12px,transparent 13px),radial-gradient(circle at 90% 14%,rgba(255,255,255,.9) 0 15px,transparent 16px),radial-gradient(circle at 80% 90%,rgba(247,168,196,.8) 0 10px,transparent 11px),radial-gradient(circle at 12% 84%,rgba(247,168,196,.75) 0 8px,transparent 9px);background-size:100% 100%;opacity:.9}
.ornament-pixel{background-image:linear-gradient(rgba(255,123,169,.85) 0 6px,transparent 6px),linear-gradient(90deg,rgba(255,123,169,.85) 0 6px,transparent 6px);background-size:20px 20px,20px 20px;background-position:right top,left bottom;opacity:.25}
.ornament-circuit{background-image:linear-gradient(90deg,rgba(56,189,248,.5) 0 2px,transparent 2px),linear-gradient(0deg,rgba(56,189,248,.4) 0 2px,transparent 2px);background-size:60px 2px,2px 60px;background-position:left 24px,right 80px;opacity:.5}
.ornament-neon-grid{background-image:linear-gradient(90deg,rgba(217,70,239,.35) 0 1px,transparent 1px),linear-gradient(0deg,rgba(34,211,238,.25) 0 1px,transparent 1px);background-size:40px 40px;opacity:.4}
.ornament-clay{background-image:radial-gradient(closest-side at 10% 8%,rgba(143,211,216,.7) 0%,transparent 100%),radial-gradient(closest-side at 92% 92%,rgba(168,196,232,.6) 0%,transparent 100%);background-size:40% 24%,36% 22%;background-position:left top,right bottom;opacity:.8}
.ornament-chrome{background-image:radial-gradient(circle at 12% 8%,rgba(255,255,255,.95) 0 4px,transparent 5px),radial-gradient(circle at 88% 12%,rgba(255,255,255,.9) 0 5px,transparent 6px),radial-gradient(circle at 90% 88%,rgba(180,183,196,.9) 0 6px,transparent 7px);background-size:46px 46px,60px 60px,54px 54px;opacity:.7}
.photo-scallop{border:0!important;border-radius:0!important;box-shadow:none!important;-webkit-mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Cg fill='%23ffffff'%3E%3Ccircle cx='50' cy='50' r='42'/%3E%3Ccircle cx='92' cy='50' r='8'/%3E%3Ccircle cx='86.4' cy='71' r='8'/%3E%3Ccircle cx='71' cy='86.4' r='8'/%3E%3Ccircle cx='50' cy='92' r='8'/%3E%3Ccircle cx='29' cy='86.4' r='8'/%3E%3Ccircle cx='13.6' cy='71' r='8'/%3E%3Ccircle cx='8' cy='50' r='8'/%3E%3Ccircle cx='13.6' cy='29' r='8'/%3E%3Ccircle cx='29' cy='13.6' r='8'/%3E%3Ccircle cx='50' cy='8' r='8'/%3E%3Ccircle cx='71' cy='13.6' r='8'/%3E%3Ccircle cx='86.4' cy='29' r='8'/%3E%3C/g%3E%3C/svg%3E");mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Cg fill='%23ffffff'%3E%3Ccircle cx='50' cy='50' r='42'/%3E%3Ccircle cx='92' cy='50' r='8'/%3E%3Ccircle cx='86.4' cy='71' r='8'/%3E%3Ccircle cx='71' cy='86.4' r='8'/%3E%3Ccircle cx='50' cy='92' r='8'/%3E%3Ccircle cx='29' cy='86.4' r='8'/%3E%3Ccircle cx='13.6' cy='71' r='8'/%3E%3Ccircle cx='8' cy='50' r='8'/%3E%3Ccircle cx='13.6' cy='29' r='8'/%3E%3Ccircle cx='29' cy='13.6' r='8'/%3E%3Ccircle cx='50' cy='8' r='8'/%3E%3Ccircle cx='71' cy='13.6' r='8'/%3E%3Ccircle cx='86.4' cy='29' r='8'/%3E%3C/g%3E%3C/svg%3E");-webkit-mask-size:100% 100%;mask-size:100% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;filter:drop-shadow(0 4px 10px rgba(194,24,91,.35))}
.photo-pixel{border-radius:.2rem!important;clip-path:polygon(14% 0,86% 0,86% 8%,94% 8%,100% 14%,100% 86%,94% 86%,94% 94%,86% 94%,86% 100%,14% 100%,14% 94%,6% 94%,0 86%,0 14%,6% 14%,6% 8%,14% 8%)}
.template-super-kawaii .card-top-label{background:#ffffff;border:2px solid #f7a8c4;border-radius:9999px;padding:.3rem .9rem;letter-spacing:.18em!important}
.template-super-pixel .card-top-label{background:#0b3b3a;border:2px solid #ff7ba9;padding:.25rem .6rem;letter-spacing:.1em!important}
`;

const LAYOUT_CSS = `
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%}
body{margin:0;min-height:100vh;line-height:1.5;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}
img,svg{display:block}
a{color:inherit}
button{font:inherit;background:none;border:0;padding:0;color:inherit}
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.pc-page{display:flex;min-height:100vh;min-height:100dvh;width:100%;justify-content:center;overflow-x:hidden}
.pc-main{width:100%;max-width:420px;margin:0 auto;padding:1.25rem 1rem;overflow:hidden}
.pc-card{position:relative;display:flex;flex-direction:column;align-items:center;overflow:hidden;text-align:center;min-height:calc(100vh - 2.5rem);min-height:calc(100dvh - 2.5rem);width:100%;isolation:isolate;border-radius:1.5rem;box-shadow:0 12px 32px rgba(0,0,0,.1)}
.pc-bg-image{position:absolute;inset:0;z-index:-1;width:100%;height:100%;object-fit:cover;object-position:center center;opacity:.2;pointer-events:none}
.pc-bg-image.pc-bg-full{opacity:1}
.pc-bg-image.pc-bg-blur{opacity:1;filter:blur(28px);transform:scale(1.15)}
.pc-bg-image.pc-bg-contain{object-fit:contain;object-position:center center;-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 8%,#000 92%,transparent 100%);mask-image:linear-gradient(to bottom,transparent 0,#000 8%,#000 92%,transparent 100%)}
.pc-bg-overlay{position:absolute;inset:0;z-index:-1;pointer-events:none}
.pc-banner{width:100%;flex-shrink:0;height:4.5rem}
.pc-inner{position:relative;display:flex;flex-direction:column;align-items:center;width:100%;min-width:0;padding:0 1rem 1.5rem;margin-top:-2.5rem}
.pc-no-banner .pc-inner{margin-top:0;padding-top:1.25rem}
.pc-frame{margin:.5rem;width:calc(100% - 1rem);border-radius:1.5rem;border:1px solid rgba(255,255,255,.6);box-shadow:0 12px 28px rgba(30,80,120,.16);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);background:rgba(255,255,255,.18)}
.pc-frame.pc-no-banner .pc-inner{margin-top:.5rem}
.pc-panel{display:flex;flex-direction:column;align-items:center;width:100%;margin-top:.75rem;border:1px solid transparent;border-radius:1.4rem;padding:1rem 1rem 1.25rem}
.pc-text-glow{display:flex;flex-direction:column;align-items:center;width:100%;border-radius:1rem;padding:.5rem .75rem}
.pc-top-label{margin:0 0 .75rem;font-size:.625rem;font-weight:600;text-transform:uppercase;letter-spacing:.2em;line-height:1.5}
.pc-photo{flex-shrink:0;overflow:hidden;border-style:solid;border-width:3px}
.pc-photo-sm{width:5.5rem;height:5.5rem}
.pc-photo-lg{width:6rem;height:6rem}
.pc-shape-round{border-radius:9999px}
.pc-shape-squircle{border-radius:28%}
.pc-photo img{width:100%;height:100%;object-fit:cover}
.pc-initials{display:flex;width:100%;height:100%;align-items:center;justify-content:center;font-weight:700;font-size:1.5rem;line-height:1}
.pc-name{margin:1rem 0 0;line-height:1.2;text-wrap:balance;font-size:1.375rem;letter-spacing:-.02em;overflow-wrap:anywhere}
.pc-name-caps{width:100%;overflow-wrap:break-word;text-transform:uppercase;letter-spacing:.1em;font-size:1.125rem}
.pc-name-script{font-size:2rem;line-height:1.15}
.pc-business{margin:.25rem 0 0;font-weight:600;font-size:.8125rem;line-height:1.5;overflow-wrap:anywhere}
.pc-role{margin:.125rem 0 0;font-size:.75rem;line-height:1.5;overflow-wrap:anywhere}
.pc-role-pill{margin-top:.375rem;display:inline-flex;align-items:center;border:2px solid;font-weight:700;text-transform:uppercase;letter-spacing:.025em;padding:.1875rem .75rem;font-size:.6875rem;line-height:1.4}
.pc-desc{margin:.5rem auto 0;max-width:24rem;font-size:.8125rem;line-height:1.625;text-wrap:pretty}
.pc-hours{margin:.5rem 0 0;display:inline-flex;align-items:center;gap:.3125rem;border-radius:9999px;border:1px solid;padding:.1875rem .75rem;font-size:.6875rem;line-height:1.4}
.pc-hours svg{width:12px;height:12px;flex:none}
.pc-promo{margin:1rem 0 0;display:flex;width:100%;align-items:center;justify-content:center;gap:.375rem;border:2px dashed;font-weight:700;padding:.5rem .75rem;font-size:.75rem;line-height:1.5}
.pc-promo svg{width:14px;height:14px;flex:none}
.pc-promo span{min-width:0;text-wrap:pretty}
.pc-actions{margin-top:1.125rem;display:flex;width:100%;flex-direction:column;gap:.625rem}
.pc-btn{display:flex;width:100%;align-items:center;gap:.5rem;border:1px solid;font-weight:600;min-height:2.75rem;padding:.625rem 1rem;font-size:.875rem;line-height:1.25;text-decoration:none;transition:transform .12s ease;cursor:pointer}
.pc-btn:active{transform:scale(.98)}
.pc-btn-center{justify-content:center}
.pc-btn-start{justify-content:flex-start}
.pc-btn svg{width:18px;height:18px;flex:none}
.pc-btn .pc-chevron{margin-left:auto;display:flex;flex:none}
.pc-gallery{margin-top:1.25rem;width:100%}
.pc-gallery h3{margin:0;font-weight:700;text-transform:uppercase;letter-spacing:.05em;font-size:.6875rem;line-height:1.5}
.pc-grid{margin-top:.5rem;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.5rem}
.pc-grid img{width:100%;height:auto;aspect-ratio:1/1;object-fit:cover;border:1px solid}
.pc-qr{margin-top:1.25rem;width:100%}
.pc-qr-panel{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:.5rem;border-radius:.75rem;padding:.625rem;text-align:left;box-shadow:0 4px 6px -1px rgba(0,0,0,.1),0 2px 4px -2px rgba(0,0,0,.1);font-family:"Poppins",system-ui,sans-serif;width:100%}
.pc-qr-stack{display:flex;flex-direction:column;align-items:center;gap:.375rem;border-radius:.75rem;padding:.75rem;text-align:center;box-shadow:0 4px 6px -1px rgba(0,0,0,.1),0 2px 4px -2px rgba(0,0,0,.1);font-family:"Poppins",system-ui,sans-serif;width:100%}
.pc-qr-img{flex:none;width:124px;height:124px;background:#fff;padding:4px;border-radius:6px}
.pc-qr-title{margin:0;font-size:.875rem;font-weight:700;line-height:1.25}
.pc-qr-desc{margin:.125rem 0 0;font-size:.6875rem;line-height:1.5;opacity:.8}
.pc-qr-btn{margin-top:.375rem;display:inline-flex;align-items:center;gap:.3125rem;border-radius:9999px;font-weight:600;min-height:2rem;padding:0 .75rem;font-size:.75rem;line-height:1.5;cursor:pointer;border:0}
.pc-qr-btn svg{width:12px;height:12px;flex:none}
.pc-about{margin-top:1.5rem;width:100%;border-top:1px solid;padding-top:.875rem;text-align:left}
.pc-about h2{margin:0;font-size:.875rem;font-weight:700;line-height:1.5}
.pc-about p{margin:.375rem 0 0;font-size:.75rem;line-height:1.625}
.pc-about dl{margin:.5rem 0 0;display:grid;gap:.25rem;font-size:.75rem;line-height:1.5}
.pc-about dl div{margin:0}
.pc-about dt{display:inline;font-weight:600}
.pc-about dd{display:inline;margin:0}
.pc-share{margin-top:.875rem;display:inline-flex;min-height:2.25rem;align-items:center;gap:.375rem;border-radius:9999px;border:1px solid;padding:0 .875rem;font-size:.75rem;font-weight:600;cursor:pointer;background:transparent;line-height:1.5}
.pc-share svg{width:14px;height:14px;flex:none}
.pc-cta{margin-top:1.25rem;display:inline-flex;min-height:2.25rem;align-items:center;border-radius:9999px;border:1px solid;padding:0 1rem;font-size:.75rem;font-weight:600;text-decoration:none;line-height:1.5}
.pc-brand{margin-top:1.25rem;display:flex;flex-direction:column;align-items:center;gap:.375rem;font-family:"Poppins",system-ui,sans-serif}
.pc-brand p{margin:0;font-size:.6875rem;line-height:1.5}
.pc-brand-icons{display:flex;align-items:center;gap:.375rem}
.pc-icon-link{display:flex;width:2.25rem;height:2.25rem;align-items:center;justify-content:center;border-radius:9999px;border:1px solid;text-decoration:none}
.pc-icon-link svg{width:1rem;height:1rem}
.pc-back{position:fixed;left:max(.75rem,env(safe-area-inset-left));top:max(.75rem,env(safe-area-inset-top));z-index:50;display:inline-flex;align-items:center;gap:.25rem;border-radius:9999px;background:rgba(255,255,255,.9);padding:.375rem .75rem;font-size:.6875rem;font-weight:600;color:#18181b;text-decoration:none;box-shadow:0 4px 6px -1px rgba(0,0,0,.1);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
`;

export const PUBLIC_CARD_CSS = `${TEMPLATE_CSS}${LAYOUT_CSS}`;

export const NOT_FOUND_CSS =
  "*,*::before,*::after{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif;background:#F7F7F5;color:#18181b}.wrap{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px}.box{max-width:24rem;text-align:center}h1{font-size:1.5rem;font-weight:700;margin:0}p{margin:8px 0 0;font-size:.875rem;color:#52525b;line-height:1.6}.btn{margin-top:24px;display:inline-flex;height:56px;width:100%;align-items:center;justify-content:center;border-radius:9999px;background:#800020;color:#fff;text-decoration:none;font-size:1rem;font-weight:700}";
