const { pool, isValidUuid } = require("../db");

async function findById(id) {
  if (!isValidUuid(id)) return null;
  const { rows } = await pool.query("SELECT * FROM reviews WHERE id = $1", [id]);
  const r = rows[0];
  if (!r) return null;
  return {
    _id: r.id,
    id: r.id,
    listingId: r.listing_id,
    authorId: r.author_id,
    comment: r.comment,
    rating: Number(r.rating),
    createdAt: r.created_at,
  };
}

async function create({ listingId, authorId, comment, rating }) {
  const { rows } = await pool.query(
    `INSERT INTO reviews (listing_id, author_id, comment, rating)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [listingId, authorId, comment, Number(rating)]
  );
  return rows[0];
}

async function deleteById(reviewId, listingId) {
  await pool.query("DELETE FROM reviews WHERE id = $1 AND listing_id = $2", [
    reviewId,
    listingId,
  ]);
}

module.exports = {
  findById,
  create,
  deleteById,
};
