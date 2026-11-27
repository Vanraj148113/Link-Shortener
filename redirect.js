const express = require('express');
const Link = require('../models/Link');
const Click = require('../models/Click');
const { detectDevice, referrerHost } = require('../utils/helpers');

const router = express.Router();

router.get('/:code', async (req, res, next) => {
  try {
    const link = await Link.findOne({ code: req.params.code });
    if (!link) return res.status(404).json({ error: 'Short link not found.' });
    if (link.expiresAt && link.expiresAt < new Date()) {
      return res.status(410).json({ error: 'This link has expired.' });
    }

    // Record the click without delaying the redirect.
    const ua = req.get('user-agent') || '';
    Promise.all([
      Link.updateOne({ _id: link._id }, { $inc: { clicks: 1 } }),
      Click.create({
        link: link._id,
        referrer: referrerHost(req.get('referer')),
        device: detectDevice(ua),
        userAgent: ua.slice(0, 300),
      }),
    ]).catch((err) => console.error('Failed to record click:', err.message));

    res.redirect(302, link.originalUrl);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
