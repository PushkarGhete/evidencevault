import * as searchService from '../services/searchService.js';
import asyncHandler from '../utils/asyncHandler.js';

export const globalSearch = asyncHandler(async (req, res) => {
  const results = await searchService.globalSearch(req.user, req.query);
  res.json({ success: true, data: results });
});
