const express = require('express');
const router = express.Router();
const relatorioController = require('../controllers/relatorio.controller');

router.post('/gerar', async (req, res) => {
    await relatorioController.gerarRelatorio(req, res);
});

router.get('/:idUsuario', async (req, res) => {
    await relatorioController.getRelatorios(req, res);
});

module.exports = router;