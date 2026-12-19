let CATALOGO=null;
const fmt=v=>'R$ '+v.toFixed(2).replace('.',',');
async function carregar(){if(CATALOGO)return CATALOGO;CATALOGO=await (await fetch('catalogo.json')).json();return CATALOGO}
function carrinho(){try{return JSON.parse(localStorage.getItem('llt-carrinho')||'[]')}catch(e){return[]}}
function salvarCarrinho(c){localStorage.setItem('llt-carrinho',JSON.stringify(c));atualizarBadge()}
function atualizarBadge(){const el=document.getElementById('qtd-carrinho');if(el)el.textContent=carrinho().reduce((s,i)=>s+i.qtd,0)}
function adicionar(id){const c=carrinho();const it=c.find(i=>i.id===id);if(it)it.qtd++;else c.push({id,qtd:1});salvarCarrinho(c);alert('Adicionado ao carrinho! 🛒')}
async function renderVitrine(){const cat=await carregar();const el=document.querySelector('.vitrine');el.innerHTML=cat.produtos.map(p=>`
<article class="card">
  <a href="produto.html?id=${p.id}"><div class="arte" style="background:linear-gradient(135deg,${p.cor}33,${p.cor}11)"><span class="selo">${p.destaque}</span>${p.icone}</div></a>
  <div class="corpo">
    <h3>${p.nome}</h3><p class="resumo">${p.resumo}</p>
    <div><span class="preco-antigo">${fmt(p.preco_antigo)}</span><br><span class="preco">${fmt(p.preco)}</span> <small>no Pix</small></div>
    <button class="btn" onclick="adicionar('${p.id}')">ADICIONAR AO CARRINHO</button>
    <a class="btn secundario" href="produto.html?id=${p.id}">Ver detalhes</a>
  </div>
</article>`).join('');atualizarBadge()}
async function renderProduto(){const cat=await carregar();const id=new URLSearchParams(location.search).get('id');const p=cat.produtos.find(x=>x.id===id);const el=document.getElementById('produto');if(!p){el.innerHTML='<p>Produto não encontrado.</p>';return}
document.title=p.nome+' — Like Look Tech';
el.innerHTML=`
<div class="produto-topo">
  <div class="produto-arte" style="background:linear-gradient(135deg,${p.cor}44,${p.cor}11)"><span class="selo">${p.destaque}</span>${p.icone}</div>
  <div>
    <h1 style="font-size:30px;line-height:1.2">${p.nome}</h1>
    <p style="color:var(--suave);margin:12px 0">${p.descricao}</p>
    <div><span class="preco-antigo">${fmt(p.preco_antigo)}</span><br><span class="preco">${fmt(p.preco)}</span> <small>no Pix · ou em até 3x no cartão (consulte)</small></div>
    <p style="margin:12px 0">📦 Frete fixo R$ 19,90 · grátis acima de R$ 199<br>⚡ Envio rápido após a confirmação do pagamento</p>
    <button class="btn" onclick="adicionar('${p.id}')">ADICIONAR AO CARRINHO</button>
    <a class="btn secundario" style="margin-top:10px" href="carrinho.html">Ir para o carrinho</a>
  </div>
</div>
<script type="application/ld+json">${JSON.stringify({"@context":"https://schema.org","@type":"Product",name:p.nome,description:p.descricao,offers:{"@type":"Offer",priceCurrency:"BRL",price:p.preco,availability:"https://schema.org/InStock"}})}<\/script>`;
atualizarBadge()}
async function renderCarrinho(){const cat=await carregar();const c=carrinho();const el=document.getElementById('itens');
if(!c.length){el.innerHTML='<p>Seu carrinho está vazio. <a href="index.html" style="color:var(--verde);font-weight:700">Ver ofertas</a></p>';document.getElementById('resumo').innerHTML='';return}
let subtotal=0;
el.innerHTML=c.map(i=>{const p=cat.produtos.find(x=>x.id===i.id);subtotal+=p.preco*i.qtd;return `<div class="item-carrinho"><div><strong>${p.icone} ${p.nome}</strong><br><span style="color:var(--suave)">${fmt(p.preco)} un.</span></div><div class="qtd"><button onclick="mudarQtd('${p.id}',-1)">−</button> <b>${i.qtd}</b> <button onclick="mudarQtd('${p.id}',1)">+</button></div><strong>${fmt(p.preco*i.qtd)}</strong></div>`}).join('');
const frete=subtotal>=cat.loja.frete_gratis_acima?0:cat.loja.frete_fixo;
document.getElementById('resumo').innerHTML=`<div class="total">Subtotal: ${fmt(subtotal)}<br>Frete: ${frete===0?'<span style="color:var(--verde)">GRÁTIS</span>':fmt(frete)}<br>Total: <span style="color:var(--verde)">${fmt(subtotal+frete)}</span></div>`;
atualizarBadge()}
function mudarQtd(id,d){let c=carrinho();const it=c.find(i=>i.id===id);if(it){it.qtd+=d;if(it.qtd<1)c=c.filter(i=>i.id!==id)}salvarCarrinho(c);renderCarrinho()}
async function finalizar(ev){ev.preventDefault();const cat=await carregar();const c=carrinho();if(!c.length)return alert('Carrinho vazio');
const dados={nome:document.getElementById('nome').value,email:document.getElementById('email').value,whatsapp:document.getElementById('whatsapp').value,endereco:document.getElementById('endereco').value,itens:c};
const btn=document.getElementById('btn-pagar');btn.disabled=true;btn.textContent='Gerando Pix...';
try{const r=await fetch(cat.loja.api+'/pedido',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(dados)});const j=await r.json();
if(!j.ok)throw new Error(j.erro||'falha');
document.getElementById('checkout').innerHTML=`<div class="aviso">✅ Pedido <b>#${j.pedido_id}</b> criado! Pague o Pix abaixo para confirmar. Avisaremos você no WhatsApp.</div>
<div class="qr"><h3>Pague com Pix — ${fmt(j.total)}</h3><img src="data:image/png;base64,${j.qr_base64}" alt="QR Code Pix"><div class="copia">${j.copia_e_cola}</div><button class="btn" style="margin-top:12px" onclick="navigator.clipboard.writeText('${j.copia_e_cola}');alert('Código Pix copiado!')">COPIAR CÓDIGO PIX</button><p style="margin-top:10px">Após pagar, envie o comprovante no <a href="https://wa.me/5511970603441" style="color:#16a34a;font-weight:700">nosso WhatsApp</a>.</p></div>`;
localStorage.removeItem('llt-carrinho');atualizarBadge();
}catch(e){document.getElementById('checkout').innerHTML='<div class="erro">Não foi possível gerar o Pix agora. Tente de novo ou chame no WhatsApp (11) 97060-3441.</div>';btn.disabled=false;btn.textContent='PAGAR COM PIX'}}
