const express = require('express');
const Link = require('../models/Link');
const Click = require('../models/Click');
const { generateCode, isValidUrl, isValidAlias } = require('../utils/helpers');

const router = express.Router();
const BASE_URL = () => (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');

const present = (l) => ({
  code: l.code,
  shortUrl: `${BASE_URL()}/${l.code}`,
  originalUrl: l.originalUrl,
  clicks: l.clicks,
  expiresAt: l.expiresAt,
  createdAt: l.createdAt,
});

// Create a short link
router.post('/links', async (req, res, next) => {
  try {
    const { url, alias, expiresInDays } = req.body || {};

    if (!url || !isValidUrl(url)) {
      return res.status(400).json({ error: 'A valid http(s) "url" is required.' });
    }
    if (alias !== undefined && !isValidAlias(alias)) {
      return res.status(400).json({ error: 'Alias must be 3-30 chars (letters, numbers, - or _) and not reserved.' });
    }
    let expiresAt = null;
    if (expiresInDays !== undefined) {
      const days = Number(expiresInDays);
      if (!Number.isFinite(days) || days <= 0) {
        return res.status(400).json({ error: '"expiresInDays" must be a positive number.' });
      }
      expiresAt = new Date(Date.now() + days * 86400000);
    }

    // Custom alias: a duplicate is a 409. Generated code: retry on collision.
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const link = await Link.create({ code: alias || generateCode(), originalUrl: url, expiresAt });
        return res.status(201).json(present(link));
      } catch (err) {
        if (err.code !== 11000) throw err;
        if (alias) return res.status(409).json({ error: 'That alias is already taken.' });
      }
    }
    res.status(500).json({ error: 'Could not generate a unique code, please retry.' });
  } catch (err) {
    next(err);
  }
});

// List links (newest first, paginated)
router.get('/links', async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);
    const [links, total] = await Promise.all([
      Link.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Link.countDocuments(),
    ]);
    res.json({ page, limit, total, links: links.map(present) });
  } catch (err) {
    next(err);
  }
});

// Analytics for one link
router.get('/links/:code/stats', async (req, res, next) => {
  try {
    const link = await Link.findOne({ code: req.params.code });
    if (!link) return res.status(404).json({ error: 'Link not found.' });

    const since = new Date(Date.now() - 30 * 86400000);
    const [byDay, referrers, devices, last] = await Promise.all([
      Click.aggregate([
        { $match: { link: link._id, timestamp: { $gte: since } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } }, clicks: { $sum: 1 } } },
        { $sort: { _id: 1 } },
        { $project: { _id: 0, date: '$_id', clicks: 1 } },
      ]),
      Click.aggregate([
        { $match: { link: link._id } },
        { $group: { _id: '$referrer', clicks: { $sum: 1 } } },
        { $sort: { clicks: -1 } },
        { $limit: 5 },
        { $project: { _id: 0, referrer: '$_id', clicks: 1 } },
      ]),
      Click.aggregate([
        { $match: { link: link._id } },
        { $group: { _id: '$device', clicks: { $sum: 1 } } },
        { $project: { _id: 0, device: '$_id', clicks: 1 } },
      ]),
      Click.findOne({ link: link._id }).sort({ timestamp: -1 }).select('timestamp'),
    ]);

    res.json({
      ...present(link),
      lastClickedAt: last ? last.timestamp : null,
      clicksByDay: byDay,
      topReferrers: referrers,
      devices,
    });
  } catch (err) {
    next(err);
  }
});

// Delete a link and its click history
router.delete('/links/:code', async (req, res, next) => {
  try {
    const link = await Link.findOneAndDelete({ code: req.params.code });
    if (!link) return res.status(404).json({ error: 'Link not found.' });
    await Click.deleteMany({ link: link._id });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
