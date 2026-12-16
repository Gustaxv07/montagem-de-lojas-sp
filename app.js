(() => {
  const cfg = window.SITE_CONFIG || {
    nomeEmpresa: "SP Montagem de Lojas",
    subtituloMarca: "Instalações Comerciais • Itaquera, SP e Região",
    whatsappNumero: "5511999999999",
    googleSheetsWebAppUrl: "",
    regioesAtendidas: "Itaquera, Zona Leste, Centro de SP, Grande São Paulo e Litoral (Santos e região)",
    horarioAtendimento: "Segunda a Sábado, das 08h às 18h",
  };

  // Aplica branding do config.js
  document.title = `${cfg.nomeEmpresa} — Painéis Canaletados, Ganchos, Balcões e Gôndolas de Vidro`;
  document.querySelectorAll("[data-brand-name]").forEach((el) => (el.textContent = cfg.nomeEmpresa));
  document.querySelectorAll("[data-brand-sub]").forEach((el) => (el.textContent = cfg.subtituloMarca));
  document.querySelectorAll("[data-regioes]").forEach((el) => (el.textContent = cfg.regioesAtendidas));
  document.querySelectorAll("[data-horario]").forEach((el) => (el.textContent = cfg.horarioAtendimento));

  // Ilustrações SVG limpas para cada tipo de produto
  const SVGS = {
    painel: `
      <svg viewBox="0 0 220 120" fill="none">
        <rect x="24" y="14" width="172" height="92" rx="6" fill="#F8FAFC" stroke="#94A3B8" stroke-width="2"/>
        <line x1="30" y1="30" x2="190" y2="30" stroke="#CBD5E1" stroke-width="3"/>
        <line x1="30" y1="46" x2="190" y2="46" stroke="#CBD5E1" stroke-width="3"/>
        <line x1="30" y1="62" x2="190" y2="62" stroke="#CBD5E1" stroke-width="3"/>
        <line x1="30" y1="78" x2="190" y2="78" stroke="#CBD5E1" stroke-width="3"/>
        <line x1="30" y1="94" x2="190" y2="94" stroke="#CBD5E1" stroke-width="3"/>
        <rect x="52" y="34" width="22" height="22" rx="3" fill="#F59E0B"/>
        <rect x="84" y="34" width="22" height="22" rx="3" fill="#F59E0B" opacity="0.8"/>
        <rect x="132" y="64" width="44" height="5" rx="2" fill="#0284C7"/>
      </svg>`,
    gancho: `
      <svg viewBox="0 0 220 120" fill="none">
        <rect x="28" y="18" width="24" height="84" rx="4" fill="#334155"/>
        <path d="M52 38H120C126 38 128 32 132 30" stroke="#F59E0B" stroke-width="5" stroke-linecap="round"/>
        <path d="M52 62H154C160 62 162 56 166 54" stroke="#E2E8F0" stroke-width="5" stroke-linecap="round"/>
        <path d="M52 86H186C192 86 194 80 198 78" stroke="#38BDF8" stroke-width="5" stroke-linecap="round"/>
        <text x="135" y="42" fill="#FDE68A" font-size="11" font-family="Inter" font-weight="700">10 cm</text>
        <text x="169" y="66" fill="#E2E8F0" font-size="11" font-family="Inter" font-weight="700">20 cm</text>
      </svg>`,
    rodinha: `
      <svg viewBox="0 0 220 120" fill="none">
        <rect x="64" y="12" width="92" height="74" rx="5" fill="#F8FAFC" stroke="#F59E0B" stroke-width="2.5"/>
        <line x1="72" y1="28" x2="148" y2="28" stroke="#94A3B8" stroke-width="2.5"/>
        <line x1="72" y1="44" x2="148" y2="44" stroke="#94A3B8" stroke-width="2.5"/>
        <line x1="72" y1="60" x2="148" y2="60" stroke="#94A3B8" stroke-width="2.5"/>
        <line x1="72" y1="74" x2="148" y2="74" stroke="#94A3B8" stroke-width="2.5"/>
        <rect x="52" y="86" width="116" height="10" rx="3" fill="#475569"/>
        <circle cx="70" cy="105" r="8" fill="#F59E0B"/>
        <circle cx="150" cy="105" r="8" fill="#F59E0B"/>
        <circle cx="70" cy="105" r="3" fill="#0F172A"/>
        <circle cx="150" cy="105" r="3" fill="#0F172A"/>
      </svg>`,
    balcao: `
      <svg viewBox="0 0 220 120" fill="none">
        <rect x="24" y="26" width="172" height="72" rx="4" fill="#38BDF8" fill-opacity="0.2" stroke="#38BDF8" stroke-width="2.5"/>
        <line x1="81" y1="26" x2="81" y2="98" stroke="#38BDF8" stroke-width="2"/>
        <line x1="139" y1="26" x2="139" y2="98" stroke="#38BDF8" stroke-width="2"/>
        <line x1="24" y1="62" x2="196" y2="62" stroke="#38BDF8" stroke-width="2"/>
        <g fill="#F8FAFC">
          <rect x="21" y="23" width="6" height="6" rx="1"/>
          <rect x="78" y="23" width="6" height="6" rx="1"/>
          <rect x="136" y="23" width="6" height="6" rx="1"/>
          <rect x="193" y="23" width="6" height="6" rx="1"/>
          <rect x="21" y="95" width="6" height="6" rx="1"/>
          <rect x="78" y="95" width="6" height="6" rx="1"/>
          <rect x="136" y="95" width="6" height="6" rx="1"/>
          <rect x="193" y="95" width="6" height="6" rx="1"/>
        </g>
      </svg>`,
    gondola: `
      <svg viewBox="0 0 220 120" fill="none">
        <rect x="52" y="16" width="116" height="24" rx="3" fill="#38BDF8" fill-opacity="0.24" stroke="#7DD3FC" stroke-width="2"/>
        <rect x="38" y="42" width="144" height="26" rx="3" fill="#38BDF8" fill-opacity="0.2" stroke="#38BDF8" stroke-width="2"/>
        <rect x="24" y="70" width="172" height="28" rx="3" fill="#38BDF8" fill-opacity="0.16" stroke="#0EA5E9" stroke-width="2"/>
        <line x1="110" y1="16" x2="110" y2="98" stroke="#7DD3FC" stroke-width="1.8"/>
        <circle cx="44" cy="106" r="6" fill="#F59E0B"/>
        <circle cx="176" cy="106" r="6" fill="#F59E0B"/>
      </svg>`,
    prateleira: `
      <svg viewBox="0 0 220 120" fill="none">
        <rect x="26" y="18" width="12" height="86" rx="3" fill="#64748B"/>
        <rect x="182" y="18" width="12" height="86" rx="3" fill="#64748B"/>
        <rect x="38" y="38" width="144" height="8" rx="2" fill="#38BDF8"/>
        <rect x="38" y="74" width="144" height="8" rx="2" fill="#38BDF8"/>
        <path d="M38 46L54 58V46H38Z" fill="#F59E0B"/>
        <path d="M182 46L166 58V46H182Z" fill="#F59E0B"/>
        <path d="M38 82L54 94V82H38Z" fill="#F59E0B"/>
        <path d="M182 82L166 94V82H182Z" fill="#F59E0B"/>
      </svg>`,
  };

  // Catálogo real do nicho de montagem de lojas
  const PRODUCTS = [
    {
      id: "painel-canaletado",
      category: "paineis",
      tag: "Mais Pedido",
      name: "Painel Canaletado MDF 18mm",
      desc: "Chapa profissional resistente para paredes de loja. Aceita ganchos, prateleiras, araras e cestos.",
      svg: SVGS.painel,
      option1Label: "Medida da Placa",
      option1: [
        "1,22m x 0,61m (Placa Modular)",
        "1,20m x 1,20m (Quadrado)",
        "2,75m x 1,83m (Chapa Inteira)",
        "Sob medida (informar nas obs.)",
      ],
      option2Label: "Cor e Trilho",
      option2: [
        "Branco + Trilho PVC",
        "Branco + Trilho Alumínio (Reforçado)",
        "Preto + Trilho PVC",
        "Preto + Trilho Alumínio (Reforçado)",
        "Amadeirado + Trilho Alumínio",
      ],
      defaultQty: 4,
    },
    {
      id: "ganchos-canaletado",
      category: "ganchos",
      tag: "Tamanhos 5 a 30cm",
      name: "Ganchos para Painel Canaletado",
      desc: "Ganchos reforçados em aço com excelente encaixe para blister, acessórios, capinhas, roupas e ferramentas.",
      svg: SVGS.gancho,
      option1Label: "Tamanho do Gancho",
      option1: [
        "5 cm (bijuterias/miudezas)",
        "10 cm (capinhas/blisters)",
        "15 cm (uso geral - mais vendido)",
        "20 cm (produtos médios)",
        "25 cm (itens profundos)",
        "30 cm (bolsas/ferramentas)",
      ],
      option2Label: "Acabamento",
      option2: ["Zincado", "Cromado", "Pintura Branca", "Pintura Preta"],
      defaultQty: 50,
    },
    {
      id: "expositor-rodinhas-1face",
      category: "rodinhas",
      tag: "Com Rodízios",
      name: "Expositor Canaletado com Base e Rodinhas",
      desc: "Expositor móvel super prático para reorganizar a loja e facilitar a limpeza. Opção de rodinhas com trava.",
      svg: SVGS.rodinha,
      option1Label: "Modelo e Altura",
      option1: [
        "1 Face (0,90m larg. x 1,60m alt.)",
        "Dupla Face / Ilha (0,90m x 1,60m)",
        "Torre 4 Faces (0,45x0,45m x 1,70m)",
        "Base Avulsa com Rodinhas (Sob medida)",
      ],
      option2Label: "Cor e Rodízio",
      option2: [
        "Branco + Rodízios com Trava",
        "Preto + Rodízios com Trava",
        "Amadeirado + Rodízios com Trava",
      ],
      defaultQty: 2,
    },
    {
      id: "balcao-vidro-modulado",
      category: "vidro",
      tag: "Vidro Temperado 4mm",
      name: "Balcão de Vidro Modulado (Vitrine / Caixa)",
      desc: "Montado em vidro temperado 4mm lapidado com conectivos ABS. Alta visibilidade, fácil limpeza e modular.",
      svg: SVGS.balcao,
      option1Label: "Tamanho e Formato",
      option1: [
        "Balcão Caixa Compacto (0,80m x 1,00m)",
        "Balcão Reto Médio (1,20m x 1,00m)",
        "Balcão Vitrine Grande (1,60m a 2,00m)",
        "Balcão em 'L' (2,00m x 1,00m)",
      ],
      option2Label: "Conectivos e Base",
      option2: [
        "Conectivos Pretos (Base Fixa)",
        "Conectivos Pretos + Rodinhas",
        "Conectivos Brancos (Base Fixa)",
        "Conectivos Brancos + Rodinhas",
      ],
      defaultQty: 1,
    },
    {
      id: "gondola-vidro-central",
      category: "vidro",
      tag: "Exposição 360°",
      name: "Gôndola de Vidro Central / Pirâmide",
      desc: "Ideal para o centro da loja com casulos 30×30 ou 30×40 cm, valorizando produtos por todos os lados.",
      svg: SVGS.gondola,
      option1Label: "Formato da Gôndola",
      option1: [
        "Central 1,00m x 1,00m (Casulos 30x30)",
        "Central 1,20m x 1,10m (Casulos 30x40)",
        "Pirâmide 3 Andares (Centro de Loja)",
        "Estante Parede de Vidro (1,80m alt.)",
      ],
      option2Label: "Base",
      option2: [
        "Com Base e Rodinhas",
        "Base Fixa Tradicional",
      ],
      defaultQty: 1,
    },
    {
      id: "prateleiras-vidro-suportes",
      category: "vidro",
      tag: "Kit Completo",
      name: "Prateleiras de Vidro + Suportes / Cremalheiras",
      desc: "Prateleiras em vidro temperado com suportes para painel canaletado ou trilho cremalheira na parede.",
      svg: SVGS.prateleira,
      option1Label: "Medida da Prateleira",
      option1: [
        "60 cm x 25 cm (com suportes)",
        "80 cm x 30 cm (com suportes)",
        "1,00m x 30 cm (com suportes)",
        "1,20m x 30 cm (com suportes)",
      ],
      option2Label: "Tipo de Fixação",
      option2: [
        "Para Painel Canaletado",
        "Com Trilho Cremalheira de Parede",
      ],
      defaultQty: 6,
    },
    {
      id: "acessorios-araras-cestos",
      category: "ganchos",
      tag: "Complementos",
      name: "Araras (RT), Cestos Aramados e Suportes",
      desc: "Acessórios encaixáveis para painel canaletado: RTs para roupas, cestos promocionais, porta-boné e porta-óculos.",
      svg: SVGS.painel,
      option1Label: "Tipo de Acessório",
      option1: [
        "RT / Cabideiro Reto ou Inclinado",
        "Cesto Aramado para Painel",
        "Suporte para Bonés / Calçados",
        "Arara de Chão com Rodinhas",
      ],
      option2Label: "Cor",
      option2: ["Branco", "Preto", "Cromado"],
      defaultQty: 4,
    },
  ];

  // Kits prontos por segmento
  const KITS = [
    {
      badge: "Celulares & Eletrônicos",
      name: "Kit Loja de Capinhas e Acessórios",
      items: [
        { label: "Painel Canaletado 1,22x0,61m (Branco + PVC)", qty: 6 },
        { label: "Ganchos 15 cm Zincados", qty: 100 },
        { label: "Balcão Vitrine de Vidro 1,20m", qty: 1 },
      ],
    },
    {
      badge: "Moda & Vestuário",
      name: "Kit Boutique / Loja de Roupas",
      items: [
        { label: "Painel Canaletado 1,22x0,61m (Branco + Alumínio)", qty: 6 },
        { label: "RTs / Cabideiros para Painel", qty: 10 },
        { label: "Arara de Chão com Rodinhas", qty: 2 },
        { label: "Balcão Caixa Modulado de Vidro 1,00m", qty: 1 },
      ],
    },
    {
      badge: "Bijuterias & Cosméticos",
      name: "Kit Bijuterias e Variedades",
      items: [
        { label: "Expositor Torre 4 Faces com Rodinhas", qty: 2 },
        { label: "Ganchos 10 cm Brancos", qty: 120 },
        { label: "Gôndola Central de Vidro 360°", qty: 1 },
      ],
    },
    {
      badge: "Utilidades & Papelaria",
      name: "Kit Completo Parede + Centro",
      items: [
        { label: "Painel Canaletado Chapa 2,75x1,83m (Alumínio)", qty: 2 },
        { label: "Ganchos 20 cm Reforçados", qty: 80 },
        { label: "Prateleiras de Vidro 1,00m x 30cm", qty: 6 },
        { label: "Balcão em 'L' de Vidro Modulado", qty: 1 },
      ],
    },
  ];

  // Estado do carrinho de orçamento
  let cart = [];
  let activeCategory = "todos";
  let lastSummaryText = "";

  const catalogGrid = document.getElementById("catalogGrid");
  const kitsGrid = document.getElementById("kitsGrid");
  const cartCount = document.getElementById("cartCount");
  const drawerSubtitle = document.getElementById("drawerSubtitle");
  const inlineCartList = document.getElementById("inlineCartList");
  const drawerCartList = document.getElementById("drawerCartList");
  const cartDrawer = document.getElementById("cartDrawer");
  const cartBackdrop = document.getElementById("cartBackdrop");
  const toastEl = document.getElementById("toast");

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  function addToCart(name, details, qty) {
    const safeQty = Math.max(1, parseInt(qty, 10) || 1);
    const key = `${name}||${details}`;
    const existing = cart.find((item) => item.key === key);
    if (existing) {
      existing.qty += safeQty;
    } else {
      cart.push({ key, name, details, qty: safeQty });
    }
    renderCart();
    showToast(`Adicionado: ${safeQty}x ${name}`);
  }

  function updateCartQty(key, delta) {
    const idx = cart.findIndex((item) => item.key === key);
    if (idx === -1) return;
    cart[idx].qty += delta;
    if (cart[idx].qty <= 0) {
      cart.splice(idx, 1);
    }
    renderCart();
  }

  function removeFromCart(key) {
    cart = cart.filter((item) => item.key !== key);
    renderCart();
  }

  function renderCatalog() {
    const filtered =
      activeCategory === "todos"
        ? PRODUCTS
        : PRODUCTS.filter((p) => p.category === activeCategory);

    catalogGrid.innerHTML = filtered
      .map(
        (p) => `
      <article class="product-card" data-product-id="${p.id}">
        <div class="product-art">
          <span class="product-tag">${p.tag}</span>
          ${p.svg}
        </div>
        <div class="product-body">
          <h3>${p.name}</h3>
          <p class="product-desc">${p.desc}</p>
          <div class="product-controls">
            <div class="mini-field">
              <label for="${p.id}-opt1">${p.option1Label}</label>
              <select id="${p.id}-opt1">
                ${p.option1.map((opt) => `<option value="${opt}">${opt}</option>`).join("")}
              </select>
            </div>
            <div class="mini-field">
              <label for="${p.id}-opt2">${p.option2Label}</label>
              <select id="${p.id}-opt2">
                ${p.option2.map((opt) => `<option value="${opt}">${opt}</option>`).join("")}
              </select>
            </div>
            <div class="card-action-row">
              <div class="qty-box">
                <button type="button" class="qty-dec" aria-label="Diminuir quantidade">−</button>
                <input type="number" min="1" value="${p.defaultQty}" class="qty-input" aria-label="Quantidade" />
                <button type="button" class="qty-inc" aria-label="Aumentar quantidade">+</button>
              </div>
              <button type="button" class="btn btn-primary add-btn">Adicionar</button>
            </div>
          </div>
        </div>
      </article>`
      )
      .join("");

    catalogGrid.querySelectorAll(".product-card").forEach((card) => {
      const product = PRODUCTS.find((p) => p.id === card.dataset.productId);
      const qtyInput = card.querySelector(".qty-input");
      card.querySelector(".qty-dec").addEventListener("click", () => {
        qtyInput.value = Math.max(1, (parseInt(qtyInput.value, 10) || 1) - 1);
      });
      card.querySelector(".qty-inc").addEventListener("click", () => {
        qtyInput.value = (parseInt(qtyInput.value, 10) || 1) + 1;
      });
      card.querySelector(".add-btn").addEventListener("click", () => {
        const opt1 = card.querySelector(`#${product.id}-opt1`).value;
        const opt2 = card.querySelector(`#${product.id}-opt2`).value;
        addToCart(product.name, `${opt1} • ${opt2}`, qtyInput.value);
      });
    });
  }

  function renderKits() {
    kitsGrid.innerHTML = KITS.map(
      (kit, index) => `
      <article class="kit-card">
        <span class="kit-badge">${kit.badge}</span>
        <h3>${kit.name}</h3>
        <ul class="kit-items">
          ${kit.items.map((it) => `<li><strong>${it.qty}x</strong> ${it.label}</li>`).join("")}
        </ul>
        <button type="button" class="btn btn-outline-dark btn-block" data-kit-index="${index}">
          Adicionar Kit ao Orçamento
        </button>
      </article>`
    ).join("");

    kitsGrid.querySelectorAll("[data-kit-index]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const kit = KITS[Number(btn.dataset.kitIndex)];
        kit.items.forEach((it) => addToCart(it.label, `Parte do ${kit.name}`, it.qty));
        showToast(`${kit.name} adicionado ao orçamento!`);
        document.getElementById("orcamento").scrollIntoView({ behavior: "smooth" });
      });
    });
  }

  function renderCartMarkup(isLight) {
    if (cart.length === 0) {
      return `<div class="cart-empty">Nenhum item selecionado ainda. Escolha no catálogo acima ou preencha o formulário com as medidas da sua loja.</div>`;
    }
    return cart
      .map(
        (item) => `
      <div class="cart-item-row ${isLight ? "light" : ""}">
        <div class="cart-item-info">
          <strong>${item.qty}x ${item.name}</strong>
          <span>${item.details}</span>
        </div>
        <div class="cart-item-actions">
          <button type="button" class="mini-btn" data-action="dec" data-key="${encodeURIComponent(item.key)}" aria-label="Diminuir">−</button>
          <button type="button" class="mini-btn" data-action="inc" data-key="${encodeURIComponent(item.key)}" aria-label="Aumentar">+</button>
          <button type="button" class="mini-btn remove" data-action="rem" data-key="${encodeURIComponent(item.key)}" aria-label="Remover">×</button>
        </div>
      </div>`
      )
      .join("");
  }

  function bindCartActions(container) {
    container.querySelectorAll("[data-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = decodeURIComponent(btn.dataset.key);
        const action = btn.dataset.action;
        if (action === "dec") updateCartQty(key, -1);
        if (action === "inc") updateCartQty(key, 1);
        if (action === "rem") removeFromCart(key);
      });
    });
  }

  function renderCart() {
    const totalLines = cart.length;
    const totalUnits = cart.reduce((acc, it) => acc + it.qty, 0);
    cartCount.textContent = String(totalLines);
    drawerSubtitle.textContent =
      totalLines === 0
        ? "0 itens selecionados"
        : `${totalLines} ${totalLines === 1 ? "item" : "itens"} (${totalUnits} unid. no total)`;

    inlineCartList.innerHTML = renderCartMarkup(false);
    drawerCartList.innerHTML = renderCartMarkup(true);
    bindCartActions(inlineCartList);
    bindCartActions(drawerCartList);
  }

  // Tabs de categoria
  document.getElementById("categoryTabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn");
    if (!btn) return;
    activeCategory = btn.dataset.category;
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderCatalog();
  });

  // Gaveta lateral
  function openDrawer() {
    cartDrawer.hidden = false;
    cartBackdrop.hidden = false;
  }

  function closeDrawer() {
    cartDrawer.hidden = true;
    cartBackdrop.hidden = true;
  }

  document.getElementById("openCartBtn").addEventListener("click", openDrawer);
  document.getElementById("closeCartBtn").addEventListener("click", closeDrawer);
  cartBackdrop.addEventListener("click", closeDrawer);
  document.getElementById("goToQuoteBtn").addEventListener("click", () => {
    closeDrawer();
    document.getElementById("orcamento").scrollIntoView({ behavior: "smooth" });
  });

  // Formatação de texto para Planilha e WhatsApp
  function buildItemsPlainText() {
    if (cart.length === 0) return "Orçamento sob medida (sem itens pré-selecionados no catálogo)";
    return cart.map((it) => `${it.qty}x ${it.name} (${it.details})`).join(" | ");
  }

  function buildWhatsappMessage(payload) {
    const itemsLines =
      cart.length === 0
        ? "• A definir conforme medidas da loja"
        : cart.map((it) => `• *${it.qty}x* ${it.name} — ${it.details}`).join("\n");

    return [
      `Olá! Gostaria de um orçamento com a *${cfg.nomeEmpresa}* 👇`,
      "",
      `👤 *Cliente:* ${payload.nome}`,
      `📱 *WhatsApp:* ${payload.whatsapp}`,
      `📍 *Cidade/Bairro:* ${payload.cidade}`,
      `🏪 *Tipo de Loja:* ${payload.segmento}`,
      `🔧 *Serviço:* ${payload.tipoServico}`,
      "",
      `📦 *Itens selecionados:*`,
      itemsLines,
      payload.observacoes ? `\n📝 *Medidas / Observações:*\n${payload.observacoes}` : "",
    ]
      .filter(Boolean)
      .join("\n");
  }

  // Envio para Google Sheets (Apps Script) + WhatsApp
  const quoteForm = document.getElementById("quoteForm");
  const formFeedback = document.getElementById("formFeedback");
  const submitQuoteBtn = document.getElementById("submitQuoteBtn");
  const successModal = document.getElementById("successModal");
  const successModalText = document.getElementById("successModalText");
  const modalWhatsappLink = document.getElementById("modalWhatsappLink");

  quoteForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    formFeedback.textContent = "";
    formFeedback.className = "form-feedback";

    const nome = document.getElementById("nome").value.trim();
    const whatsapp = document.getElementById("whatsapp").value.trim();
    const cidade = document.getElementById("cidade").value.trim();
    const segmento = document.getElementById("segmento").value.trim();
    const tipoServico = document.getElementById("tipoServico").value.trim();
    const observacoes = document.getElementById("observacoes").value.trim();

    if (!nome || !whatsapp || !cidade || !segmento) {
      formFeedback.textContent = "Preencha nome, WhatsApp, cidade/bairro e tipo de loja para continuar.";
      formFeedback.classList.add("error");
      return;
    }

    const payload = {
      nome,
      whatsapp,
      cidade,
      segmento,
      tipoServico,
      itensResumo: buildItemsPlainText(),
      observacoes,
      totalItens: cart.reduce((acc, it) => acc + it.qty, 0),
    };

    const originalLabel = submitQuoteBtn.innerHTML;
    submitQuoteBtn.disabled = true;
    submitQuoteBtn.textContent = "Salvando orçamento...";

    let sentToSheet = false;
    if (cfg.googleSheetsWebAppUrl && cfg.googleSheetsWebAppUrl.startsWith("http")) {
      try {
        await fetch(cfg.googleSheetsWebAppUrl, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload),
        });
        sentToSheet = true;
      } catch (err) {
        console.warn("Erro ao enviar para o Google Sheets:", err);
      }
    }

    // Salva histórico local como backup
    try {
      const saved = JSON.parse(localStorage.getItem("orcamentos_enviados") || "[]");
      saved.push({ ...payload, criadoEm: new Date().toISOString() });
      localStorage.setItem("orcamentos_enviados", JSON.stringify(saved));
    } catch (_) {}

    lastSummaryText = buildWhatsappMessage(payload);
    const cleanPhone = (cfg.whatsappNumero || "").replace(/\D/g, "");
    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(lastSummaryText)}`;

    modalWhatsappLink.href = waUrl;
    successModalText.textContent = sentToSheet
      ? "Seu orçamento foi registrado automaticamente na planilha do Google Sheets! Agora clique abaixo para abrir a conversa pronta no WhatsApp."
      : "Resumo do orçamento gerado com sucesso! Clique abaixo para enviar direto no WhatsApp. (Dica: ative a URL da planilha em config.js para salvar automaticamente no Google Sheets.)";

    successModal.hidden = false;
    formFeedback.textContent = "Orçamento preparado com sucesso!";
    formFeedback.classList.add("success");

    submitQuoteBtn.disabled = false;
    submitQuoteBtn.innerHTML = originalLabel;

    // Tenta abrir o WhatsApp automaticamente em nova aba
    window.open(waUrl, "_blank", "noopener,noreferrer");
  });

  document.getElementById("copySummaryBtn").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(lastSummaryText);
      showToast("Resumo copiado!");
    } catch {
      showToast("Não foi possível copiar automaticamente.");
    }
  });

  document.getElementById("closeModalBtn").addEventListener("click", () => {
    successModal.hidden = true;
  });

  successModal.addEventListener("click", (e) => {
    if (e.target === successModal) successModal.hidden = true;
  });

  // Inicialização
  renderCatalog();
  renderKits();
  renderCart();
})();
