const prisma = require('../db/prisma');

function parseIdParam(idParam) {
  const id = Number.parseInt(idParam, 10);
  return Number.isNaN(id) ? null : id;
}

function parseDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function parseQuantity(value) {
  if (value === undefined || value === null) return null;
  const qty = Number.parseInt(value, 10);
  return Number.isNaN(qty) ? null : qty;
}

function parseUnitPrice(value) {
  if (value === undefined || value === null || value === '') return null;
  const price = Number(value);
  return Number.isNaN(price) ? null : price;
}

function buildInvoiceData(body) {
  return {
    number: body.number?.trim(),
    supplierName: body.supplierName?.trim() || null,
    invoiceDate: parseDate(body.invoiceDate),
    note: body.note?.trim() || null,
    items: Array.isArray(body.items) ? body.items : []
  };
}

function normalizeItems(items) {
  return items.map((item) => ({
    productId: parseIdParam(item.productId),
    quantity: parseQuantity(item.quantity),
    unitPrice: parseUnitPrice(item.unitPrice)
  }));
}

function validateInvoice(data, normalizedItems) {
  if (!data.number) return 'number is required';
  if (!normalizedItems.length) return 'items are required';

  for (const [index, item] of normalizedItems.entries()) {
    if (!item.productId) return `items[${index}].productId is required`;
    if (item.quantity === null || item.quantity <= 0) {
      return `items[${index}].quantity must be greater than zero`;
    }
    if (item.unitPrice !== null && item.unitPrice < 0) {
      return `items[${index}].unitPrice must be zero or greater`;
    }
  }

  return null;
}

exports.list = async (_req, res, next) => {
  try {
    const invoices = await prisma.entryInvoice.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true, sku: true } }
          }
        }
      }
    });
    res.json(invoices);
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

    const invoice = await prisma.entryInvoice.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true, sku: true } }
          }
        },
        movements: true
      }
    });

    if (!invoice) {
      return res.status(404).json({ error: 'not found' });
    }

    return res.json(invoice);
  } catch (err) {
    return next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const data = buildInvoiceData(req.body || {});
    const normalizedItems = normalizeItems(data.items);
    const error = validateInvoice(data, normalizedItems);
    if (error) {
      return res.status(400).json({ error });
    }

    const result = await prisma.$transaction(async (tx) => {
      const productIds = normalizedItems.map((item) => item.productId);
      const products = await tx.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true }
      });

      if (products.length !== productIds.length) {
        return { error: 'one or more products not found' };
      }

      const invoice = await tx.entryInvoice.create({
        data: {
          number: data.number,
          supplierName: data.supplierName,
          invoiceDate: data.invoiceDate,
          note: data.note,
          items: {
            createMany: {
              data: normalizedItems.map((item) => ({
                productId: item.productId,
                quantity: item.quantity,
                unitPrice: item.unitPrice
              }))
            }
          }
        }
      });

      const movementData = normalizedItems.map((item) => ({
        productId: item.productId,
        type: 'ENTRY',
        quantity: item.quantity,
        note: data.note,
        reference: data.number,
        entryInvoiceId: invoice.id
      }));

      await tx.stockMovement.createMany({ data: movementData });

      for (const item of normalizedItems) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: { increment: item.quantity }
          }
        });
      }

      return invoice;
    });

    if (result?.error === 'one or more products not found') {
      return res.status(404).json({ error: result.error });
    }

    const invoice = await prisma.entryInvoice.findUnique({
      where: { id: result.id },
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true, sku: true } }
          }
        },
        movements: true
      }
    });

    return res.status(201).json(invoice);
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'number must be unique' });
    }
    return next(err);
  }
};
