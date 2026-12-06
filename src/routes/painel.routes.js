const express = require('express');
const router = express.Router();

const painelController = require('../controllers/painel.controller');

router.get('/:idagencia', function (req, res) {
    painelController.getfuncionarios(req, res);
});

router.get('/cargos/:idagencia', function(req, res) {
    painelController.listarCargos(req, res);
});

router.put('/cargos/:idCargo', function(req, res) {
    painelController.atualizarCargo(req, res);
});

router.put('/funcionarios/:idFuncionario', function(req, res) {
    painelController.atualizarFuncionario(req, res);
});

router.delete('/cargos/:idCargo', function(req, res) {
    painelController.excluirCargo(req, res);
});

router.delete('/funcionarios/:idFuncionario', function(req, res) {
    painelController.excluirFuncionario(req, res);
});

router.post('/cargos', function(req, res) {
    painelController.criarCargo(req, res);
});

module.exports = router