// Dados
let produtos = JSON.parse(localStorage.getItem("produtos")) || [];
let funcs = JSON.parse(localStorage.getItem("funcs")) || [
  {
    nome: "Administrador Principal",
    email: "admin@mercearia.co.mz",
    cargo: "Administrador",
    tel: "840000000",
    senha: "1234",
    foto: "",
    status: "Ativo",
  },
];
let lotes = JSON.parse(localStorage.getItem("lotes")) || [];
let carrinho = [];
let vendas = JSON.parse(localStorage.getItem("vendas")) || [];
let pedidos = JSON.parse(localStorage.getItem("pedidos")) || [];
let historico = JSON.parse(localStorage.getItem("historico")) || [];
let saidas = JSON.parse(localStorage.getItem("saidas")) || [];
let contasReceber = JSON.parse(localStorage.getItem("contasReceber")) || [];
let user = null;
let editFuncIndex = -1;
let streamScanner = null;

let categoriaAtual = "";
function filtrarCategoria(cat) {
  categoriaAtual = cat;
  document.querySelectorAll(".cat-btn").forEach(b => b.classList.remove("cat-ativo"));
  document.querySelectorAll(".cat-btn").forEach(b => {
    if (b.getAttribute("onclick")?.includes(`'${cat}'`)) b.classList.add("cat-ativo");
  });
  renderProdutos();
  renderTabelaProd();
}

function corrigirNome(nome) {
  let n = (nome || "").trim();
  let mapa = { "porno": "Porco", "porco": "Porco", "pedra": "Peixe Pedra", "vorce": "Chouriço", "vource": "Chouriço", "vorse": "Chouriço", "camarao": "Camarão", "dourada": "Dourada" };
  let chave = n.toLowerCase();
  if (mapa[chave]) return mapa[chave];
  return n.charAt(0).toUpperCase() + n.slice(1);
}
produtos = produtos.map(p => ({ ...p, nome: corrigirNome(p.nome), cat: p.cat || "Mercearia" }));

function save() {
  localStorage.setItem("produtos", JSON.stringify(produtos));
  localStorage.setItem("funcs", JSON.stringify(funcs));
  localStorage.setItem("vendas", JSON.stringify(vendas));
  localStorage.setItem("pedidos", JSON.stringify(pedidos));
  localStorage.setItem("historico", JSON.stringify(historico));
  localStorage.setItem("lotes", JSON.stringify(lotes));
  localStorage.setItem("saidas", JSON.stringify(saidas));
  localStorage.setItem("contasReceber", JSON.stringify(contasReceber));
}

function limparTel(t) {
  return (t || "").toString().trim().replace(/\s/g, "").replace("+258", "").replace(/^258/, "");
}

function addHistorico(tipo, detalhe, valor) {
  historico.unshift({
    data: new Date().toLocaleString("pt-MZ"),
    quem: user ? user.nome : "Sistema",
    tipo: tipo,
    detalhe: detalhe,
    valor: valor || 0,
  });
  save();
}

function toggleMenu() {
  let s = document.querySelector(".sidebar");
  if (s) s.classList.toggle("mostrar");
  window.scrollTo(0, 0);
}

function irPara(sec) {
  mostrar(sec);
  let s = document.querySelector(".sidebar");
  if (window.innerWidth <= 900 && s) s.classList.remove("mostrar");
  window.scrollTo(0, 0);
}

function lerFotoGenerica(input, callback) {
  let file = input.files[0];
  if (!file) return;
  let reader = new FileReader();
  reader.onload = function (e) { callback(e.target.result); };
  reader.readAsDataURL(file);
}
function lerFotoPerfil(event) {
  lerFotoGenerica(event.target, function (data) {
    document.getElementById("perfilFoto").value = data;
    document.getElementById("perfilFotoPreview").src = data;
  });
}
function lerFotoFunc(event) {
  lerFotoGenerica(event.target, function (data) {
    document.getElementById("fFoto").value = data;
  });
}
function lerFotoEditFunc(event) {
  lerFotoGenerica(event.target, function (data) {
    document.getElementById("eFoto").value = data;
  });
}
function lerFotoProduto(event) {
  lerFotoGenerica(event.target, function (data) {
    document.getElementById("nImg").value = data;
    let im = document.getElementById("previewImg");
    if (im) { im.src = data; im.style.display = "block"; }
  });
}

function login() {
  let numero = limparTel(document.getElementById("u").value);
  let senha = document.getElementById("p").value;
  let f = funcs.find((x) => limparTel(x.tel) == numero && x.senha == senha);
  if (!f) {
    document.getElementById("loginErro").innerText = "Numero ou senha errada!";
    return;
  }
  if (f.status == "Demitido") {
    document.getElementById("loginErro").innerText = "Esta conta foi demitida!";
    return;
  }
  user = f;
  localStorage.setItem("usuarioNome", f.nome);
  localStorage.setItem("usuarioTel", f.tel);
  localStorage.setItem("sessaoMercearia", JSON.stringify({ nome: f.nome, tel: f.tel, senha: f.senha, cargo: f.cargo }));
  document.getElementById("loginPage").classList.add("hidden");
  document.getElementById("app").classList.remove("hidden");
  document.getElementById("nomeSidebar").innerText = f.nome;
  document.getElementById("cargoSidebar").innerText = f.cargo;
  document.getElementById("fotoSidebar").src = f.foto || "";
  if (f.cargo.toLowerCase().includes("caixa")) {
    document.getElementById("m-func").style.display = "none";
    document.getElementById("m-rel").style.display = "none";
  }
  addHistorico("Login", f.nome + " entrou no sistema");
  renderTudo();
  mostrar("dash");
  if (typeof supabaseSync !== "undefined") supabaseSync();
}

