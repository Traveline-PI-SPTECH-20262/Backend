const painelService = require('../services/painel.service');

async function getfuncionarios(req, res){
    idagencia = req.params.idagencia
    const result = await painelService.getfuncionarios(idagencia);
    return res.status(200).json(result);
}

async function listarCargos(req, res) {
    try {
        const idagencia = req.params.idagencia;
        const result = await painelService.listarCargos(idagencia);
        return res.status(200).json(result);
    } catch (error) {
        console.error('Erro ao listar cargos:', error);
        return res.status(500).json({ error: 'Erro interno do servidor' });
    }
}

async function atualizarCargo(req, res) {
    const idCargo = Number(req.params.idCargo);
    const { cargo, telas } = req.body;

    try {
        const resultado = await painelService.atualizarCargo(idCargo, { cargo, telas });
        return res.status(200).json(resultado);
    } catch (erro) {
        if (erro.statusCode) {
            return res.status(erro.statusCode).json({ message: erro.message });
        }
        if (erro.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'Já existe um cargo com esse nome.' });
        }

        console.error('Erro ao atualizar cargo:', erro);
        return res.status(500).json({ message: 'Não foi possível atualizar o cargo.' });
    }
}

async function atualizarFuncionario(req, res) {
    const idFuncionario = Number(req.params.idFuncionario);
    const { nome, cargo, email } = req.body;

    try {
        const resultado = await painelService.atualizarFuncionario(idFuncionario, { nome, cargo, email });
        return res.status(200).json(resultado);
    } catch (erro) {
        if (erro.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
        message: 'Este e-mail já está cadastrado.'
    });
}
        if (erro.statusCode) {
            return res.status(erro.statusCode).json({ message: erro.message });
        }

        console.error('Erro ao atualizar funcionário:', erro);
        return res.status(500).json({ message: 'Não foi possível atualizar o funcionário.' });
    }
}

async function excluirCargo(req, res) {
    const idCargo = Number(req.params.idCargo);

    try {
        const resultado = await painelService.excluirCargo(idCargo);
        return res.status(200).json(resultado);
    } catch (erro) {
        if (erro.statusCode) {
            return res.status(erro.statusCode).json({ message: erro.message });
        }

        console.error('Erro ao excluir cargo:', erro);
        return res.status(500).json({ message: 'Não foi possível excluir o cargo.' });
    }
}

async function excluirFuncionario(req, res) {
    const idFuncionario = Number(req.params.idFuncionario);
    try {
        const resultado = await painelService.excluirFuncionario(idFuncionario);
        return res.status(200).json(resultado);
    } catch (erro) {
        if (erro.statusCode) {
            return res.status(erro.statusCode).json({ message: erro.message });
        }
        console.error('Erro ao excluir funcionário:', erro);
        return res.status(500).json({ message: 'Não foi possível excluir o funcionário.' });
    }
}

async function criarCargo(req, res) {
    const { cargo, telas, idAgencia } = req.body;
    const agenciaId = Number(idAgencia);

    if (!Number.isInteger(agenciaId) || agenciaId <= 0) {
        return res.status(400).json({ message: 'Agência inválida.' });
    }

    if (typeof cargo !== 'string' || !cargo.trim() ||
        !Array.isArray(telas) || !telas.every((tela) => typeof tela === 'string')) {
        return res.status(400).json({ message: 'Dados do cargo inválidos.' });
    }

    try {
        const resultado = await painelService.criarCargo(agenciaId, { cargo, telas });
        return res.status(201).json(resultado);
    } catch (erro) {
        if (erro.statusCode) {
            return res.status(erro.statusCode).json({ message: erro.message });
        }

        console.error('Erro ao criar cargo:', erro);
        return res.status(500).json({ message: 'Não foi possível criar o cargo.' });
    }
}

module.exports = {
    getfuncionarios,
    listarCargos,
    atualizarCargo,
    atualizarFuncionario,
    excluirFuncionario,
    excluirCargo,
    criarCargo
};
