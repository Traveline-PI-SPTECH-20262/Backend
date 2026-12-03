const relatorioService = require('../services/relatorio.service')

async function gerarRelatorio(req, res) {
    const { idUsuario, idAgencia } = req.body;
    if (!idUsuario || !idAgencia) {
        return res.status(400).json({ error: 'Parâmetros inválidos' })
    }
    try {
        const podeGerar = await relatorioService.podeGerarRelatorio(idUsuario, idAgencia)
        const relatorio = podeGerar ? await relatorioService.gerarRelatorio(idUsuario, idAgencia) : { message: 'Relatórios atualizados. Suba uma nova planilha para gerar novos relatórios.' }
        return res.json(relatorio)
    } catch (error) {
        console.error('Erro ao gerar relatório:', error)
        return res.status(500).json({ error: 'Erro ao gerar relatório' })
    }
}

async function getRelatorios(req, res) {
    const { idUsuario } = req.params;
    if (!idUsuario) {
        return res.status(400).json({ error: 'Parâmetros inválidos' })
    }
    try {
        const relatorios = await relatorioService.getRelatorios(idUsuario)
        return res.json(relatorios)
    } catch (error) {
        console.error('Erro ao buscar relatórios:', error)
        return res.status(500).json({ error: 'Erro ao buscar relatórios' })
    }
}

module.exports = { gerarRelatorio, getRelatorios }
