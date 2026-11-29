const registrarImpressora = async (dados) => {
    let request = {
        apelido: dados.apelido,
        modelo: dados.modelo,
        tecnologia_impressao: dados.tecnologiaImpressao,
        filamentos_aceitos: dados.filamentosAceitos,
        status: dados.status,
        altura: dados.altura,
        largura: dados.largura,
        profundidade: dados.profundidade
    }
    try{
        const response = await api_router.post(
            `/printer/create`,
            request,
        )
        await api_router.post(
            '/auth/refresh'
        ) 
        return response.data
    } catch (err){
        throw err
    }
}

const carregarImpressoras = async () => {
    try{
        let response = await api_router.get(
            `/printer/list`
        )
        await api_router.post(
            '/auth/refresh'
        )
        return response.data
    } catch (err) {
        console.error(err);
        throw err
    }
}

const resgatarImpressora = async (id) => {
    try{
        let response = await api_router.get(
            `/printer/get/${id}`
        )
        await api_router.post(
            '/auth/refresh'
        )
        return response.data 
    } catch(err){
        console.error(err)
    }
}

const deletarImpressora = async (id) => {
    try{
        let response = await api_router.delete(
            `/printer/delete/${id}`
        )
        await api_router.post(
            '/auth/refresh'
        )
    } catch (err){
        throw err
    }
}

const atualizarImpressora = async (id, dados) => {
    try{
        const response = await api_router.patch(
            `/printer/update/${id}`,
            dados,
        )
        await api_router.post(
            '/auth/refresh'
        )
        return response.data
    } catch (err){
        throw err
    }
}