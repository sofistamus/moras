const PRODUCTS = [
  {id:"torta-limao",name:"Torta de Limão",category:"Tortas",price:20,image:"assets/torta-limao.jpg",description:"Leve, cremosa e com aquele toque cítrico."},
  {id:"bolo-fit-frutas",name:"Bolo Fit de Frutas",category:"Bolos",price:20,image:"assets/bolo-fit-frutas.jpg",description:"Uma opção artesanal para acompanhar seu café."},
  {id:"bolo-fit-chocolate",name:"Bolo Fit de Chocolate",category:"Bolos",price:20,image:"assets/bolo-fit-chocolate.jpg",description:"Sabor de chocolate para adoçar seu dia."},
  {id:"bolo-fit-brigadeiro",name:"Bolo Fit Brigadeiro",category:"Bolos",price:20,image:"assets/bolo-fit-brigadeiro.jpg",description:"Cobertura cremosa e muito carinho."},
  {id:"bolo-fit-limao",name:"Bolo de Limão",category:"Bolos",price:20,image:"assets/bolo-fit-limao.jpg",description:"Fresquinho, delicado e cheio de sabor."}
];

const money = value => value.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
let cart = JSON.parse(localStorage.getItem("nm-moras-cart") || "[]");
let customer = JSON.parse(localStorage.getItem("nm-moras-customer") || "null");
let activeCategory = "Todos";
let searchTerm = "";
let pendingCheckout = false;

const $ = selector => document.querySelector(selector);
const grid = $("#product-grid");
const overlay = $("#overlay");
const cartPanel = $("#cart-panel");
const loginModal = $("#login-modal");
const accountModal = $("#account-modal");

