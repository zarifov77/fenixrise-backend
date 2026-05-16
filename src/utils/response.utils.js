const ok = (res, data, message = "Success", statusCode = 200) =>
  res.status(statusCode).json({ success: true, message, data });

const created = (res, data, message = "Created") =>
  ok(res, data, message, 201);

const fail = (res, message = "Error", statusCode = 400) =>
  res.status(statusCode).json({ success: false, error: message });

const paginate = (res, data, total, page, limit) =>
  res.status(200).json({
    success: true,
    data,
    pagination: {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / limit),
    },
  });

module.exports = { ok, created, fail, paginate };
