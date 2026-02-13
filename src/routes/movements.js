const express = require('express');
const movementsController = require('../controllers/movements');

const router = express.Router();

router.get('/', movementsController.list);
router.get('/:id', movementsController.getById);
router.post('/', movementsController.create);

module.exports = router;