function sair() {
  user = null;
  localStorage.removeItem("sessaoMercearia");
  localStorage.removeItem("usuarioNome");
  localStorage.removeItem("usuarioTel");
  carrinho = [];
  renderCarrinho();
  document.getElementById("app").classList.add("hidden");
  document.getElementById("loginPage").classList.remove("hidden");
  document.getElementById("u").value = "";
  document.getElementById("p").value = "";
  document.getElementById("loginErro").innerText = "";
  window.scrollTo(0, 0);
}
function voltarLogin() { sair(); }
function atualizarPagina() { location.reload(); }

function restaurarSessao() {
  try {
    let sessao = JSON.parse(localStorage.getItem("sessaoMercearia") || "null");
    if (!sessao) return false;
    let f = funcs.find(x => limparTel(x.tel) == limparTel(sessao.tel) && x.senha == sessao.senha);
    if (!f || f.status == "Demitido") return false;
    user = f;
    document.getElementById("loginPage").classList.add("hidden");
    document.getElementById("app").classList.remove("hidden");
    document.getElementById("nomeSidebar").innerText = f.nome;
    document.getElementById("cargoSidebar").innerText = f.cargo;
    document.getElementById("fotoSidebar").src = f.foto || "";
    if (f.cargo.toLowerCase().includes("caixa")) {
      document.getElementById("m-func").style.display = "none";
      document.getElementById("m-rel").style.display = "none";
    }
    return true;
  } catch(e) { return false; }
}

function mostrar(sec) {
  ["dash", "caixa", "prod", "stock", "lotes", "scanner", "func", "rel", "fin", "fecho", "hist"].forEach((s) => {
    let e = document.getElementById("sec-" + s);
    if (e) e.classList.add("hidden");
    let b = document.getElementById("m-" + s);
    if (b) b.classList.remove("active");
  });
  let a = document.getElementById("sec-" + sec);
  if (a) a.classList.remove("hidden");
  let bb = document.getElementById("m-" + sec);
  if (bb) bb.classList.add("active");
  let s = document.querySelector(".sidebar");
  if (window.innerWidth <= 900 && s) s.classList.remove("mostrar");
  window.scrollTo(0, 0);
  renderDashboardFoto();
  renderTudo();
  renderFecho();
  renderHistorico();
  renderLotes();
}

function renderTudo() {
  renderProdutos();
  renderTabelaProd();
  renderStock();
  renderFunc();
  renderRel();
  renderFinanceiro();
}

function emojiCategoria(cat) {
  let c = (cat || "").toLowerCase();
  if (c.includes("carne")) return "🥩";
  if (c.includes("marisco")) return "🦐";
  if (c.includes("bebida")) return "🥤";
  if (c.includes("fruta")) return "🍌";
  if (c.includes("limpeza")) return "🧹";
  if (c.includes("latic")) return "🥛";
  return "🛒";
}

function renderDashboardFoto() {
  let total = vendas.reduce((s, v) => s + v.total, 0);
  let qtd = vendas.length;
  let lucro = Math.round(total * 0.24);
  let el = (id, v) => { let e = document.getElementById(id); if (e) e.innerText = v; };
  el("d-receita", total.toLocaleString("pt-MZ") + " MT");
  el("d-vendas", qtd);
  el("d-lucro", lucro.toLocaleString("pt-MZ") + " MT");
  let criticos = produtos.filter((p) => p.stock < 15).slice(0, 4);
  el("d-alerta", criticos.length);
  let db = document.getElementById("d-baixo");
  if (db) {
    db.innerHTML = criticos.length
      ? criticos.map((p) => `<div class="flex-between" style="margin-bottom:12px"><div><b>${p.nome}</b><br><small style="color:#64748b">Minimo: ${p.min || 15}</small></div><b>${p.stock} un.</b></div>`).join("")
      : "<p>Sem alertas</p>";
  }
  let ultimas = vendas.slice(-3).reverse();
  let du = document.getElementById("d-ultimas");
  if (du) {
    du.innerHTML = ultimas.length
      ? ultimas.map((v, i) => {
          let num = v.id || "00" + (vendas.length - i);
          return `<div class="flex-between" style="margin-bottom:14px"><div><b>Venda #${num}</b><br><small style="color:#64748b">${v.data} - Vendedor: ${v.vendedor || v.quem || "Administrador"}</small></div><b>${v.total} MT</b></div>`;
        }).join("")
      : "<p>Sem vendas ainda</p>";
  }
}

