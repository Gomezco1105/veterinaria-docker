const prisma = require('../db/prisma');

function parseIdParam(idParam) {
  const id = Number.parseInt(idParam, 10);
  return Number.isNaN(id) ? null : id;
}

function parsePrice(value) {
  if (value === undefined || value === null) return null;
  const price = Number(value);
  return Number.isNaN(price) ? null : price;
}

function parseStock(value) {
  if (value === undefined || value === null) return null;
  const stock = Number.parseInt(value, 10);
  return Number.isNaN(stock) ? null : stock;
}

function parseDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function parseCategoryId(value) {
  if (value === undefined || value === null || value === '') return null;
  const categoryId = Number.parseInt(value, 10);
  return Number.isNaN(categoryId) ? null : categoryId;
}

function buildProductData(body) {
  const price = parsePrice(body.price);
  const stock = parseStock(body.stock);
  const expiryDate = parseDate(body.expiryDate);
  const categoryId = parseCategoryId(body.categoryId);

  return {
    name: body.name?.trim(),
    sku: body.sku?.trim() || null,
    description: body.description?.trim() || null,
    species: body.species?.trim() || null,
    batch: body.batch?.trim() || null,
    expiryDate,
    price,
    stock,
    categoryId
  };
}

function validateRequiredFields(data) {
  if (!data.name) return 'name is required';
  if (data.price === null) return 'price must be a number';
  if (data.stock === null) return 'stock must be an integer';
  return null;
}

exports.list = async (req, res, next) => {
  try {
    const categoryId = req.query.categoryId ? parseCategoryId(req.query.categoryId) : null;
    if (req.query.categoryId && categoryId === null) {
      return res.status(400).json({ error: 'invalid categoryId' });
    }

    const products = await prisma.product.findMany({
      where: categoryId ? { categoryId } : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        category: true
      }
    });
    res.json(products);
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

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        movements: {
          orderBy: { createdAt: 'desc' },
          take: 10
        }
      }
    });
    if (!product) {
      return res.status(404).json({ error: 'not found' });
    }

    return res.json(product);
  } catch (err) {
    return next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const data = buildProductData(req.body || {});
    if (data.stock === null) {
      data.stock = 0;
    }

    const error = validateRequiredFields(data);
    if (error) {
      return res.status(400).json({ error });
    }

    const product = await prisma.product.create({
      data,
      include: {
        category: true
      }
    });
    return res.status(201).json(product);
  } catch (err) {
    if (err.code === 'P2003') {
      return res.status(400).json({ error: 'invalid categoryId' });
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

    if (req.body?.stock !== undefined) {
      return res.status(400).json({ error: 'use stock movements to change stock' });
    }

    const data = buildProductData(req.body || {});
    if (data.name === undefined) delete data.name;
    if (data.price === null && req.body?.price !== undefined) {
      return res.status(400).json({ error: 'price must be a number' });
    }
    if (data.categoryId === null && req.body?.categoryId !== undefined) {
      return res.status(400).json({ error: 'categoryId must be an integer' });
    }

    delete data.stock;

    const product = await prisma.product.update({
      where: { id },
      data,
      include: {
        category: true
      }
    });
    return res.json(product);
  } catch (err) {
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'not found' });
    }
    if (err.code === 'P2003') {
      return res.status(400).json({ error: 'invalid categoryId' });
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

    await prisma.product.delete({ where: { id } });
    return res.status(204).send();
  } catch (err) {
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'not found' });
    }
    return next(err);
  }
};
