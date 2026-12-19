/* Promotional popup only. Closing it never restricts calculator access.
   This file does not collect payments or create paid subscriptions. */
(function(){
 'use strict';
 var key='traveldesk.offer.dismissed.v1';
 function t(id,en){return document.documentElement.lang==='en'?en:id;}
 var style=document.createElement('style');
 style.textContent='.subscription-button{font-size:11px;white-space:nowrap;color:var(--acc);border-color:#b7cfbd}.subscription-dialog{width:min(440px,calc(100% - 32px));max-height:90vh;overflow:auto;border:1px solid var(--line);border-radius:18px;padding:28px;color:var(--ink);background:var(--card)}.subscription-dialog::backdrop{background:#152b2266}.subscription-dialog .bar{justify-content:space-between}.subscription-dialog h2{font-size:23px;margin:0}.subscription-dialog .price{font-size:34px;font-weight:600;color:var(--acc);margin:25px 0 4px}.subscription-dialog .price small{font-size:14px;font-weight:400}.subscription-dialog p,.subscription-dialog li{font-size:13px;line-height:1.8}.subscription-dialog ul{padding-left:21px;margin:23px 0}.subscription-dialog li{margin-bottom:9px}.subscription-dialog .actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:24px}.subscription-dialog .actions button{flex:1}.subscription-dialog .eyebrow{margin:0 0 10px}.subscription-dialog .credit{font-size:10px;color:var(--mut);margin-top:22px;text-align:center}.topbar{flex-wrap:wrap;height:auto;min-height:83px;padding-top:12px;padding-bottom:12px}@media(max-width:760px){.subscription-button{font-size:10px}.topbar{min-height:64px}}';
 document.head.appendChild(style);
 var launch=document.createElement('button');launch.type='button';launch.className='subscription-button';document.querySelector('.topbar').appendChild(launch);
 var dialog=document.createElement('dialog');dialog.className='subscription-dialog';dialog.setAttribute('aria-labelledby','subscription-heading');document.body.appendChild(dialog);
 function render(){
  launch.textContent=t('Langganan Pro','Pro subscription');
  dialog.innerHTML='<div class="eyebrow">TRAVELDESK MEMBERSHIP</div><div class="bar"><h2 id="subscription-heading">TravelDesk Pro</h2><button type="button" data-offer-close>'+t('Tutup','Close')+'</button></div><div class="price">Rp1.500.000 <small>/ '+t('tahun','year')+'</small></div><p>'+t('Satu paket untuk kebutuhan penawaran travel dan transportasi Anda.','One plan for your travel and transport quotation needs.')+'</p><ul><li>'+t('Hasil akhir paket travel dan rental mobil','Final results for travel packages and car rentals')+'</li><li>'+t('Harga per pax, total jual, dan profit','Per-pax pricing, selling totals and profit')+'</li><li>'+t('Penawaran pelanggan siap disalin','Ready-to-copy customer proposals')+'</li><li>'+t('Indonesia / English · IDR / SGD / MYR','Indonesia / English · IDR / SGD / MYR')+'</li></ul><div class="actions"><button type="button" class="p" data-offer-close>'+t('Lanjutkan','Continue')+'</button><button type="button" data-offer-close>'+t('Nanti saja','Maybe later')+'</button></div><div class="credit">TravelDesk · by hardika.pinanta</div>';
 }
 function dismiss(){dialog.close();try{sessionStorage.setItem(key,'1');}catch(e){}}
 launch.addEventListener('click',function(){render();if(!dialog.open)dialog.showModal();});
 dialog.addEventListener('click',function(event){var button=event.target.closest('button');if(button&&button.hasAttribute('data-offer-close'))dismiss();});
 dialog.addEventListener('cancel',function(event){event.preventDefault();dismiss();});
 document.addEventListener('change',function(event){if(event.target.id==='g-lang'||event.target.id==='language')render();});
 // Calculations, results and copy actions remain available without subscription checks.
 render();
 var dismissed=false;try{dismissed=sessionStorage.getItem(key)==='1';}catch(e){}
 if(!dismissed)dialog.showModal();
})();