function renderProdutos() {
  let q = ((document.getElementById("pesq")?.value || "") + (document.getElementById("pesqDash")?.value || "")).toLowerCase();
  let list = produtos.filter((p) => {
    let nomeOk = (p.nome || "").toLowerCase().includes(q);
    let catOk = !categoriaAtual || (p.cat || "").toLowerCase() === categoriaAtual.toLowerCase();
    return nomeOk && catOk;
  });
  let el = document.getElementById("listaProd");
  if (!el) return;
  el.innerHTML = list.map((p) => {
    let esgotado = p.stock <= 0;
    let baixo = p.stock > 0 && p.stock < 10;
    return `<div class="card prod ${esgotado ? "esgotado" : ""}" onclick="addCarrinho(${p.id})">
      <div style="position:relative"><img src="${p.img}" onerror="this.src='https://via.placeholder.com/300x200?text=${encodeURIComponent(p.nome)}'"><span style="position:absolute;top:6px;left:6px;background:#fff;padding:4px 8px;border-radius:20px;font-size:12px;font-weight:bold">${emojiCategoria(p.cat)} ${p.cat}</span>${esgotado ? '<span style="position:absolute;top:6px;right:6px;background:#dc2626;color:#fff;padding:4px 8px;border-radius:20px;font-size:11px;font-weight:bold">ESGOTADO</span>' : baixo ? '<span style="position:absolute;top:6px;right:6px;background:#f59e0b;color:#fff;padding:4px 8px;border-radius:20px;font-size:11px;font-weight:bold">POUCO STOCK</span>' : ''}</div>
      <h4>${p.nome}</h4><p>${p.stock} em stock</p><div style="color:#16a34a;font-weight:bold;font-size:18px">${p.preco} MT</div><button style="width:100%;margin-top:8px;padding:10px;border:0;border-radius:10px;background:#1d4ed8;color:#fff;font-weight:bold">+ Adicionar</button></div>`;
  }).join("") || "<p>Sem produtos nesta categoria. Adiciona um produto novo.</p>";
}

function addCarrinho(id) {
  let p = produtos.find((x) => x.id == id);
  if (!p) return;
  if (p.stock <= 0) { alert("Stock esgotado!"); return; }
  let it = carrinho.find((x) => x.id == id);
  if (it) it.qtd++;
  else carrinho.push({ id: id, nome: p.nome, preco: p.preco, qtd: 1 });
  renderCarrinho();
}

function renderCarrinho() {
  let t = 0;
  let el = document.getElementById("carrinho");
  if (!el) return;
  el.innerHTML = carrinho.map((c, i) => {
    t += c.preco * c.qtd;
    return `<div class="flex-between" style="margin-bottom:8px"><span><b>${c.qtd}x</b> ${c.nome}<br><small>${c.preco} MT</small></span><span><b>${c.preco * c.qtd} MT</b> <button onclick="remover(${i})">X</button></span></div>`;
  }).join("") || "<p>Carrinho vazio. Clica num produto.</p>";
  document.getElementById("total").innerText = t + " MT";
}

function remover(i) { carrinho.splice(i, 1); renderCarrinho(); }
function limparCarrinho() { carrinho = []; renderCarrinho(); }

function abrirFinalizar() {
  if (!carrinho.length) { alert("Carrinho vazio!"); return; }
  let t = carrinho.reduce((s, c) => s + c.preco * c.qtd, 0);
  document.getElementById("fItens").innerText = carrinho.length;
  document.getElementById("fTotal").innerText = t + " MT";
  document.getElementById("recebido").value = t;
  calcTroco();
  document.getElementById("modalFinal").style.display = "flex";
}

function calcTroco() {
  let t = carrinho.reduce((s, c) => s + c.preco * c.qtd, 0);
  let r = +document.getElementById("recebido").value || 0;
  document.getElementById("vRecebido").innerText = r + " MT";
  document.getElementById("vTroco").innerText = Math.max(0, r - t) + " MT";
}

function confirmarVenda() {
  let t = carrinho.reduce((s, c) => s + c.preco * c.qtd, 0);
  let metodo = document.getElementById("metodo").value;
  let itensCopia = [...carrinho];
  let recebido = +document.getElementById("recebido").value || t;
  let troco = Math.max(0, recebido - t);
  let nomeVendedor = user ? user.nome : (localStorage.getItem("usuarioNome") || "Administrador");
  let telVendedor = user ? user.tel : (localStorage.getItem("usuarioTel") || "");
  carrinho.forEach((c) => {
    let p = produtos.find((x) => x.id == c.id);
    if (p) p.stock -= c.qtd;
  });
  let novaVenda = {
    id: Date.now(),
    data: new Date().toLocaleString("pt-MZ"),
    itens: carrinho.length,
    detalhe_itens: carrinho.map(c => c.qtd + "x " + c.nome).join(", "),
    metodo: metodo,
    total: t,
    vendedor: nomeVendedor,
    quem: nomeVendedor,
    vendedor_tel: telVendedor,
  };
  vendas.push(novaVenda);
  if (typeof supabaseInsert !== "undefined") supabaseInsert("vendas", novaVenda);
  addHistorico("Venda", "Venda de " + t + " MT via " + metodo + " - Vendedor: " + nomeVendedor + " - " + carrinho.length + " itens", t);
  save();
  carrinho = [];
  renderCarrinho();
  fechar("modalFinal");
  mostrar("dash");
  if (confirm("Venda feita por " + nomeVendedor + "! Queres imprimir o recibo?")) {
    imprimirRecibo(itensCopia, t, metodo, troco);
  } else {
    alert("Venda concluida! " + t + " MT via " + metodo + " - Vendedor: " + nomeVendedor);
  }
}

