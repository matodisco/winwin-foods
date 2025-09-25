
const store = {
  products: [
    {id:1, name:"Sandía - gajos (500g)", cat:"Frutas y Verduras", price:3800, oldPrice:5200, expiry:"2025-10-05", shop:"Disco", img:"🍉", lote:"A14-26", distance:1.2, qty:5},
    {id:2, name:"Peras Pack x 2", cat:"Frutas y Verduras", price:1500, oldPrice:2400, expiry:"2025-10-03", shop:"Disco", img:"🍐", lote:"B07-25", distance:1.2, qty:8},
    {id:3, name:"Leche entera 1L", cat:"Lácteos", price:1290, oldPrice:1800, expiry:"2025-10-08", shop:"Carrefour", img:"🥛", lote:"L-921", distance:2.0, qty:12},
    {id:4, name:"Pan del día (bolsa)", cat:"Panadería", price:950, oldPrice:1400, expiry:"2025-10-01", shop:"La Panera", img:"🥖", lote:"P-322", distance:0.6, qty:9},
    {id:5, name:"Galletas surtidas 300g", cat:"Almacén", price:1100, oldPrice:1700, expiry:"2025-10-12", shop:"Disco", img:"🍪", lote:"G-1101", distance:1.2, qty:10},
    {id:6, name:"Yogur firme 190g", cat:"Lácteos", price:650, oldPrice:980, expiry:"2025-10-06", shop:"Disco", img:"🧉", lote:"Y-551", distance:1.2, qty:15},
  ],
  cart: [],
  shopSelection: null,
  payment: {method:"Pago al retirar (efectivo/transferencia)"},
  sales: []
};

(function initStore(){
  const saved = localStorage.getItem("ww_state_v2");
  if(saved){ Object.assign(store, JSON.parse(saved)); }
})();

function persist(){ localStorage.setItem("ww_state_v2", JSON.stringify(store)); }
function daysTo(d){ return Math.ceil((new Date(d)-new Date())/86400000); }
function money(n){ return "$ " + n.toLocaleString("es-AR"); }
function percentOff(p){ return Math.round(100*(1 - p.price/p.oldPrice)); }
function toast(msg){
  const el = document.createElement("div");
  el.textContent = msg;
  el.style.cssText = "position:fixed;bottom:86px;left:50%;transform:translateX(-50%);background:#2d9e63;color:#fff;padding:10px 14px;border-radius:12px;box-shadow:0 10px 20px rgba(0,0,0,.12);z-index:9999";
  document.body.appendChild(el); setTimeout(()=>el.remove(),1500);
}

function updateCartBadge(){ const b=document.querySelector('[data-cart-badge]'); if(b){ b.textContent=store.cart.reduce((s,i)=>s+i.qty,0);} }

/* Catalog */
function renderCatalog(){
  const grid=document.querySelector("[data-grid]"); if(!grid) return;
  grid.innerHTML="";
  const q=(document.querySelector("[data-search]")?.value || "").toLowerCase();
  store.products.filter(p=>p.name.toLowerCase().includes(q)).forEach(p=>{
    const d=daysTo(p.expiry); const off=percentOff(p);
    const card=document.createElement("div"); card.className="card";
    card.innerHTML=`
      <div class="cover">
        <div class="pill">${off}% OFF • lote ${p.lote}</div>
        <div class="pill ${d<=1?'warn':''}" style="right:10px;left:auto;">vence en ${d}d</div>
        <div style="font-size:54px">${p.img}</div>
      </div>
      <div class="content">
        <div style="font-size:13px;color:#3d5b4d">${p.shop} • ${p.distance} Km • stock ${p.qty}</div>
        <strong>${p.name}</strong>
        <div class="price-row">
          <div>
            <div class="price">${money(p.price)}</div>
            <div class="old">${money(p.oldPrice)}</div>
          </div>
          <button class="btn" data-add="${p.id}">Agregar</button>
        </div>
      </div>`;
    grid.appendChild(card);
  });
  grid.querySelectorAll("[data-add]").forEach(b=>b.addEventListener("click",(e)=>addToCart(parseInt(e.currentTarget.getAttribute("data-add")))));
}

