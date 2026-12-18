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

async function supabaseSync() {
  try {
    const produtosNuvem = await supabaseGet("produtos");
    const vendasNuvem = await supabaseGet("vendas");
    const saidasNuvem = await supabaseGet("saidas");

    if (Array.isArray(produtosNuvem) && produtosNuvem.length > 0) {
      produtos = produtosNuvem;
    }
    if (Array.isArray(vendasNuvem) && vendasNuvem.length > 0) {
      vendas = vendasNuvem;
    }
    if (Array.isArray(saidasNuvem) && saidasNuvem.length > 0) {
      saidas = saidasNuvem;
    }

    localStorage.setItem("produtos", JSON.stringify(produtos));
    localStorage.setItem("vendas", JSON.stringify(vendas));
    localStorage.setItem("saidas", JSON.stringify(saidas));

    renderTudo();
  } catch (e) {
    console.log("Sem internet, a usar dados locais");
  }
}
