const SUPABASE_URL = "https://jelrdyqkxxnzkpmfkovk.supabase.co";
const SUPABASE_KEY = "sb_publishable_3xJwEgbXI_ImI_VMvDnesw_KPMLdXRc";

const supabaseHeaders = {
  apikey: SUPABASE_KEY,
  Authorization: "Bearer " + SUPABASE_KEY,
  "Content-Type": "application/json",
  Prefer: "return=representation",
};

async function supabaseGet(tabela) {
  const res = await fetch(SUPABASE_URL + "/rest/v1/" + tabela + "?select=*", {
    headers: supabaseHeaders,
  });
  return await res.json();
}

async function supabaseInsert(tabela, dados) {
  await fetch(SUPABASE_URL + "/rest/v1/" + tabela, {
    method: "POST",
    headers: supabaseHeaders,
    body: JSON.stringify(dados),
  });
}

// NOVO - Apagar na nuvem, senão o produto volta
async function supabaseDelete(tabela, campo, valor) {
  try {
    await fetch(SUPABASE_URL + "/rest/v1/" + tabela + "?" + campo + "=eq." + encodeURIComponent(valor), {
      method: "DELETE",
      headers: supabaseHeaders,
    });
  } catch (e) {
    console.log("Erro ao apagar na nuvem", e);
  }
}

// NOVO - Guarda a lista do que já foi apagado, para não voltar
function getApagados() {
  try {
    return JSON.parse(localStorage.getItem("apagados") || "[]");
  } catch (e) {
    return [];
  }
}

function marcarComoApagado(id) {
  let apagados = getApagados();
  if (id && !apagados.includes(String(id))) {
    apagados.push(String(id));
    localStorage.setItem("apagados", JSON.stringify(apagados));
  }
}

// CORRIGIDO - Já não cola por cima e já não traz de volta o que apagaste
async function supabaseSync() {
  try {
    const produtosNuvem = await supabaseGet("produtos");
    const vendasNuvem = await supabaseGet("vendas");
    const saidasNuvem = await supabaseGet("saidas");

    let apagados = getApagados();

    // PRODUTOS - Junta, não substitui. E tira os apagados.
    if (Array.isArray(produtosNuvem)) {
      // Se o celular está vazio, usa a nuvem
      if (!produtos || produtos.length === 0) {
        produtos = produtosNuvem.filter(p => !apagados.includes(String(p.id)) && !apagados.includes(String(p.nome)));
      } else {
        // Se já tens produtos no celular, junta os novos da nuvem sem duplicar e sem trazer os apagados
        let idsLocais = produtos.map(p => String(p.id));
        produtosNuvem.forEach(p => {
          if (!idsLocais.includes(String(p.id)) && !apagados.includes(String(p.id)) && !apagados.includes(String(p.nome))) {
            produtos.push(p);
          }
        });
      }
    }

    // VENDAS - Junta também, para não perder quem vendeu
    if (Array.isArray(vendasNuvem)) {
      if (!vendas || vendas.length === 0) {
        vendas = vendasNuvem;
      } else {
        let chaves = vendas.map(v => (v.data || "") + "-" + (v.total || ""));
        vendasNuvem.forEach(v => {
          let chave = (v.data || "") + "-" + (v.total || "");
          if (!chaves.includes(chave)) vendas.push(v);
        });
      }
    }

    // SAIDAS
    if (Array.isArray(saidasNuvem)) {
      if (!saidas || saidas.length === 0) {
        saidas = saidasNuvem;
      }
    }

    localStorage.setItem("produtos", JSON.stringify(produtos));
    localStorage.setItem("vendas", JSON.stringify(vendas));
    localStorage.setItem("saidas", JSON.stringify(saidas));
    if (typeof renderTudo === "function") renderTudo();
  } catch (e) {
    console.log("Sem internet, a usar dados locais");
  }
}
