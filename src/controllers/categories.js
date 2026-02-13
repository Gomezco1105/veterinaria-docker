const prisma = require('../db/prisma');

function parseIdParam(idParam) {
  const id = Number.parseInt(idParam, 10);
  return Number.isNaN(id) ? null : id;
}

function buildCategoryData(body) {
  return {
    name: body.name?.trim(),
    description: body.description?.trim() || null
  };
}

function validateRequiredFields(data) {
  if (!data.name) return 'name is required';
  return null;
}

exports.list = async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { createdAt: 'desc' }
    });
    res.json(categories);
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'invalid id' });
    }

    const category = await prisma.category.findUnique({ where: { id } });
    if (!category) {
      return res.status(404).json({ error: 'not found' });
    }

    return res.json(category);
  } catch (err) {
    return next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const data = buildCategoryData(req.body || {});
    const error = validateRequiredFields(data);
    if (error) {
      return res.status(400).json({ error });
    }

    const category = await prisma.category.create({ data });
    return res.status(201).json(category);
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'name must be unique' });
    }
    return next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'invalid id' });
    }

    const data = buildCategoryData(req.body || {});
    if (data.name === undefined) delete data.name;

    const category = await prisma.category.update({ where: { id }, data });
    return res.json(category);
  } catch (err) {
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'not found' });
    }
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'name must be unique' });
    }
    return next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const id = parseIdParam(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'invalid id' });
    }

    await prisma.category.delete({ where: { id } });
    return res.status(204).send();
  } catch (err) {
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'not found' });
    }
    return next(err);
  }
};
