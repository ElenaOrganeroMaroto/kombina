const express = require('express');
const router = express.Router();
const calendarLogic = require('../logic/calendarLogic');
const { statusOf } = require('../logic/errors');
const { verifyAuth } = require('../middleware/authMiddleware');

// El usuario sale siempre de la sesión (verifyAuth), nunca del userId que envía el navegador.
const sessionUserId = (req) => String(req.user._id);

// Devuelve las asignaciones del usuario como { 'AAAA-MM-DD': [idOutfit, ...] }
router.get('/api/calendar', verifyAuth, async (req, res) => {
  try {
    const map = await calendarLogic.getCalendar(sessionUserId(req));
    res.json(map);
  } catch (error) {
    res.status(statusOf(error, 500)).json({ error: error.message });
  }
});

// Fija los outfits de un día (lista vacía = quitar el día)
router.put('/api/calendar/:date', verifyAuth, async (req, res) => {
  try {
    const { outfitIds } = req.body;
    const result = await calendarLogic.setDay(sessionUserId(req), req.params.date, outfitIds);
    res.json(result);
  } catch (error) {
    res.status(statusOf(error, 400)).json({ error: error.message });
  }
});

module.exports = router;