function addToCart(id){
  const p=store.products.find(x=>x.id===id); if(!p) return;
  if(p.qty<=0){ toast("Sin stock"); return; }
  const ex=store.cart.find(c=>c.id===id);
  if(ex) ex.qty+=1; else store.cart.push({id:p.id,name:p.name,price:p.price,oldPrice:p.oldPrice,img:p.img,lote:p.lote,shop:p.shop,qty:1});
  p.qty-=1; persist(); updateCartBadge(); renderCatalog(); renderCheckout();
}

/* Checkout */
function renderCheckout(){
  const list=document.querySelector("[data-cart-list]"); if(!list) return;
  list.innerHTML="";
  if(store.cart.length===0){ list.innerHTML = `<div class="notice">Tu carrito está vacío. Volvé al inicio para sumar productos.</div>`; }
  else{
    store.cart.forEach(i=>{
      const off=Math.round(100*(1-i.price/i.oldPrice));
      const el=document.createElement("div"); el.className="card";
      el.innerHTML=`<div class="content" style="display:grid;grid-template-columns:48px 1fr auto;gap:10px;align-items:center">
        <div style="font-size:28px">${i.img}</div>
        <div><strong>${i.name}</strong><div style="color:#577568;font-size:12px">Lote ${i.lote} • ${off}% OFF • ${i.shop}</div></div>
        <div><div>${money(i.price)}</div><button class="btn secondary" data-remove="${i.id}" style="margin-top:6px">Quitar</button></div>
      </div>`;
      list.appendChild(el);
    });
  }
  const t=cartTotals();
  setText("[data-subtotal]", money(t.subtotal));
  setText("[data-taxes]", money(t.taxes));
  setText("[data-total]", money(t.total));
  setText("[data-savings]", money(t.savings));
  setText("[data-shop]", store.shopSelection? store.shopSelection.name : "Elegí un punto de retiro");
  setText("[data-pay]", store.payment.method);
  list.querySelectorAll("[data-remove]").forEach(b=>b.addEventListener("click",e=>removeFromCart(parseInt(e.currentTarget.getAttribute("data-remove")))));
}
function setText(sel, txt){ const el=document.querySelector(sel); if(el) el.textContent=txt; }
function removeFromCart(id){
  const idx=store.cart.findIndex(c=>c.id===id); if(idx>=0){
    const qty=store.cart[idx].qty; const prod=store.products.find(p=>p.id===id); if(prod) prod.qty+=qty;
    store.cart.splice(idx,1); persist(); renderCatalog(); renderCheckout(); updateCartBadge();
  }
}
function cartTotals(){
  const subtotal=store.cart.reduce((s,i)=>s+i.price*i.qty,0);
  const taxes=Math.round(subtotal*0.21);
  const total=subtotal+taxes;
  const savings=store.cart.reduce((s,i)=>s+(i.oldPrice-i.price)*i.qty,0);
  return {subtotal,taxes,total,savings};
}

function confirmOrder(){
  if(store.cart.length===0){ toast("Agregá productos"); return; }
  if(!store.shopSelection){ toast("Elegí un punto de retiro"); return; }
  const code=Math.floor(1000+Math.random()*9000);
  const t=cartTotals();
  store.cart.forEach(i=>{ store.sales.push({name:i.name, qty:i.qty, saving:(i.oldPrice-i.price)*i.qty}); });
  store.cart=[]; persist(); renderCheckout(); updateCartBadge();
  const m=document.querySelector("#pickup");
  m.querySelector("[data-code]").textContent=code;
  m.querySelector("[data-total-confirm]").textContent=money(t.total);
  m.classList.add("show");
}