function salvarPedido() {
  if (!carrinho.length) { alert("Carrinho vazio"); return; }
  document.getElementById("modalPedido").style.display = "flex";
}
function confirmarSalvarPedido() {
  pedidos.push({
    nome: document.getElementById("nomePedido").value || "Pedido " + (pedidos.length + 1),
    obs: document.getElementById("obsPedido").value,
    itens: [...carrinho],
    total: carrinho.reduce((s, c) => s + c.preco * c.qtd, 0),
    vendedor: user ? user.nome : "Administrador",
  });
  save();
  carrinho = [];
  renderCarrinho();
  fechar("modalPedido");
  alert("Pedido guardado!");
}
function abrirPedidos() {
  document.getElementById("listaPedidos").innerHTML = pedidos.map((p, i) => `<div class="card" style="margin:6px 0"><b>${p.nome}</b> - ${p.total} MT<br><small>${p.obs}</small><br><button class="btn-azul" onclick="carregarPedido(${i})">Carregar</button> <button onclick="apagarPedido(${i})">Apagar</button></div>`).join("") || "Nenhum pedido salvo";
  document.getElementById("modalListaPed").style.display = "flex";
}
function carregarPedido(i) { carrinho = pedidos[i].itens; pedidos.splice(i, 1); save(); fechar("modalListaPed"); renderCarrinho(); }
function apagarPedido(i) { pedidos.splice(i, 1); save(); abrirPedidos(); }
function abrirAddProd() { document.getElementById("modalProd").style.display = "flex"; }

function salvarProd() {
  let nome = corrigirNome(document.getElementById("nNome").value);
  let preco = +document.getElementById("nPreco").value;
  if (!nome || !preco) { alert("Preenche Nome e Preco"); return; }
  const novoProduto = {
    id: Date.now(),
    nome: nome,
    cat: document.getElementById("nCat").value || "Mercearia",
    preco: preco,
    custo: +document.getElementById("nCusto").value || 0,
    stock: +document.getElementById("nStock").value || 0,
    validade: document.getElementById("nVal").value || "2027-01-01",
    img: document.getElementById("nImg").value || "",
  };
  produtos.push(novoProduto);
  if (typeof supabaseInsert !== "undefined") supabaseInsert("produtos", novoProduto);
  addHistorico("Produto", "Adicionou produto " + nome + " - " + preco + " MT");
  save();
  fechar("modalProd");
  renderTudo();
  alert("Produto adicionado!");
}

function renderTabelaProd() {
  let q = (document.getElementById("pesqProd")?.value || "").toLowerCase();
  let el = document.getElementById("tabelaProd");
  if (!el) return;
  let lista = produtos.filter((p) => (p.nome || "").toLowerCase().includes(q));
  el.innerHTML = lista.map((p) => `<tr><td><img src="${p.img}" onerror="this.src='https://via.placeholder.com/50'" style="width:50px;height:50px;object-fit:cover;border-radius:8px"></td><td><b>${p.nome}</b></td><td><span style="background:#eef2ff;padding:4px 8px;border-radius:20px;font-size:12px">${emojiCategoria(p.cat)} ${p.cat}</span></td><td>${p.stock} un</td><td>${p.preco} MT</td><td><button onclick="apagarProd(${p.id})">Apagar</button></td></tr>`).join("") || "<tr><td colspan=6>Sem produtos</td></tr>";
}

async function apagarProd(id) {
  if (!confirm("Apagar produto?")) return;
  let prod = produtos.find((p) => p.id == id);
  if (typeof marcarComoApagado === "function") {
    marcarComoApagado(id);
    if (prod) marcarComoApagado(prod.nome);
  }
  produtos = produtos.filter((p) => p.id != id);
  localStorage.setItem("produtos", JSON.stringify(produtos));
  renderTabelaProd();
  renderProdutos();
  renderStock();
  try {
    if (typeof supabaseDelete === "function") {
      supabaseDelete("produtos", "id", id).then(() => {
        if (prod) supabaseDelete("produtos", "nome", prod.nome);
      });
    }
  } catch(e) {}
}

function renderStock() {
  let valor = produtos.reduce((s, p) => s + p.custo * p.stock, 0);
  let potencial = produtos.reduce((s, p) => s + p.preco * p.stock, 0);
  let baixo = produtos.filter((p) => p.stock < 10).length;
  let el = (id, v) => { let e = document.getElementById(id); if (e) e.innerText = v; };
  el("s1", produtos.length);
  el("s2", valor.toLocaleString() + " MT");
  el("s3", baixo);
  el("s4", potencial.toLocaleString() + " MT");
  let ts = document.getElementById("tabelaStock");
  if (ts) {
    ts.innerHTML = produtos.map((p) => `<tr><td>${p.nome}</td><td>${p.cat}</td><td>${p.validade}</td><td>${p.stock}</td><td>${p.preco} MT</td><td>${p.stock == 0 ? "ESGOTADO" : p.stock < 10 ? "BAIXO STOCK" : "NORMAL"}</td></tr>`).join("") || "<tr><td colspan=6>Sem stock</td></tr>";
  }
}

function renderLotes() {
  let el = document.getElementById("tabelaLotes");
  if (!el) return;
  el.innerHTML = lotes.map((l) => `<tr><td>${l.produto}</td><td>${l.lote}</td><td>${l.fornecedor}</td><td>${l.qtd}</td><td>${l.custo} MT</td><td>${l.validade}</td><td>${new Date(l.validade) < new Date() ? "EXPIRADO" : new Date(l.validade) - new Date() < 1000 * 60 * 60 * 24 * 30 ? "PROXIMO EXPIRAR" : "VALIDO"}</td></tr>`).join("") || "<tr><td colspan=7>Sem lotes</td></tr>";
}

function abrirAddLote() {
  let p = prompt("Nome do produto:");
  if (!p) return;
  let q = +prompt("Quantidade:");
  let f = prompt("Fornecedor:");
  let v = prompt("Validade (AAAA-MM-DD):");
  lotes.push({ produto: p, lote: "LOT-" + (lotes.length + 1).toString().padStart(3, "0"), fornecedor: f || "---", qtd: q || 0, custo: 0, validade: v || "2027-01-01" });
  save();
  renderLotes();
  alert("Lote adicionado!");
}

