const express = require('express');
const router = express.Router();
const outfitLogic = require('../logic/outfitLogic');
const { statusOf } = require('../logic/errors');
const { verifyAuth } = require('../middleware/authMiddleware');

// El usuario sale siempre de la sesión (verifyAuth), nunca del userId que envía el navegador.
const sessionUserId = (req) => String(req.user._id);

// Obtener todos los outfits de un usuario
router.get('/api/outfits', verifyAuth, async (req, res) => {
  try {
    const outfits = await outfitLogic.getOutfits(sessionUserId(req));
    res.json(outfits);
  } catch (error) {
    res.status(statusOf(error, 500)).json({ error: error.message });
  }
});

// Guardar un nuevo outfit
router.post('/api/outfits', verifyAuth, async (req, res) => {
  try {
    const savedOutfit = await outfitLogic.addOutfit({ ...req.body, userId: sessionUserId(req) });
    res.status(201).json({ message: 'Outfit guardado con éxito', outfit: savedOutfit });
  } catch (error) {
    res.status(statusOf(error, 400)).json({ error: error.message });
  }
});

// Actualizar un outfit (cambiar el nombre o moverlo de colección)
router.put('/api/outfits/:id', verifyAuth, async (req, res) => {
  try {
    const updated = await outfitLogic.updateOutfit(req.params.id, sessionUserId(req), req.body);
    res.json({ message: 'Outfit actualizado', outfit: updated });
  } catch (error) {
    res.status(statusOf(error, 500)).json({ error: error.message });
  }
});

// Eliminar un outfit (también se quita del calendario)
router.delete('/api/outfits/:id', verifyAuth, async (req, res) => {
  try {
    const deleted = await outfitLogic.removeOutfit(req.params.id, sessionUserId(req));
    res.json({ message: 'Outfit eliminado', deleted });
  } catch (error) {
    res.status(statusOf(error, 500)).json({ error: error.message });
  }
});

module.exports = router;