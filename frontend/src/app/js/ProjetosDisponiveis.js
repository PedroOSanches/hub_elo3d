async function initProjetosDisponiveis() {
    const app = document.getElementById('app');

    document.getElementById('filtros-projetos-disponiveis-style')?.remove();
    const filtrosStyle = document.createElement('link');
    filtrosStyle.id = 'filtros-projetos-disponiveis-style';
    filtrosStyle.rel = 'stylesheet';
    filtrosStyle.href = 'style/components/filtros-projetos-disponiveis.css';
    document.head.appendChild(filtrosStyle);

    const response = await fetch('pages/components/projeto-disponivel-modal.html');

    if (!response.ok) {
        throw new Error('Não foi possível carregar o modal de projeto disponível.');
    }

    app.insertAdjacentHTML('beforeend', await response.text());

    const modal = document.getElementById('modal-projeto');
    if (!modal) {
        throw new Error('O modal de projeto disponível não foi encontrado.');
    }

    const campos = {
        titulo: document.getElementById('modal-titulo'),
        prazo: document.getElementById('modal-prazo'),
        material: document.getElementById('modal-material'),
        processo: document.getElementById('modal-processo'),
        tipo: document.getElementById('modal-tipo'),
        equipamento: document.getElementById('modal-equipamento'),
        arquivoNome: document.getElementById('modal-arquivo-nome'),
        arquivoLink: document.getElementById('modal-arquivo'),
    };

    app.querySelectorAll('[data-abrir-modal]').forEach((botao) => {
        botao.addEventListener('click', () => {
            const d = botao.dataset;

            campos.titulo.textContent = d.titulo;
            campos.prazo.textContent = d.prazo;
            campos.material.textContent = d.material;
            campos.processo.textContent = d.processo;
            campos.tipo.textContent = d.tipo;
            campos.equipamento.textContent = d.equipamento;
            campos.arquivoNome.textContent = d.arquivo;
            campos.arquivoLink.href = d.arquivoUrl || '#';

            modal.showModal();
        });
    });

    modal.querySelector('[data-fechar-modal]').addEventListener('click', () => modal.close());

    modal.addEventListener('click', (event) => {
        if (event.target === modal) modal.close();
    });

    const painel = app.querySelector('.filtros');
    const linhas = [...app.querySelectorAll('.lista_tabela tbody tr')];
    const busca = painel?.querySelector('.busca input');
    const material = painel?.querySelector('#material');
    const aplicar = painel?.querySelector('.filtros_aplicar');
    const limpar = painel?.querySelector('.filtros_limpar');

    if (!painel || !busca || !material || !aplicar || !limpar) return;

    const normalizar = (valor = '') => String(valor)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim()
        .toLocaleLowerCase('pt-BR');

    const grupos = [...painel.querySelectorAll('fieldset.grupo')];
    const buscarGrupo = (titulo) => grupos.find((grupo) =>
        normalizar(grupo.querySelector('legend')?.textContent) === normalizar(titulo)
    );

    const tipos = buscarGrupo('Tipo de dispositivo');
    const tecnologias = buscarGrupo('Tecnologia de impressão');
    const urgencias = buscarGrupo('Urgência');

    const selecionados = (grupo) => grupo
        ? [...grupo.querySelectorAll('label.check')]
            .filter((label) => label.querySelector('input')?.checked)
            .map((label) => normalizar(label.querySelector('span')?.textContent))
        : [];

    const filtrar = () => {
        const texto = normalizar(busca.value);
        const materialSelecionado = normalizar(material.value);
        const tiposSelecionados = selecionados(tipos);
        const tecnologiasSelecionadas = selecionados(tecnologias);
        const urgenciasSelecionadas = selecionados(urgencias);

        linhas.forEach((linha) => {
            const colunas = linha.querySelectorAll('td');
            const botao = linha.querySelector('[data-abrir-modal]');
            if (colunas.length < 4 || !botao) return;

            const projeto = normalizar(colunas[0].textContent);
            const urgencia = normalizar(colunas[1].textContent);
            const filamento = normalizar(colunas[2].textContent);
            const tipo = normalizar(botao.dataset.tipo);
            const tecnologia = normalizar(botao.dataset.processo);
            const pesquisa = normalizar([
                colunas[0].textContent,
                colunas[1].textContent,
                colunas[2].textContent,
                botao.dataset.titulo,
                botao.dataset.tipo,
                botao.dataset.processo,
                botao.dataset.material,
            ].join(' '));

            linha.hidden = !(
                (!texto || pesquisa.includes(texto)) &&
                (!materialSelecionado || filamento === materialSelecionado) &&
                (!tiposSelecionados.length || tiposSelecionados.includes(tipo)) &&
                (!tecnologiasSelecionadas.length || tecnologiasSelecionadas.includes(tecnologia)) &&
                (!urgenciasSelecionadas.length || urgenciasSelecionadas.includes(urgencia))
            );
        });
    };

    aplicar.addEventListener('click', filtrar);

    busca.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            filtrar();
        }
    });

    limpar.addEventListener('click', () => {
        busca.value = '';
        material.value = '';
        painel.querySelectorAll('input[type="checkbox"]').forEach((campo) => {
            campo.checked = false;
        });
        linhas.forEach((linha) => {
            linha.hidden = false;
        });
    });
}

window.initProjetosDisponiveis = initProjetosDisponiveis;