async function ligarScanner() {
  try {
    streamScanner = await navigator.mediaDevices.getUserMedia({ video: true });
    document.getElementById("videoScanner").srcObject = streamScanner;
    document.getElementById("videoScanner").play();
    document.getElementById("resultadoScanner").innerText = "Camera ligada! Aponta para o codigo.";
  } catch (e) { alert("Permite a camera no browser!"); }
}
function desligarScanner() { if (streamScanner) streamScanner.getTracks().forEach((t) => t.stop()); }
function buscarPorCodigo() {
  let cod = document.getElementById("codigoManual").value;
  let p = produtos.find((x) => x.nome.toLowerCase().includes(cod.toLowerCase())) || produtos[0];
  if (p) { addCarrinho(p.id); document.getElementById("resultadoScanner").innerText = "Produto encontrado: " + p.nome; mostrar("caixa"); }
  else { document.getElementById("resultadoScanner").innerText = "Produto nao encontrado"; }
}

function abrirAddFunc() {
  if (!user || !user.cargo.toLowerCase().includes("administrador")) { alert("So o Administrador pode criar contas!"); return; }
  document.getElementById("fNome").value = "";
  document.getElementById("fEmail").value = "";
  document.getElementById("fTel").value = "";
  document.getElementById("fCargo").value = "";
  document.getElementById("fSenha").value = "";
  document.getElementById("fFoto").value = "";
  let ff = document.getElementById("fFotoFile");
  if (ff) ff.value = "";
  document.getElementById("modalFunc").style.display = "flex";
}

// CORRIGIDO - Agora o funcionario vai para o Supabase e o celular dele consegue entrar
function salvarFunc() {
  if (!user || !user.cargo.toLowerCase().includes("administrador")) { alert("So o Administrador pode criar contas!"); return; }
  let nome = document.getElementById("fNome").value.trim();
  let email = document.getElementById("fEmail").value.trim();
  let tel = limparTel(document.getElementById("fTel").value);
  let cargo = document.getElementById("fCargo").value || "Operador de Caixa";
  let foto = document.getElementById("fFoto").value || "";
  let senhaNova = document.getElementById("fSenha").value;
  if (!nome || !email || !tel) { alert("Preenche Nome, Email e Numero!"); return; }
  if (!senhaNova) { alert("Preenche a Senha!"); return; }
  // Evita duplicar se já existe este numero
  if (funcs.find(x => limparTel(x.tel) == tel)) { alert("Ja existe uma conta com este numero!"); return; }
  let novoFunc = { nome: nome, email: email, cargo: cargo, tel: tel, senha: senhaNova, foto: foto, status: "Ativo" };
  funcs.push(novoFunc);
  if (typeof supabaseInsert !== "undefined") supabaseInsert("funcs", novoFunc);
  addHistorico("Conta", "Criou conta para " + nome);
  save();
  fechar("modalFunc");
  renderFunc();
  alert("Conta criada!");
}

function renderFunc() {
  let el = document.getElementById("listaFunc");
  if (!el) return;
  el.innerHTML = funcs.map((f, i) => {
    let demitido = f.status == "Demitido";
    return `<div class="card" style="text-align:center;${demitido ? "opacity:0.6;border:2px solid red" : ""}"><img src="${f.foto || ""}" style="width:80px;height:80px;border-radius:50%;object-fit:cover;background:#eee"><h4>${f.nome} ${demitido ? '<span style="color:red">(DEMITIDO)</span>' : ""}</h4><p>${f.cargo}</p><p>${f.email || ""}</p>${demitido ? `<p style="color:red">Motivo: ${f.motivoDemissao || ""}<br>Data: ${f.dataDemissao || ""}</p>` : ""}<button class="btn-azul" onclick="abrirEditFunc(${i})">Editar</button> ${demitido ? `<button onclick="reativarFuncionario(${i})" style="background:green;color:#fff;border:0;padding:11px 18px;border-radius:10px;font-weight:bold">Reativar</button>` : `<button onclick="demitirFuncionario(${i})" style="background:#dc2626;color:#fff;border:0;padding:11px 18px;border-radius:10px;font-weight:bold">Demitir</button>`} <button onclick="apagarFunc(${i})">Apagar</button></div>`;
  }).join("");
}

// NOVO - Apagar funcionario também apaga na nuvem
async function apagarFunc(i) {
  if (!confirm("Apagar este funcionario?")) return;
  let f = funcs[i];
  funcs.splice(i, 1);
  save();
  renderFunc();
  try {
    if (typeof supabaseDelete === "function" && f) {
      await supabaseDelete("funcs", "tel", f.tel);
    }
  } catch(e) {}
}

