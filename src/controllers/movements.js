const prisma = require('../db/prisma');

const MOVEMENT_TYPES = new Set(['ENTRY', 'EXIT', 'ADJUSTMENT']);

function parseIdParam(idParam) {
  const id = Number.parseInt(idParam, 10);
  return Number.isNaN(id) ? null : id;
}

function parseQuantity(value) {
  if (value === undefined || value === null) return null;
  const qty = Number.parseInt(value, 10);
  return Number.isNaN(qty) ? null : qty;
}

function parseType(value) {
  if (!value) return null;
  const type = String(value).toUpperCase();
  return MOVEMENT_TYPES.has(type) ? type : null;
}

function buildMovementData(body) {
  return {
    productId: parseIdParam(body.productId),
    type: parseType(body.type),
    quantity: parseQuantity(body.quantity),
    note: body.note?.trim() || null,
    reference: body.reference?.trim() || null
  };
}

function validateMovement(data) {
  if (!data.productId) return 'productId is required';
  if (!data.type) return 'type must be ENTRY, EXIT, or ADJUSTMENT';
  if (data.quantity === null) return 'quantity must be an integer';
  if (data.type === 'ADJUSTMENT' && data.quantity === 0) return 'quantity must be non-zero';
  if (data.type !== 'ADJUSTMENT' && data.quantity <= 0) return 'quantity must be greater than zero';
  return null;
}

function getStockDelta(type, quantity) {
  if (type === 'ENTRY') return quantity;
  if (type === 'EXIT') return -quantity;
  return quantity;
}

exports.list = async (req, res, next) => {
  try {
    const productId = req.query.productId ? parseIdParam(req.query.productId) : null;
    if (req.query.productId && !productId) {
      return res.status(400).json({ error: 'invalid productId' });
    }

    const type = req.query.type ? parseType(req.query.type) : null;
    if (req.query.type && !type) {
      return res.status(400).json({ error: 'invalid type' });
    }

    const where = {};
    if (productId) where.productId = productId;
    if (type) where.type = type;

    const movements = await prisma.stockMovement.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        product: {
          select: { id: true, name: true, sku: true }
        }
      }
    });

    res.json(movements);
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

    const movement = await prisma.stockMovement.findUnique({
      where: { id },
      include: {
        product: {
          select: { id: true, name: true, sku: true }
        }
      }
    });

    if (!movement) {
      return res.status(404).json({ error: 'not found' });
    }

    return res.json(movement);
  } catch (err) {
    return next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const data = buildMovementData(req.body || {});
    const error = validateMovement(data);
    if (error) {
      return res.status(400).json({ error });
    }

    const delta = getStockDelta(data.type, data.quantity);

    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: data.productId } });
      if (!product) {
        return { error: 'product not found' };
      }

      if (product.stock + delta < 0) {
        return { error: 'insufficient stock' };
      }

      const movement = await tx.stockMovement.create({
        data: {
          productId: data.productId,
          type: data.type,
          quantity: data.quantity,
          note: data.note,
          reference: data.reference
        }
      });

      const updatedProduct = await tx.product.update({
        where: { id: data.productId },
        data: {
          stock: { increment: delta }
        }
      });

      return { movement, product: updatedProduct };
    });

    if (result.error === 'product not found') {
      return res.status(404).json({ error: 'product not found' });
    }
    if (result.error === 'insufficient stock') {
      return res.status(409).json({ error: 'insufficient stock' });
    }

    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
};
