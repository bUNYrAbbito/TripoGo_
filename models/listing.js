const { pool, isValidUuid } = require("../db");

function mapListingRow(row) {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    title: row.title,
    description: row.description || "",
    image: {
      url: row.image_url,
      filename: row.image_filename,
    },
    price: Number(row.price),
    location: row.location,
    country: row.country,
    ownerId: row.owner_id,
    avgRating: row.avg_rating != null ? String(row.avg_rating) : null,
    createdAt: row.created_at,
  };
}

async function findAllWithAvgRating(searchQuery = "") {
  const q = typeof searchQuery === "string" ? searchQuery.trim() : "";
  if (q) {
    const pattern = `%${q}%`;
    const { rows } = await pool.query(
      `SELECT l.*, ROUND(AVG(r.rating)::numeric, 1) AS avg_rating
       FROM listings l
       LEFT JOIN reviews r ON r.listing_id = l.id
       WHERE l.title ILIKE $1
          OR l.location ILIKE $1
          OR l.country ILIKE $1
          OR l.description ILIKE $1
       GROUP BY l.id
       ORDER BY l.created_at DESC`,
      [pattern]
    );
    return rows.map(mapListingRow);
  }

  const { rows } = await pool.query(`
    SELECT l.*, ROUND(AVG(r.rating)::numeric, 1) AS avg_rating
    FROM listings l
    LEFT JOIN reviews r ON r.listing_id = l.id
    GROUP BY l.id
    ORDER BY l.created_at DESC
  `);
  return rows.map(mapListingRow);
}

async function findById(id) {
  if (!isValidUuid(id)) return null;
  const { rows } = await pool.query("SELECT * FROM listings WHERE id = $1", [id]);
  return mapListingRow(rows[0]);
}

async function findByIdWithDetails(id) {
  if (!isValidUuid(id)) return null;
  const { rows: listingRows } = await pool.query(
    `SELECT l.*, u.username AS owner_username, u.email AS owner_email
     FROM listings l
     LEFT JOIN users u ON u.id = l.owner_id
     WHERE l.id = $1`,
    [id]
  );

  if (!listingRows[0]) return null;
  const row = listingRows[0];

  const { rows: reviewRows } = await pool.query(
    `SELECT r.id, r.comment, r.rating, r.created_at, r.author_id, u.username AS author_username
     FROM reviews r
     LEFT JOIN users u ON u.id = r.author_id
     WHERE r.listing_id = $1
     ORDER BY r.created_at DESC`,
    [id]
  );

  const reviews = reviewRows.map((r) => ({
    _id: r.id,
    id: r.id,
    comment: r.comment,
    rating: Number(r.rating),
    createdAt: r.created_at,
    author: r.author_id
      ? { _id: r.author_id, id: r.author_id, username: r.author_username }
      : null,
  }));

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  return {
    ...mapListingRow(row),
    owner: row.owner_id
      ? {
          _id: row.owner_id,
          id: row.owner_id,
          username: row.owner_username,
          email: row.owner_email,
        }
      : null,
    reviews,
    avgRating,
  };
}

async function create({ title, description, price, location, country, image, ownerId }) {
  const { rows } = await pool.query(
    `INSERT INTO listings (title, description, price, location, country, image_url, image_filename, owner_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING *`,
    [
      title,
      description,
      Number(price),
      location,
      country,
      image?.url || null,
      image?.filename || null,
      ownerId,
    ]
  );
  return mapListingRow(rows[0]);
}

async function updateById(id, { title, description, price, location, country, image }) {
  if (image) {
    const { rows } = await pool.query(
      `UPDATE listings
       SET title = $1, description = $2, price = $3, location = $4, country = $5,
           image_url = $6, image_filename = $7
       WHERE id = $8
       RETURNING *`,
      [title, description, Number(price), location, country, image.url, image.filename, id]
    );
    return mapListingRow(rows[0]);
  }

  const { rows } = await pool.query(
    `UPDATE listings
     SET title = $1, description = $2, price = $3, location = $4, country = $5
     WHERE id = $6
     RETURNING *`,
    [title, description, Number(price), location, country, id]
  );
  return mapListingRow(rows[0]);
}

async function deleteById(id) {
  await pool.query("DELETE FROM listings WHERE id = $1", [id]);
}

async function seedAll(items, ownerId) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM listings");
    for (const item of items) {
      await client.query(
        `INSERT INTO listings (title, description, price, location, country, image_url, image_filename, owner_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          item.title,
          item.description || "",
          Number(item.price),
          item.location,
          item.country,
          item.image?.url || null,
          item.image?.filename || null,
          ownerId,
        ]
      );
    }
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  findAllWithAvgRating,
  findById,
  findByIdWithDetails,
  create,
  updateById,
  deleteById,
  seedAll,
};
