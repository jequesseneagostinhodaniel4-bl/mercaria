const SUPABASE_URL = "COLA_AQUI_O_TEU_SUPABASE_URL";
const SUPABASE_KEY = "COLA_AQUI_A_TUA_SUPABASE_ANON_KEY";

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

    if (produtosNuvem.length > 0) {
      produtos = produtosNuvem;
    }
    if (vendasNuvem.length > 0) {
      vendas = vendasNuvem;
    }
    if (saidasNuvem.length > 0) {
      saidas = saidasNuvem;
    }

    save();
    renderTudo();
  } catch (e) {
    console.log("Sem internet, a usar dados locais");
  }
}
