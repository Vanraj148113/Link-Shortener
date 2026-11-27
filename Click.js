const mongoose = require('mongoose');

const clickSchema = new mongoose.Schema({
  link: { type: mongoose.Schema.Types.ObjectId, ref: 'Link', required: true, index: true },
  timestamp: { type: Date, default: Date.now },
  referrer: { type: String, default: 'direct' },
  device: { type: String, default: 'unknown' },
  userAgent: { type: String, default: '' },
});

module.exports = mongoose.model('Click', clickSchema);
