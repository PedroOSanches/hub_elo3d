function criarCardParceiro(parceiro) {
  const card = document.createElement("lab-card");
  
  // Se o parceiro for uma categoria da página inicial
  if (parceiro.variant === "category") {
    card.setAttribute("variant", "category");
    card.setAttribute("title", parceiro.nome);
    card.setAttribute("icon", parceiro.icone || "ri-flask-line");
    card.setAttribute("placeholder", parceiro.placeholder || "");
    card.setAttribute("description", parceiro.descricao || "");
    card.setAttribute("button-text", parceiro.botaoTexto || "Saiba mais");
    card.setAttribute("href", parceiro.href || "#");
  } else {
    // Layout padrão de laboratório (busca)
    card.setAttribute("title", parceiro.nome);
    card.setAttribute("location", parceiro.cidade);
    card.setAttribute("materials", parceiro.materiais || "—");
    card.setAttribute("css", "style/components/card_rede.css");
    card.setAttribute("href", `/rede?id=${encodeURIComponent(parceiro.id)}`);
  }
  
  return card;
}

function renderizarRede(parceiros) {
  const grid = document.getElementById("rede-cards");
  if (!grid) return;
  
  grid.replaceChildren();

  if (!parceiros.length) {
    const vazio = document.createElement("p");
    vazio.textContent = "Nenhum item encontrado.";
    grid.append(vazio);
    return;
  }

  parceiros.forEach((p) => grid.append(criarCardParceiro(p)));
}



document.addEventListener("DOMContentLoaded", iniciarRede);