const express = require('express');
const router = express.Router();
const collectionLogic = require('../logic/collectionLogic');
const { statusOf } = require('../logic/errors');
const { verifyAuth } = require('../middleware/authMiddleware');

// El usuario sale siempre de la sesión (verifyAuth), nunca del userId que envía el navegador.
const sessionUserId = (req) => String(req.user._id);

// Obtener todas las colecciones de un usuario
router.get('/api/collections', verifyAuth, async (req, res) => {
  try {
    const collections = await collectionLogic.getCollections(sessionUserId(req));
    res.json(collections);
  } catch (error) {
    res.status(statusOf(error, 500)).json({ error: error.message });
  }
});

// Crear una nueva colección
router.post('/api/collections', verifyAuth, async (req, res) => {
  try {
    const newCollection = await collectionLogic.addCollection({ ...req.body, userId: sessionUserId(req) });
    res.status(201).json(newCollection);
  } catch (error) {
    res.status(statusOf(error, 400)).json({ error: error.message });
  }
});

// Renombrar una colección
router.put('/api/collections/:id', verifyAuth, async (req, res) => {
  try {
    const updated = await collectionLogic.renameCollection(req.params.id, sessionUserId(req), req.body.name);
    res.json(updated);
  } catch (error) {
    res.status(statusOf(error, 500)).json({ error: error.message });
  }
});

// Eliminar una colección
router.delete('/api/collections/:id', verifyAuth, async (req, res) => {
  try {
    const deleted = await collectionLogic.removeCollection(req.params.id, sessionUserId(req));
    res.json({ message: 'Colección eliminada', deleted });
  } catch (error) {
    res.status(statusOf(error, 500)).json({ error: error.message });
  }
});

module.exports = router;