function renderProducts(){
  const shown = PRODUCTS.filter(p => (activeCategory==="Todos" || p.category===activeCategory) &&
    (p.name.toLowerCase().includes(searchTerm) || p.description.toLowerCase().includes(searchTerm)));
  grid.innerHTML = shown.map(p=>`<article class="product-card">
    <img class="product-image" src="${p.image}" alt="${p.name}">
    <h3>${p.name}</h3><p class="product-description">${p.description}</p>
    <div class="product-bottom"><span class="price">${money(p.price)}</span>
    <button class="add-button" data-add="${p.id}" aria-label="Adicionar ${p.name} ao carrinho">+</button></div>
  </article>`).join("");
  $("#empty-state").classList.toggle("hidden",shown.length!==0);
  $("#section-title").textContent = searchTerm ? "Resultados da busca" : activeCategory==="Todos" ? "Nossos mais vendidos" : activeCategory;
}
function saveCart(){localStorage.setItem("nm-moras-cart",JSON.stringify(cart));renderCart();}
function addToCart(id){
  const item=cart.find(x=>x.id===id);
  if(item)item.qty++;else cart.push({id,qty:1});
  saveCart();showToast("Produto adicionado ao carrinho!");
}
function changeQty(id,delta){
  const item=cart.find(x=>x.id===id);if(!item)return;
  item.qty+=delta;if(item.qty<=0)cart=cart.filter(x=>x.id!==id);
  saveCart();
}
function renderCart(){
  const count=cart.reduce((sum,x)=>sum+x.qty,0);
  $("#cart-count").textContent=count;
  const empty=cart.length===0;
  $("#cart-empty").classList.toggle("hidden",!empty);
  $("#cart-summary").classList.toggle("hidden",empty);
  $("#cart-items").innerHTML=cart.map(item=>{
    const p=PRODUCTS.find(x=>x.id===item.id);if(!p)return "";
    return `<div class="cart-row"><img src="${p.image}" alt=""><div><h4>${p.name}</h4><p>${money(p.price)}</p>
      <div class="quantity"><button data-qty="${p.id}" data-delta="-1" aria-label="Diminuir">−</button><span>${item.qty}</span><button data-qty="${p.id}" data-delta="1" aria-label="Aumentar">+</button></div></div>
      <button class="remove-item" data-remove="${p.id}" aria-label="Remover ${p.name}">×</button></div>`;
  }).join("");
  const total=cart.reduce((sum,item)=>sum+(PRODUCTS.find(p=>p.id===item.id)?.price||0)*item.qty,0);
  $("#cart-subtotal").textContent=money(total);
}
function openCart(){closeModals();overlay.classList.add("open");cartPanel.classList.add("open");cartPanel.setAttribute("aria-hidden","false");}
// Abre uma janela (login ou conta). Antes, fecha o carrinho e a OUTRA janela,
// para que duas janelas nunca fiquem abertas uma por cima da outra.
function openModal(modal){
  closePanels();
  [loginModal,accountModal].forEach(m=>{if(m!==modal){m.classList.remove("open");m.setAttribute("aria-hidden","true");}});
  overlay.classList.add("open");modal.classList.add("open");modal.setAttribute("aria-hidden","false");
}
function closePanels(){cartPanel.classList.remove("open");cartPanel.setAttribute("aria-hidden","true");}
function closeModals(){[loginModal,accountModal].forEach(m=>{m.classList.remove("open");m.setAttribute("aria-hidden","true");});}
function closeAll(){overlay.classList.remove("open");closePanels();closeModals();}
function showToast(message){const toast=$("#toast");toast.textContent=message;toast.classList.add("show");clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>toast.classList.remove("show"),2600);}
function openLogin(forCheckout=false){pendingCheckout=forCheckout;$("#login-error").textContent="";if(customer){$("#customer-name").value=customer.name;$("#customer-phone").value=customer.phone;}openModal(loginModal);}
function startCheckout(){
  if(!cart.length){showToast("Adicione um produto ao carrinho primeiro.");return;}
  if(!customer){openLogin(true);return;}
  sendOrderToWhatsApp();
}
function sendOrderToWhatsApp(){
  const number=(window.NM_MORAS_CONFIG?.WHATSAPP_NUMBER||"").replace(/\D/g,"");
  if(!number || number.includes("XXXXXXXX") || number.length<12){
    showToast("Configure o número do WhatsApp da loja no arquivo config.js.");
    return;
  }
  const lines=cart.map(item=>{const p=PRODUCTS.find(x=>x.id===item.id);return `• ${item.qty}x ${p.name} — ${money(p.price*item.qty)}`;});
  const total=cart.reduce((sum,item)=>sum+(PRODUCTS.find(p=>p.id===item.id)?.price||0)*item.qty,0);
  const message=`Olá! Meu nome é ${customer.name} e gostaria de fazer este pedido:\\n\\n${lines.join("\\n")}\\n\\n*Total dos produtos: ${money(total)}*\\n\\nMeu telefone: ${customer.phone}\\nAguardo a confirmação. Obrigado(a)!`;
  window.open(`https://wa.me/${number}?text=${encodeURIComponent(message)}`,"_blank","noopener,noreferrer");
  cart=[];saveCart();closeAll();showToast("Pedido preparado! Finalize o envio pelo WhatsApp.");
}
function formatPhone(value){let digits=value.replace(/\D/g,"").slice(0,11);if(digits.length>10)return digits.replace(/(\d{2})(\d{5})(\d{0,4})/,"($1) $2-$3").replace(/-$/,"");if(digits.length>6)return digits.replace(/(\d{2})(\d{4})(\d{0,4})/,"($1) $2-$3").replace(/-$/,"");if(digits.length>2)return digits.replace(/(\d{2})(\d{0,5})/,"($1) $2");return digits;}

