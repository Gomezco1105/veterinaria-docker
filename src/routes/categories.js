const express = require('express');
const categoriesController = require('../controllers/categories');

const router = express.Router();

router.get('/', categoriesController.list);
router.get('/:id', categoriesController.getById);
router.post('/', categoriesController.create);
router.put('/:id', categoriesController.update);
router.delete('/:id', categoriesController.remove);

module.exports = router;