function renderRel() {
  let hoje = vendas.reduce((s, v) => s + v.total, 0);
  let lucro = vendas.reduce((s, v) => s + v.total * 0.24, 0);
  let custo = hoje * 0.65;
  let iva = hoje * 0.16;
  let el = (id, v) => { let e = document.getElementById(id); if (e) e.innerText = v; };
  el("r1", hoje.toLocaleString() + " MT");
  el("r2", vendas.length);
  el("r3", Math.round(lucro).toLocaleString() + " MT");
  el("r4", Math.round(iva).toLocaleString() + " MT");
  el("dre-receita", hoje.toLocaleString() + " MT");
  el("dre-custo", Math.round(custo).toLocaleString() + " MT");
  el("dre-iva", Math.round(iva).toLocaleString() + " MT");
  el("dre-lucro", Math.round(lucro).toLocaleString() + " MT");
  el("dre-anterior", Math.round(hoje * 0.85).toLocaleString() + " MT");
  let porVendedor = {};
  vendas.forEach(v => { let n = v.vendedor || v.quem || "Administrador"; if (!porVendedor[n]) porVendedor[n] = { qtd: 0, total: 0 }; porVendedor[n].qtd++; porVendedor[n].total += v.total; });
  let pv = document.getElementById("vendasPorVendedor");
  if (pv) pv.innerHTML = Object.keys(porVendedor).length ? Object.keys(porVendedor).map(n => `<div class="flex-between" style="padding:8px 0;border-bottom:1px solid #eee"><span><b>${n}</b> - ${porVendedor[n].qtd} vendas</span><b>${porVendedor[n].total.toLocaleString()} MT</b></div>`).join("") : "<p>Sem vendas ainda</p>";
  let tv = document.getElementById("tabelaVendas");
  if (tv) {
    tv.innerHTML = vendas.map((v) => `<tr><td>${v.data}</td><td><b>${v.vendedor || v.quem || "Administrador"}</b></td><td>${v.itens} - ${v.detalhe_itens || ""}</td><td>${v.metodo}</td><td>${v.total} MT</td></tr>`).join("") || "<tr><td colspan=5>Sem vendas ainda</td></tr>";
  }
}

function exportarExcel() {
  let csv = "Data,Vendedor,Itens,Metodo,Total\n" + vendas.map((v) => `"${v.data}","${v.vendedor || v.quem || "Administrador"}","${v.itens} - ${v.detalhe_itens || ""}","${v.metodo}",${v.total}`).join("\n");
  let a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "relatorio_vendas.csv";
  a.click();
}

function fechar(id) { document.getElementById(id).style.display = "none"; }

function abrirPerfil() {
  if (!user) return;
  document.getElementById("perfilFotoPreview").src = user.foto || "";
  document.getElementById("perfilFoto").value = user.foto || "";
  let ff = document.getElementById("perfilFotoFile");
  if (ff) ff.value = "";
  document.getElementById("perfilNome").value = user.nome;
  document.getElementById("perfilEmail").value = user.email || "";
  document.getElementById("perfilTel").value = user.tel;
  document.getElementById("perfilSenha").value = "";
  document.getElementById("perfilCargo").value = user.cargo;
  document.getElementById("modalPerfil").style.display = "flex";
}

function salvarPerfil() {
  let numeroNovo = limparTel(document.getElementById("perfilTel").value);
  let senhaNova = document.getElementById("perfilSenha").value;
  let fotoNova = document.getElementById("perfilFoto").value;
  if (!numeroNovo) { alert("Numero nao pode ficar vazio!"); return; }
  user.nome = document.getElementById("perfilNome").value;
  user.email = document.getElementById("perfilEmail").value;
  user.tel = numeroNovo;
  if (fotoNova) user.foto = fotoNova;
  if (senhaNova) user.senha = senhaNova;
  localStorage.setItem("usuarioNome", user.nome);
  localStorage.setItem("usuarioTel", user.tel);
  localStorage.setItem("sessaoMercearia", JSON.stringify({ nome: user.nome, tel: user.tel, senha: user.senha, cargo: user.cargo }));
  save();
  document.getElementById("nomeSidebar").innerText = user.nome;
  document.getElementById("cargoSidebar").innerText = user.cargo;
  document.getElementById("fotoSidebar").src = user.foto || "";
  fechar("modalPerfil");
  alert("Perfil atualizado!");
}

function abrirEditFunc(i) {
  if (!user || !user.cargo.toLowerCase().includes("administrador")) { alert("So o Administrador pode editar!"); return; }
  editFuncIndex = i;
  let f = funcs[i];
  document.getElementById("eNome").value = f.nome;
  document.getElementById("eEmail").value = f.email || "";
  document.getElementById("eTel").value = f.tel;
  document.getElementById("eSenha").value = f.senha;
  document.getElementById("eCargo").value = f.cargo;
  document.getElementById("eFoto").value = f.foto || "";
  let ef = document.getElementById("eFotoFile");
  if (ef) ef.value = "";
  document.getElementById("modalEditFunc").style.display = "flex";
}

function salvarEditFunc() {
  let f = funcs[editFuncIndex];
  f.nome = document.getElementById("eNome").value;
  f.email = document.getElementById("eEmail").value;
  f.tel = limparTel(document.getElementById("eTel").value);
  f.senha = document.getElementById("eSenha").value;
  f.cargo = document.getElementById("eCargo").value;
  f.foto = document.getElementById("eFoto").value;
  save();
  fechar("modalEditFunc");
  renderFunc();
  alert("Funcionario atualizado!");
}

function demitirFuncionario(i) {
  if (!user || !user.cargo.toLowerCase().includes("administrador")) { alert("So o Administrador pode demitir!"); return; }
  let f = funcs[i];
  if (f.cargo.toLowerCase().includes("administrador")) { alert("Nao podes demitir outro Administrador!"); return; }
  let motivo = prompt("Motivo da demissao de " + f.nome + ":", "Fim de contrato");
  if (motivo === null) return;
  f.status = "Demitido";
  f.motivoDemissao = motivo;
  f.dataDemissao = new Date().toLocaleString("pt-MZ");
  save();
  addHistorico("Demitido", "Demitiu " + f.nome + " - Motivo: " + motivo);
  renderFunc();
  renderHistorico();
  alert(f.nome + " foi demitido.");
}