grid.addEventListener("click",e=>{const btn=e.target.closest("[data-add]");if(btn)addToCart(btn.dataset.add);});
$("#cart-items").addEventListener("click",e=>{
  const qty=e.target.closest("[data-qty]");const remove=e.target.closest("[data-remove]");
  if(qty)changeQty(qty.dataset.qty,Number(qty.dataset.delta));
  if(remove){cart=cart.filter(x=>x.id!==remove.dataset.remove);saveCart();}
});
$("#cart-open").addEventListener("click",openCart);
$("#profile-open").addEventListener("click",()=>{
  if(customer){$("#account-title").textContent=`Olá, ${customer.name.split(" ")[0]}!`;$("#account-description").textContent=`Telefone cadastrado: ${customer.phone}`;$("#logout-button").classList.remove("hidden");}
  else{$("#account-title").textContent="Bem-vindo(a)!";$("#account-description").textContent="Entre com seu nome e telefone para agilizar seu pedido." ;$("#logout-button").classList.add("hidden");}
  openModal(accountModal);
});
$("#account-action").addEventListener("click",()=>openLogin(false));
$("#logout-button").addEventListener("click",()=>{customer=null;localStorage.removeItem("nm-moras-customer");closeAll();showToast("Você saiu da sua conta.");});
$("#login-form").addEventListener("submit",e=>{
  e.preventDefault();const name=$("#customer-name").value.trim();const phone=$("#customer-phone").value.replace(/\D/g,"");
  if(name.length<2){$("#login-error").textContent="Digite seu nome completo.";return;}
  if(phone.length<10 || phone.length>11){$("#login-error").textContent="Informe um telefone válido com DDD.";return;}
  customer={name,phone:formatPhone(phone)};localStorage.setItem("nm-moras-customer",JSON.stringify(customer));
  closeAll();showToast("Dados salvos com sucesso!");
  if(pendingCheckout){pendingCheckout=false;sendOrderToWhatsApp();}
});
$("#customer-phone").addEventListener("input",e=>e.target.value=formatPhone(e.target.value));
$("#checkout-button").addEventListener("click",startCheckout);
$("#continue-shopping").addEventListener("click",()=>{closeAll();$("#produtos").scrollIntoView({behavior:"smooth"});});
document.querySelectorAll("[data-close]").forEach(btn=>btn.addEventListener("click",closeAll));
overlay.addEventListener("click",closeAll);
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeAll();});
$("#search-form").addEventListener("submit",e=>{e.preventDefault();searchTerm=$("#search-input").value.trim().toLowerCase();renderProducts();$("#produtos").scrollIntoView({behavior:"smooth"});});
$("#search-input").addEventListener("input",e=>{searchTerm=e.target.value.trim().toLowerCase();renderProducts();});
function setCategory(category){
  activeCategory=category;searchTerm="";$("#search-input").value="";
  document.querySelectorAll(".filter-chip").forEach(b=>b.classList.toggle("active",b.dataset.category===category));
  renderProducts();
}
document.querySelectorAll("[data-category]").forEach(link=>link.addEventListener("click",()=>setCategory(link.dataset.category)));
$("#menu-open").addEventListener("click",()=>{const filters=$("#filter-row");filters.classList.toggle("menu-expanded");filters.scrollIntoView({behavior:"smooth",block:"center"});});
// CARROSSEL SIMPLES COM APENAS 2 IMAGENS
// Para trocar as fotos, altere os caminhos (e a descrição) abaixo.
// As imagens ideais têm proporção 3:1 (exemplo: 1500 x 500 px).
const imagensCarrossel = [
  { src: "assets/carrossel-1.jpg", alt: "Bolos, doces e bebidas artesanais — Feita com afeto, em cada detalhe!" },
  { src: "assets/carrossel-2.jpg", alt: "NM Moras — Cafeteria Artesanal: bolos e doces recheados e decorados" }
];

let imagemAtual = 0;

// Esta função avança ou volta uma imagem.
function mudarImagem(direcao) {
  imagemAtual = (imagemAtual + direcao + imagensCarrossel.length) % imagensCarrossel.length;

  const imagem = document.querySelector("#hero-image");
  imagem.src = imagensCarrossel[imagemAtual].src;
  imagem.alt = imagensCarrossel[imagemAtual].alt;

  // Atualiza os dois pontinhos que indicam a imagem atual.
  document.querySelector("#dot-1").classList.toggle("active", imagemAtual === 0);
  document.querySelector("#dot-2").classList.toggle("active", imagemAtual === 1);
}

// Botão da esquerda: volta uma imagem.
document.querySelector("#hero-prev").addEventListener("click", () => mudarImagem(-1));

// Botão da direita: avança uma imagem.
document.querySelector("#hero-next").addEventListener("click", () => mudarImagem(1));
$("#footer-whatsapp").addEventListener("click",e=>{e.preventDefault();const n=(window.NM_MORAS_CONFIG?.WHATSAPP_NUMBER||"").replace(/\D/g,"");if(n.length>=12)window.open(`https://wa.me/${n}`,"_blank","noopener,noreferrer");else showToast("Configure o WhatsApp da loja no arquivo config.js.");});
$("#footer-instagram").addEventListener("click",e=>{e.preventDefault();const url=window.NM_MORAS_CONFIG?.INSTAGRAM_URL;if(url)window.open(url,"_blank","noopener,noreferrer");else showToast("Adicione o link do Instagram no arquivo config.js.");});
renderProducts();renderCart();