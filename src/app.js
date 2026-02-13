const express = require('express');
const productsRouter = require('./routes/products');
const categoriesRouter = require('./routes/categories');
const movementsRouter = require('./routes/movements');
const entryInvoicesRouter = require('./routes/entryInvoices');

const app = express();

app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/products', productsRouter);
app.use('/categories', categoriesRouter);
app.use('/movements', movementsRouter);
app.use('/entry-invoices', entryInvoicesRouter);

app.use((err, _req, res, _next) => {
  // Generic error handler to avoid leaking internals
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;
