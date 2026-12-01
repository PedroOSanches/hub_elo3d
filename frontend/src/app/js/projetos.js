const api_router = axios.create({
  baseURL: window.ENV.API_BASE_URL,
  withCredentials: true,
});
// ---------- Projetos ----------

const cadastrarProjeto = async (dados) => {
  const request = {
    title: dados.titulo,
    date_end: dados.dataFim,
    pieces_quantity: dados.quantidadePecas,
    category: dados.categoria,
    description: dados.descricao,
    urgency: dados.urgencia,
    filament_id: dados.filamentoId,
    files: dados.arquivos || [],
    technical_info: dados.informacoesTecnicas,
  };
  try {
    const response = await api_router.post(`/projects/create`, request);
    await api_router.post("/auth/refresh");
    return response.data;
  } catch (err) {
    throw err;
  }
};

const carregarProjetos = async () => {
  try {
    const response = await api_router.get(`/projects/get_all`);
    await api_router.post("/auth/refresh");
    return response.data;
  } catch (err) {
    console.error(err);
    throw err;
  }
};

const carregarProjetosDisponiveis = async () => {
  try {
    const response = await api_router.get(`/projects/available_projects`);
    await api_router.post("/auth/refresh");
    return response.data;
  } catch (err) {
    console.error(err);
    throw err;
  }
};

const resgatarProjeto = async (id) => {
  try {
    const response = await api_router.get(`/projects/get/${id}`);
    await api_router.post("/auth/refresh");
    return response.data;
  } catch (err) {
    console.error(err);
    throw err;
  }
};

const atualizarProjeto = async (id, dados) => {
  const request = {
    title: dados.titulo,
    date_end: dados.dataFim,
    pieces_quantity: dados.quantidadePecas,
    category: dados.categoria,
    description: dados.descricao,
    technical_info: dados.informacoesTecnicas,
    urgency: dados.urgencia,
    printer_id: dados.impressoraId,
    filament_id: dados.filamentoId,
    files: dados.arquivos || [],
    new_status: dados.novoStatus,
  };
  try {
    const response = await api_router.patch(`/projects/update/${id}`, request);
    await api_router.post("/auth/refresh");
    return response.data;
  } catch (err) {
    throw err;
  }
};

const deletarProjeto = async (id) => {
  try {
    const response = await api_router.delete(`/projects/delete/${id}`);
    await api_router.post("/auth/refresh");
    return response.data;
  } catch (err) {
    throw err;
  }
};

const aceitarProjeto = async (id, impressoraId) => {
  try {
    const response = await api_router.patch(`/projects/accept/${id}`, {
      printer_id: impressoraId,
    });
    await api_router.post("/auth/refresh");
    return response.data;
  } catch (err) {
    throw err;
  }
};

const carregarImpressoras = async () => {
  const response = await api_router.get(`/printer/list`);
  await api_router.post("/auth/refresh");
  return response.data;
};

// ---------- Upload de arquivos ----------

const gerarUrlsUpload = async (nomeProjeto, arquivos) => {
  const request = {
    project_name: nomeProjeto,
    files: arquivos.map((arquivo) => ({
      file_name: arquivo.name,
      size: arquivo.size,
      content_type: arquivo.type || "model/stl",
    })),
  };
  try {
    const response = await api_router.post(`/projects/storage/upload`, request);
    await api_router.post("/auth/refresh");
    return response.data;
  } catch (err) {
    throw err;
  }
};

const uploadFile = async (presignedUrl, file) => {
  try {
    const response = await axios.put(presignedUrl, file, {
      headers: {
        "Content-Type": file.type || "model/stl",
      },
      withCredentials: false,
    });

    return response.status === 200;
  } catch (error) {
    console.error("Erro ao enviar arquivo para o S3:", error);
    throw error;
  }
};

const enviarArquivosProjeto = async (nomeProjeto, arquivos) => {
  const urls = await gerarUrlsUpload(nomeProjeto, arquivos);

  await Promise.all(
    urls.map(async ({ upload_url }, i) => {
      const arquivo = arquivos[i];
      try {
        await uploadFile(upload_url, arquivo);
      } catch (err) {
        const status = err.response?.status;
        throw new Error(
          `Falha ao enviar o arquivo ${arquivo.name}${status ? ` (${status})` : ""}.`,
        );
      }
    }),
  );

  return urls.map(({ object_key }, i) => ({
    title: arquivos[i].name,
    object_key,
    size: arquivos[i].size,
    content_type: arquivos[i].type || "model/stl",
  }));
};

// ---------- Impressora ----------

const atualizarImpressora = async (id, dados) => {
  const response = await api_router.patch(`/printer/update/${id}`, dados);
  await api_router.post("/auth/refresh");
  return response.data;
};

// ---------- Download de arquivos ----------

const gerarUrlsDownload = async (arquivos) => {
  const request = arquivos.map((arquivo) => ({
    object_key: arquivo.object_key,
    file_name: arquivo.title,
  }));
  const response = await api_router.post(`/projects/storage/download`, request);
  await api_router.post("/auth/refresh");
  return response.data;
};

const baixarArquivo = async (arquivo) => {
  if (arquivo.download_url) {
    window.location.href = arquivo.download_url;
    return;
  }
  if (!arquivo.object_key) {
    throw new Error("Arquivo sem object_key; não é possível gerar o download.");
  }
  const resposta = await gerarUrlsDownload([arquivo]);
  const item = Array.isArray(resposta) ? resposta[0] : resposta;
  const url = typeof item === "string" ? item : item?.download_url || item?.url;
  if (!url) throw new Error("A API não retornou o link de download.");
  window.location.href = url;
};

// ---------- Apoio à tela de projetos ----------

const carregarFilamentos = async () => {
  try {
    const response = await api_router.get(`/filament/get_all`);
    await api_router.post("/auth/refresh");
    return response.data;
  } catch (err) {
    console.error(err);
    throw err;
  }
};

const resgatarImpressora = async (id) => {
  try {
    const response = await api_router.get(`/printer/get/${id}`);
    await api_router.post("/auth/refresh");
    return response.data;
  } catch (err) {
    console.error(err);
    throw err;
  }
};

const atualizarStatusProjeto = async (id, novoStatus) => {
  try {
    const response = await api_router.patch(`/projects/update/${id}`, {
      new_status: novoStatus,
    });
    await api_router.post("/auth/refresh");
    return response.data;
  } catch (err) {
    throw err;
  }
};

export {
  cadastrarProjeto,
  carregarProjetos,
  aceitarProjeto,
  carregarImpressoras,
  carregarProjetosDisponiveis,
  resgatarProjeto,
  atualizarProjeto,
  deletarProjeto,
  gerarUrlsUpload,
  uploadFile,
  enviarArquivosProjeto,
  carregarFilamentos,
  resgatarImpressora,
  atualizarStatusProjeto,
  atualizarImpressora,
  gerarUrlsDownload,
  baixarArquivo,
};