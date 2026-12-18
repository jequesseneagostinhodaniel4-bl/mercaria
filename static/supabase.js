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

// CORRIGIDO - Agora avisa se o Supabase bloqueou o apagar
async function supabaseDelete(tabela, campo, valor) {
  try {
    let res = await fetch(SUPABASE_URL + "/rest/v1/" + tabela + "?" + campo + "=eq." + encodeURIComponent(valor), {
      method: "DELETE",
      headers: supabaseHeaders,
    });
    if (!res.ok) {
      console.log("Supabase BLOQUEOU apagar", tabela, campo, valor, res.status);
      // Se bloqueou, guarda na lista de apagados para não voltar neste aparelho
      // Mas no outro aparelho vai voltar, tens de libertar no Supabase (passo 2 em baixo)
    }
    return res.ok;
  } catch (e) {
    console.log("Erro ao apagar na nuvem", e);
    return false;
  }
}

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

// FINAL - Já não traz de volta o apagado, e limpa os apagados que ainda estão na lista
async function supabaseSync() {
  try {
    const produtosNuvem = await supabaseGet("produtos");
    const vendasNuvem = await supabaseGet("vendas");
    const saidasNuvem = await supabaseGet("saidas");

    let apagados = getApagados();

    // Limpa já os apagados da lista local, mesmo antes de juntar
    if (produtos && produtos.length > 0) {
      produtos = produtos.filter(p => !apagados.includes(String(p.id)) && !apagados.includes(String(p.nome)));
    }

    if (Array.isArray(produtosNuvem)) {
      // Filtra os apagados da nuvem também
      let filtrados = produtosNuvem.filter(p => !apagados.includes(String(p.id)) && !apagados.includes(String(p.nome)));
      if (!produtos || produtos.length === 0) {
        produtos = filtrados;
      } else {
        let idsLocais = produtos.map(p => String(p.id));
        filtrados.forEach(p => {
          if (!idsLocais.includes(String(p.id))) {
            produtos.push(p);
          }
        });
      }
    }

    if (Array.isArray(vendasNuvem)) {
      if (!vendas || vendas.length === 0) {
        vendas = vendasNuvem;
      } else {
        let chaves = vendas.map(v => (v.data || "") + "-" + (v.total || "") + "-" + (v.vendedor || ""));
        vendasNuvem.forEach(v => {
          let chave = (v.data || "") + "-" + (v.total || "") + "-" + (v.vendedor || "");
          if (!chaves.includes(chave)) vendas.push(v);
        });
      }
    }

    if (Array.isArray(saidasNuvem)) {
      if (!saidas || saidas.length === 0) {
        saidas = saidasNuvem;
      }
    }

    localStorage.setItem("produtos", JSON.stringify(produtos));
    localStorage.setItem("vendas", JSON.stringify(vendas));
    localStorage.setItem("saidas", JSON.stringify(saidas));
    if (typeof renderTudo === "function" && typeof user !== "undefined" && user) renderTudo();
  } catch (e) {
    console.log("Sem internet, a usar dados locais");
  }
}
