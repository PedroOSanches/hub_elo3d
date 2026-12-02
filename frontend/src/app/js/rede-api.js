const rede = async () => {
    const response = await api_router.get('/network');

    const parceirosFormatados = response.data.map(item => {
        const user = item.user;

        const projetos = item.projects.map(project => {
            const status = project.order_status || {};

            return {
                nome: project.title,

                adocao: status.waiting_for_partner
                    ? new Date(status.waiting_for_partner).toLocaleDateString('pt-BR')
                    : "—",

                conclusao: status.delivered
                    ? new Date(status.delivered).toLocaleDateString('pt-BR')
                    : "—",

                prazo: project.date_end
                    ? new Date(project.date_end + "T12:00:00").toLocaleDateString('pt-BR')
                    : "—"
            };
        });

        return {
            id: user.user_id,
            nome: user.name,
            cidade: `${user.address.city} - ${user.address.state}`,
            endereco: `${user.address.street}, ${user.address.number}, ${user.address.neighborhood}, ${user.address.city} - ${user.address.state}`,
            anoParceria: new Date(user.created_at).getFullYear(),
            telefone: formatarTelefone(user.phone),
            email: user.email,
            impressoras: item.printers.length,
            projetosAtivos: projetos.filter(project => project.conclusao === "—").length,
            projetos
        };
    });
    await api_router.post(
        '/auth/refresh'
    )
    return parceirosFormatados;
};

function formatarTelefone(telefone) {
    const numeros = telefone.replace(/\D/g, "");

    return numeros.replace(
        /^(\d{2})(\d{2})(\d)(\d{4})(\d{4})$/,
        "+$1 ($2) $3 $4-$5"
    );
}