/* Booking */
const stores=[
  {id:"disco-pinamar", name:"Supermercado Disco - Pinamar", rating:4.8, reviews:500, distance:1.2, addr:"Av. Shaw 1234, Pinamar", hours:"9–20"},
  {id:"carrefour-mdr", name:"Carrefour Market - Mar de Ostende", rating:4.5, reviews:390, distance:2.4, addr:"San Martín 98, Ostende", hours:"9–19"},
  {id:"panera", name:"La Panera - Valeria del Mar", rating:4.7, reviews:210, distance:0.9, addr:"Av. Espora 555, Valeria", hours:"8–18"}
];
function renderBooking(){
  const list=document.querySelector("[data-store-list]"); if(!list) return; list.innerHTML="";
  stores.forEach(s=>{
    const card=document.createElement("div"); card.className="card";
    card.innerHTML=`<div class="content">
      <strong>${s.name}</strong>
      <div style="color:#577568;font-size:13px">${s.addr} • Horario: ${s.hours}</div>
      <div style="color:#577568;font-size:13px">⭐ ${s.rating} (${s.reviews}) • ${s.distance} Km</div>
      <button class="btn" data-pick="${s.id}" style="margin-top:8px">Seleccionar</button>
    </div>`;
    list.appendChild(card);
  });
  list.querySelectorAll("[data-pick]").forEach(b=>b.addEventListener("click",e=>{
    const id=e.currentTarget.getAttribute("data-pick");
    store.shopSelection=stores.find(x=>x.id===id); persist(); toast("Punto de retiro seleccionado"); setTimeout(()=>{ window.location.href="checkout.html"; }, 500);
  }));
}

/* Merchants */
function renderMerchantList(){
  const list=document.querySelector("[data-merchant-list]"); if(!list) return; list.innerHTML="";
  store.products.forEach(p=>{
    const off=percentOff(p);
    const tr=document.createElement("tr");
    tr.innerHTML=`<td>${p.name}</td><td>${p.cat}</td><td>${p.qty}</td><td>${off}%</td><td>${p.expiry}</td><td></td>`;
    list.appendChild(tr);
  });
}
function handleMerchantForm(){
  const form=document.querySelector("#merchant-form"); if(!form) return;
  form.addEventListener("submit",(e)=>{
    e.preventDefault();
    const fd=new FormData(form);
    const id=Math.max(0,...store.products.map(p=>p.id))+1;
    store.products.push({
      id,
      name:fd.get("name"),
      cat:fd.get("cat"),
      oldPrice:Number(fd.get("oldPrice")),
      price:Number(fd.get("price")),
      qty:Number(fd.get("qty")),
      expiry:fd.get("expiry"),
      shop:fd.get("shop")||"Mi Comercio",
      img:fd.get("emoji")||"🛒",
      lote:"L-"+id, distance:0.4
    });
    persist(); form.reset(); toast("Publicado"); renderMerchantList(); renderCatalog();
  });
}
function drawRecoveryChart(){
  const c=document.querySelector("#recoveryChart"); if(!c) return;
  const ctx=c.getContext("2d");
  const width=c.width=c.clientWidth; const height=c.height=220;
  ctx.clearRect(0,0,width,height);
  const agg={}; store.sales.forEach(s=>{ agg[s.name]=(agg[s.name]||0)+s.saving; });
  const labels=Object.keys(agg); const values=labels.map(k=>agg[k]);
  if(labels.length===0){ ctx.fillStyle="#577568"; ctx.font="14px sans-serif"; ctx.fillText("Aún no hay ventas confirmadas.", 10, 30); return; }
  const maxV=Math.max(...values);
  const barW=Math.max(24, (width-40)/(values.length*1.5));
  values.forEach((v,i)=>{
    const x=30+i*(barW*1.5); const h=Math.round((v/maxV)*(height-60));
    ctx.fillStyle="#2d9e63"; ctx.fillRect(x, height-30-h, barW, h);
    ctx.fillStyle="#0f3d26"; ctx.font="12px sans-serif";
    ctx.fillText("$"+v.toLocaleString("es-AR"), x, height-34-h);
    ctx.save(); ctx.translate(x+barW/2, height-14); ctx.rotate(-Math.PI/6); ctx.fillText(labels[i].slice(0,12), 0, 0); ctx.restore();
  });
}

/* Init */
function closeModals(){ document.querySelectorAll(".modal").forEach(m=>m.classList.remove("show")); }
document.addEventListener("DOMContentLoaded", ()=>{
  updateCartBadge(); renderCatalog(); renderCheckout(); renderBooking(); renderMerchantList(); handleMerchantForm(); drawRecoveryChart();
  const search=document.querySelector("[data-search]"); if(search) search.addEventListener("input", renderCatalog);
  document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click", closeModals));
  const confirmBtn=document.querySelector("[data-confirm-order]"); if(confirmBtn) confirmBtn.addEventListener("click", confirmOrder);
  window.addEventListener("resize", drawRecoveryChart);
});
