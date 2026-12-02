const Clothing = require('../models/Clothing');

const findByUser = (userId) => Clothing.find({ userId });
const create = (data) => new Clothing(data).save();
// Editar y borrar filtran también por userId: si el documento es de otro usuario, no se encuentra.
const update = (id, userId, updates) => Clothing.findOneAndUpdate({ _id: id, userId }, updates, { new: true });
const remove = (id, userId) => Clothing.findOneAndDelete({ _id: id, userId });
const removeByUser = (userId) => Clothing.deleteMany({ userId });

module.exports = { findByUser, create, update, remove, removeByUser };