function reativarFuncionario(i) {
  funcs[i].status = "Ativo";
  delete funcs[i].motivoDemissao;
  save();
  addHistorico("Conta", "Reativou " + funcs[i].nome);
  renderFunc();
  alert("Funcionario reativado!");
}

function renderHistorico() {
  let q = (document.getElementById("pesqHist")?.value || "").toLowerCase();
  let f = document.getElementById("filtroHist")?.value || "";
  let lista = historico.filter((h) => (!f || h.tipo == f) && (h.detalhe.toLowerCase().includes(q) || h.quem.toLowerCase().includes(q)));
  let el = document.getElementById("tabelaHist");
  if (!el) return;
  el.innerHTML = lista.slice(0, 100).map((h) => `<tr><td>${h.data}</td><td>${h.quem}</td><td><b>${h.tipo}</b></td><td>${h.detalhe}</td></tr>`).join("") || "<tr><td colspan=4>Sem historico ainda</td></tr>";
  let demitidos = funcs.filter((x) => x.status == "Demitido").length;
  let el2 = (id, v) => { let e = document.getElementById(id); if (e) e.innerText = v; };
  el2("hist-vendas", historico.filter((h) => h.tipo == "Venda").length);
  el2("hist-valor", historico.filter((h) => h.tipo == "Venda").reduce((s, h) => s + (h.valor || 0), 0).toLocaleString() + " MT");
  el2("hist-demitidos", demitidos);
  el2("hist-ativos", funcs.filter((x) => x.status != "Demitido").length);
  el2("hist-fechos", historico.filter((h) => h.tipo == "Fecho").length);
}

function renderFecho() {
  let total = vendas.reduce((s, v) => s + v.total, 0);
  let dinheiro = vendas.filter((v) => v.metodo == "Dinheiro").reduce((s, v) => s + v.total, 0);
  let mpesa = vendas.filter((v) => v.metodo != "Dinheiro").reduce((s, v) => s + v.total, 0);
  let lucro = Math.round(total * 0.24);
  let iva = Math.round(total * 0.16);
  let el = (id, v) => { let e = document.getElementById(id); if (e) e.innerText = v; };
  el("fecho-total", total.toLocaleString() + " MT");
  el("fecho-dinheiro", dinheiro.toLocaleString() + " MT");
  el("fecho-mpesa", mpesa.toLocaleString() + " MT");
  el("fecho-lucro", lucro.toLocaleString() + " MT");
  el("fecho-qtd", vendas.length);
  el("fecho-data", new Date().toLocaleDateString("pt-MZ"));
  el("fecho-por", user ? user.nome : "-");
  el("fecho-iva", iva.toLocaleString() + " MT");
  el("fecho-entregar", dinheiro.toLocaleString() + " MT");
  let pv = document.getElementById("fechoPorVendedor");
  if (pv) {
    let porV = {};
    vendas.forEach(v => { let n = v.vendedor || v.quem || "Administrador"; porV[n] = (porV[n] || 0) + v.total; });
    pv.innerHTML = Object.keys(porV).map(n => `<div class="flex-between"><span>${n}</span><b>${porV[n].toLocaleString()} MT</b></div>`).join("");
  }
}

function confirmarFechoDia() {
  if (!user || !user.cargo.toLowerCase().includes("administrador")) { alert("So o Administrador pode fechar o dia!"); return; }
  if (!vendas.length) { alert("Sem vendas hoje para fechar!"); return; }
  let total = vendas.reduce((s, v) => s + v.total, 0);
  if (!confirm("Fechar o dia com " + total + " MT?")) return;
  addHistorico("Fecho", "Fecho do dia com " + total + " MT - " + vendas.length + " vendas", total);
  let fechos = JSON.parse(localStorage.getItem("fechos")) || [];
  fechos.push({ data: new Date().toLocaleString("pt-MZ"), total: total, qtd: vendas.length, por: user.nome });
  localStorage.setItem("fechos", JSON.stringify(fechos));
  vendas = [];
  save();
  renderTudo();
  renderFecho();
  renderHistorico();
  alert("Dia fechado!");
}

function imprimirFecho() { renderFecho(); window.print(); }

function imprimirRecibo(itens, total, metodo, troco) {
  let itensHtml = itens.map((c) => `<div style="display:flex;justify-content:space-between"><span>${c.qtd}x ${c.nome}</span><span>${c.preco * c.qtd} MT</span></div>`).join("");
  let recibo = `<div style="font-family:Arial;width:300px;margin:auto;text-align:center;border:1px solid #000;padding:16px"><h2>MERCEARIA</h2><p>Matola - Mocambique<br>Tel: +258 84 000 0000<br>NIF: 123456789</p><hr><p>RECIBO DE VENDA<br>Data: ${new Date().toLocaleString("pt-MZ")}<br>Atendido por: ${user ? user.nome : "-"}</p><hr><div style="text-align:left">${itensHtml}</div><hr><div style="display:flex;justify-content:space-between"><b>TOTAL</b><b>${total} MT</b></div><div style="display:flex;justify-content:space-between"><span>Pagamento:</span><span>${metodo}</span></div><div style="display:flex;justify-content:space-between"><span>Troco:</span><span>${troco} MT</span></div><hr><p>Obrigado pela preferencia!<br>Volte sempre!</p></div>`;
  let w = window.open("", "_blank");
  w.document.write(recibo);
  w.document.close();
  w.print();
}

