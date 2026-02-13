const express = require('express');
const entryInvoicesController = require('../controllers/entryInvoices');

const router = express.Router();

router.get('/', entryInvoicesController.list);
router.get('/:id', entryInvoicesController.getById);
router.post('/', entryInvoicesController.create);

module.exports = router;
