const Outfit = require('../models/Outfit');

const findByUser = (userId) => Outfit.find({ userId });
const create = (data) => new Outfit(data).save();
// Editar y borrar filtran también por userId: si el documento es de otro usuario, no se encuentra.
const update = (id, userId, updates) => Outfit.findOneAndUpdate({ _id: id, userId }, updates, { new: true });
const remove = (id, userId) => Outfit.findOneAndDelete({ _id: id, userId });
const removeByUser = (userId) => Outfit.deleteMany({ userId });

module.exports = { findByUser, create, update, remove, removeByUser };