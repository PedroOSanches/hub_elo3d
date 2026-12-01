async function initMinhasImpressoras() {
const app = document.getElementById('app');
const modalFiles = [
    'pages/components/impressora-detalhes-modal.html',
    'pages/components/impressora-form-modal.html',
];

for (const modalFile of modalFiles) {
    const response = await fetch(modalFile);
    if (!response.ok) {
        throw new Error(`Não foi possível carregar o popup: ${modalFile}`);
    }
    app.insertAdjacentHTML('beforeend', await response.text());
}

const ESTADOS = {
    online:   { texto: 'Online',      ponto: 'ponto--disponivel' },
    producao: { texto: 'Em produção', ponto: 'ponto--uso' },
    pausada:  { texto: 'Pausada',     ponto: 'ponto--pausada' },
};

const getEstado = (statusAPI) => {
    if (statusAPI === 'disponivel'){
        return ESTADOS.online
    } else if (statusAPI === 'em_uso'){
        return ESTADOS.producao
    } else {
        return ESTADOS.pausada
    }
}

const carregarFilamentos = async () => {
    try{
        const response = await api_router.get(
            `/filament/get_all`,
        );
        return response.data
    } catch{
        Error('Não foi possível carregar os tipos de filamentos',)
    }
}

const modalDetalhes = document.getElementById('modal-detalhes');
const modalForm = document.getElementById('modal-form');
const form = document.getElementById('form-impressora');

let impressoras = await carregarImpressoras()
const filamentos = await carregarFilamentos()

const carregarProjetosParceiro = async () => {
    try {
        const response = await api_router.get(`/projects/get_all`);
        return Array.isArray(response.data) ? response.data : [];
    } catch (err) {
        if (err.response?.status !== 404) console.error(err);
        return [];
    }
};

const statusDoProjeto = (projeto) => {
    const entradas = Object.entries(projeto.order_status || {});
    if (!entradas.length) return 'waiting_for_partner';
    return entradas.reduce((a, b) =>
        Date.parse(b[1]) > Date.parse(a[1]) ? b : a
    )[0];
};

const projetos = await carregarProjetosParceiro();

const projetoAtualDaImpressora = (impressoraId) =>
    projetos.find(
        (p) =>
            String(p.printer_id) === String(impressoraId) &&
            ['received', 'in_progress'].includes(statusDoProjeto(p))
    );

const populaFilamentos = async (filamentos) => {
    try{
        let filamentosAceitos = document.getElementById('filamentos_aceitos')
        filamentosAceitos.innerHTML = ""
        filamentosAceitos.innerHTML = filamentos.map((filamento) => {
        return `
        <label class="check">
        <input 
            type="checkbox" 
            name="filamentos" 
            value="${filamento.filament_id}"
            data-tipo="${filamento.tipo}"/>
        <span>${filamento.tipo}</span>
        </label>
        `
        }).join("");
    } catch (err){
        Error('Erro ao carregar filamentos', err)
        throw err
    }
}

const popularImpressoras = async (impressoras) => {
    
    let impressorasTable = document.getElementById('impressoras-table')
    impressorasTable.innerHTML = ""
    
    if(impressoras.length == 0){
        impressorasTable.innerHTML = `
        <tr>
            <td colspan="5">
                Você ainda não possui impressoras cadastradas. 
                Cadastre sua primeira impressora e comece a utilizar o Elo!
            </td>
        </tr>`
        
        atualizarResumoImpressoras()
        return
    }
    
    impressorasTable.innerHTML = impressoras.map((impressora) => {
        let estado = getEstado(impressora.status)
        let date = new Date(impressora.latest_project).toLocaleDateString("pt-BR")
        const projetoAtual = projetoAtualDaImpressora(impressora.id)
        return `
        <tr>
            <td>${impressora.apelido}</td>
            <td>
                <i class="ponto ${estado.ponto}"></i>
                <span class="sr-only">${estado.texto}</span>
            </td>
            <td>${projetoAtual ? projetoAtual.title : '—'}</td>
            <td>
                <button 
                    type="button" 
                    class="seta" 
                    aria-label="Ver detalhes de Prusa i3 MK3S+"
                    data-abrir-detalhes
                    data-id="${impressora.id}"
                    data-nome="${impressora.apelido}" 
                    data-tecnologia="${impressora.tecnologia_impressao}" 
                    data-modelo="${impressora.modelo}"
                    data-estado="${impressora.status}"
                    data-filamentos="${filamentos
                            .filter(f => impressora.filamentos_aceitos.includes(f.filament_id))
                            .map(f => f.tipo)
                            .join(', ')
                        }"
                    data-largura="${impressora.largura}" 
                    data-altura="${impressora.altura}" 
                    data-profundidade="${impressora.profundidade}" 
                    data-filamentos-ids="${impressora.filamentos_aceitos.join(',')}"
                >
                    <svg 
                        viewBox="0 0 12 20" 
                        width="12" 
                        height="20" 
                        aria-hidden="true"
                    >
                    <polyline 
                        points="2,2 10,10 2,18" 
                        fill="none" 
                        stroke="currentColor" 
                        stroke-width="2" 
                        stroke-linecap="round" 
                        stroke-linejoin="round"/></svg>
                </button>
            </td>
        </tr>
        `
    }).join('')
    atualizarResumoImpressoras()
}

const atualizarResumoImpressoras = () => {
    const total = impressoras.length

    const disponiveis = impressoras.filter(
        impressora => impressora.status === 'disponivel'
    ).length
    const uso = impressoras.filter(
        impressora => impressora.status === 'em_uso'
    ).length
    const pausadas = impressoras.filter(
        impressora => impressora.status === 'inativa'
    ).length

    document.getElementById("numero-impressoras-cadastradas").textContent = total
    document.getElementById("card-impressoras-disponiveis").textContent = disponiveis
    document.getElementById("card-impressoras-uso").textContent = uso
    document.getElementById("card-impressoras-pausadas").textContent = pausadas
}

const obterCamposAlterados = (dados) => {
    const campos = {
        apelido: dados.apelido,
        modelo: dados.modelo,
        tecnologia_impressao: dados.tecnologiaImpressao,
        filamentos_aceitos: dados.filamentosAceitos,
        status: dados.status,
        altura: dados.altura,
        largura: dados.largura,
        profundidade: dados.profundidade
    };

    const alterados = {};

    for (const campo in campos) {
        const original = impressoraOriginal[campo];
        const atual = campos[campo];

        let iguais;

        if (campo === 'filamentos_aceitos') {
            const filamentosOriginais = original ?? [];
            const filamentosAtuais = atual ?? [];

            iguais =
                [...filamentosOriginais].sort().join(',') ===
                [...filamentosAtuais].sort().join(',');
        } else {
            iguais = original === atual;
        }

        if (!iguais) {
            alterados[campo] = atual;
        }
    }

    return alterados;
};



popularImpressoras(impressoras)
populaFilamentos(filamentos)


let impressoraAtual = null; 

const mm = (n) => `${n} mm`;

function abrirDetalhes(botao) {
    const d = botao.dataset;
    impressoraAtual = botao;
    const estado = getEstado(d.estado)
    const total = (d.largura * d.altura * d.profundidade) / 1000; 

    document.getElementById('detalhes-titulo').textContent = d.nome;
    document.getElementById('det-tecnologia').textContent  = d.tecnologia;
    document.getElementById('det-modelo').textContent      = d.modelo;
    document.getElementById('det-estado').textContent      = estado.texto;
    document.getElementById('det-ponto').className         = `ponto ${estado.ponto}`;
    document.getElementById('det-filamentos').textContent  = d.filamentos;
    document.getElementById('det-largura').textContent     = mm(d.largura);
    document.getElementById('det-altura').textContent      = mm(d.altura);
    document.getElementById('det-profundidade').textContent = mm(d.profundidade);
    document.getElementById('det-total').textContent       = `${total.toLocaleString('pt-BR')} cm³`;

    modalDetalhes.showModal();
}

const resumoFilamentos = document.getElementById('resumo-filamentos');
const checksFilamentos = form.querySelectorAll('input[name="filamentos"]');

function atualizarResumoFilamentos() {
    const marcados = [...checksFilamentos].filter((c) => c.checked).map((c) => c.dataset.tipo);
    resumoFilamentos.textContent = marcados.length ? marcados.join(', ') : 'Selecione os filamentos';
}
checksFilamentos.forEach((c) => c.addEventListener('change', atualizarResumoFilamentos));

function abrirForm(modo, botao) {
    const editando = modo === 'editar';

    form.reset();
    document.getElementById('dropdown-filamentos').open = false;

    document.getElementById('form-titulo').textContent = editando ? 'Editar impressora' : 'Adicionar impressora';
    document.getElementById('btn-enviar').textContent  = editando ? 'Salvar alterações' : '+ Adicionar impressora';
    form.dataset.modo = modo;

    if (editando) {
        const d = botao.dataset;
        
        impressoraOriginal = {
            apelido: d.nome,
            modelo: d.modelo,
            tecnologia_impressao: d.tecnologia,
            filamentos_aceitos: d.filamentosIds
                ? d.filamentosIds.split(',')
                : [],
            status: d.estado,
            largura: Number(d.largura),
            altura: Number(d.altura),
            profundidade: Number(d.profundidade)
        };

        form.elements.namedItem('nome').value = d.nome;
        form.elements.namedItem('tecnologia').value = d.tecnologia;
        form.elements.namedItem('modelo').value = d.modelo;
        form.elements.namedItem('largura').value = d.largura;
        form.elements.namedItem('altura').value = d.altura;
        form.elements.namedItem('profundidade').value = d.profundidade;

        form.querySelector(`input[name="estado"][value="${d.estado}"]`).checked = true;

        const lista = impressoraOriginal.filamentos_aceitos;

        checksFilamentos.forEach(c => {
            c.checked = lista.includes(c.value);
        });

    } else {
        impressoraOriginal = null;
    }

    atualizarResumoFilamentos();
    modalForm.showModal();
}

document.querySelector('[data-abrir-form="adicionar"]').addEventListener('click', () => abrirForm('adicionar'));

document.getElementById('btn-editar').addEventListener('click', () => {
    modalDetalhes.close();
    abrirForm('editar', impressoraAtual);
});

document.getElementById('btn-excluir').addEventListener('click', async () => {
    if (!impressoraAtual) {
        modalForm.close()
        return
    }

    if(!confirm('Tem certeza que deseja excluir esta impressora?')) return

    const btnExcluir = document.getElementById('btn-excluir')
    const id = impressoraAtual.dataset.id

    btnExcluir.disabled = true
    
    try{
        let response = await deletarImpressora(id)
        const index = impressoras.findIndex(
            impressora => impressora.id === id
        )
        if (index !== -1){
            impressoras.splice(index, 1)
        }
        await popularImpressoras(impressoras)

        modalDetalhes.close()
        impressoraAtual = null
        window.showToast('Impressora excluída com sucesso.')
        
    } catch(err){
        console.error(err)
        window.showToast(
            window.getToastErrorMessage(err, 'Não foi possível excluir a impressora.'),
            'error'
        )
    } finally{
        btnExcluir.disabled = false
    }    
})

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btnEnviar = document.getElementById('btn-enviar')
    btnEnviar.disabled = true
    const dados = {
        apelido: form.nome.value,
        tecnologiaImpressao: form.tecnologia.value,
        modelo: form.modelo.value,
        status: form.estado.value,
        filamentosAceitos: [...checksFilamentos].filter((c) => c.checked).map((c) => c.value),
        largura: Number(form.largura.value),
        altura: Number(form.altura.value),
        profundidade: Number(form.profundidade.value),
    };

    try{
        if (form.dataset.modo === 'adicionar'){
            const novaImpressora = await registrarImpressora(dados)
            impressoras.push(novaImpressora)
            await popularImpressoras(impressoras)
            modalForm.close();
            window.showToast('Impressora cadastrada com sucesso.')
        } else if (form.dataset.modo === 'editar'){
            const id = impressoraAtual.dataset.id;
            const camposAlterados = obterCamposAlterados(dados);
            if (Object.keys(camposAlterados).length === 0) {
                modalForm.close();
                return;
            }
            
            await atualizarImpressora(id, camposAlterados);
            
            const index = impressoras.findIndex(
                impressora => impressora.id === id
            );

            if (index !== -1) {
                impressoras[index] = {
                    ...impressoras[index],
                    ...camposAlterados
                };
            }
            popularImpressoras(impressoras);
            modalForm.close();
            
            impressoraAtual = null;
            impressoraOriginal = null;
            window.showToast('Impressora atualizada com sucesso.')
        }
    } catch (err){
        console.error(err)
        window.showToast(
            window.getToastErrorMessage(err, 'Não foi possível salvar a impressora.'),
            'error'
        )
    } finally{
        btnEnviar.disabled = false
    }
    


});


document.getElementById('impressoras-table').addEventListener('click', (event) => {
    const botao = event.target.closest('[data-abrir-detalhes]');

    if (!botao) return;

    abrirDetalhes(botao);
})

document.querySelectorAll('.modal').forEach(
    (modal) => {
        const btnFechar = modal.querySelector('[data-fechar]')

        if (btnFechar){
            btnFechar.addEventListener('click', () => {
                modal.close()
            })
        }

        modal.addEventListener('click', (event) => {
            if (event.target === modal) modal.close()
        })
    }
)

}

window.initMinhasImpressoras = initMinhasImpressoras;