function apagarHistorico() {
  if (!user || !user.cargo.toLowerCase().includes("administrador")) { alert("So o Administrador pode apagar!"); return; }
  let senha = prompt("Para APAGAR TODA A HISTORIA, digita a tua senha:");
  if (senha !== user.senha) { alert("Senha errada!"); return; }
  let confirmar = prompt("Escreve APAGAR para confirmar:");
  if (confirmar !== "APAGAR") { alert("Cancelado."); return; }
  historico = [];
  vendas = [];
  pedidos = [];
  localStorage.removeItem("historico");
  localStorage.removeItem("vendas");
  localStorage.removeItem("pedidos");
  localStorage.removeItem("fechos");
  save();
  renderTudo();
  renderHistorico();
  renderFecho();
  addHistorico("Sistema", "Administrador APAGOU toda a historia");
  alert("Historia apagada!");
}

function mudarTema(tema) {
  document.body.setAttribute("data-tema", tema);
  localStorage.setItem("temaMercearia", tema);
  let nomes = { azul: "Azul", verde: "Verde", roxo: "Roxo", laranja: "Laranja", preto: "Preto", branco: "Branco" };
  let el = document.getElementById("temaAtual");
  if (el) el.innerText = "Tema atual: " + (nomes[tema] || tema);
  let sel = document.getElementById("seletorTema");
  if (sel) sel.value = tema;
}

(function () {
  let salvo = localStorage.getItem("temaMercearia") || "azul";
  document.body.setAttribute("data-tema", salvo);
  let sel = document.getElementById("seletorTema");
  if (sel) sel.value = salvo;
  let el = document.getElementById("temaAtual");
  if (el) el.innerText = "Tema atual: " + salvo;
})();

function exportarBackup() {
  let dados = { produtos: produtos, funcs: funcs, vendas: vendas, lotes: lotes, historico: historico, pedidos: pedidos, saidas: saidas };
  let a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(dados)], { type: "application/json" }));
  a.download = "mercearia-backup.json";
  a.click();
  alert("Backup baixado! Envia este ficheiro para o celular.");
}

function importarBackup(event) {
  let file = event.target.files[0];
  if (!file) return;
  let reader = new FileReader();
  reader.onload = function (e) {
    try {
      let d = JSON.parse(e.target.result);
      if (d.produtos) produtos = d.produtos;
      if (d.funcs) funcs = d.funcs;
      if (d.vendas) vendas = d.vendas;
      if (d.lotes) lotes = d.lotes;
      if (d.historico) historico = d.historico;
      if (d.pedidos) pedidos = d.pedidos;
      if (d.saidas) saidas = d.saidas;
      save();
      renderTudo();
      renderDashboardFoto();
      renderFecho();
      renderHistorico();
      alert("Backup importado! Agora o celular tem os mesmos produtos do laptop.");
    } catch (err) { alert("Ficheiro invalido!"); }
  };
  reader.readAsText(file);
  event.target.value = "";
}

let temSessao = restaurarSessao();
if (temSessao) {
  renderTudo();
  renderDashboardFoto();
  renderFecho();
  renderHistorico();
  renderLotes();
} else {
  renderDashboardFoto();
  renderProdutos();
}

function addSaida() {
  let desc = prompt("O que gastaste? Ex: Carne, Carvao, Transporte");
  if (!desc) return;
  let valor = +prompt("Valor da saida em MT:");
  if (!valor) return;
  let cat = prompt("Categoria: Stock / Transporte / Salario / Outro") || "Outro";
  const novaSaida = { data: new Date().toLocaleString("pt-MZ"), descricao: desc, categoria: cat, valor: valor, quem: user ? user.nome : "Sistema" };
  saidas.push(novaSaida);
  if (typeof supabaseInsert !== "undefined") supabaseInsert("saidas", novaSaida);
  addHistorico("Saida", desc + " - " + valor + " MT", -valor);
  save();
  renderFinanceiro();
  alert("Saida registada!");
}

function renderFinanceiro() {
  let totalEntradas = vendas.reduce((s, v) => s + v.total, 0);
  let totalSaidas = saidas.reduce((s, v) => s + v.valor, 0);
  let dinheiro = vendas.filter((v) => v.metodo == "Dinheiro").reduce((s, v) => s + v.total, 0);
  let mpesa = vendas.filter((v) => v.metodo != "Dinheiro").reduce((s, v) => s + v.total, 0);
  let lucroReal = totalEntradas - totalSaidas;
  let el = (id, v) => { let e = document.getElementById(id); if (e) e.innerText = v; };
  el("fin-entradas", totalEntradas.toLocaleString() + " MT");
  el("fin-saidas", totalSaidas.toLocaleString() + " MT");
  el("fin-lucro", lucroReal.toLocaleString() + " MT");
  el("fin-caixa", lucroReal.toLocaleString() + " MT");
  el("fin-dinheiro", dinheiro.toLocaleString() + " MT");
  el("fin-mpesa", mpesa.toLocaleString() + " MT");
  let ts = document.getElementById("tabelaSaidas");
  if (ts) {
    ts.innerHTML = saidas.map((s, i) => `<tr><td>${s.data}</td><td>${s.descricao}</td><td>${s.categoria}</td><td>${s.valor} MT</td><td><button onclick="apagarSaida(${i})">Apagar</button></td></tr>`).join("") || "<tr><td colspan=5>Sem saidas</td></tr>";
  }
}

function apagarSaida(i) {
  if (confirm("Apagar esta saida?")) { saidas.splice(i, 1); save(); renderFinanceiro(); }
}

if (typeof supabaseSync !== "undefined") {
  supabaseSync();
  setInterval(supabaseSync, 10000);
}
