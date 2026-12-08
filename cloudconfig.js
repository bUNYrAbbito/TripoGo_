const path = require("path");
const multer = require("multer");
const { createClient } = require("@supabase/supabase-js");
const ExpressError = require("./Error/error");

const SUPABASE_BUCKET = process.env.SUPABASE_BUCKET || "tripogo-images";

function isSupabaseStorageConfigured() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

if (!isSupabaseStorageConfigured()) {
  console.warn(
    "⚠️ Missing Supabase Storage credentials (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY) in .env. Image uploads will fail until configured."
  );
}

let supabaseClient = null;
let bucketEnsured = false;

function getSupabaseClient() {
  if (!isSupabaseStorageConfigured()) {
    throw new ExpressError(
      500,
      "Supabase Storage is not configured. Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env."
    );
  }
  if (!supabaseClient) {
    supabaseClient = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );
  }
  return supabaseClient;
}

async function ensureBucketExists(supabase) {
  if (bucketEnsured) return;
  const { data: buckets, error: listErr } = await supabase.storage.listBuckets();
  if (listErr) {
    throw new ExpressError(500, `Supabase bucket error: ${listErr.message}`);
  }
  const exists = (buckets || []).some((b) => b.name === SUPABASE_BUCKET);
  if (!exists) {
    const { error: createErr } = await supabase.storage.createBucket(SUPABASE_BUCKET, {
      public: true,
    });
    if (createErr && !/already exists/i.test(createErr.message)) {
      throw new ExpressError(500, `Failed to create Supabase bucket: ${createErr.message}`);
    }
  }
  bucketEnsured = true;
}

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 }, // 4 MB (fits Vercel serverless payload limit)
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new ExpressError(400, "Only JPG, PNG, WEBP, and GIF images are allowed."));
    }
  },
});

async function uploadToSupabase(file) {
  const supabase = getSupabaseClient();
  await ensureBucketExists(supabase);

  const ext = path.extname(file.originalname || "").toLowerCase() || ".jpg";
  const baseName = path
    .basename(file.originalname || "listing", ext)
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, 40);
  const filePath = `${Date.now()}-${baseName}${ext}`;

  const { error: uploadErr } = await supabase.storage
    .from(SUPABASE_BUCKET)
    .upload(filePath, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  if (uploadErr) {
    throw new ExpressError(500, `Image upload failed: ${uploadErr.message}`);
  }

  const { data } = supabase.storage.from(SUPABASE_BUCKET).getPublicUrl(filePath);
  return {
    filename: filePath,
    url: data.publicUrl,
  };
}

async function deleteFromSupabase(filename) {
  if (!filename || filename === "listingimage" || !isSupabaseStorageConfigured()) {
    return;
  }
  try {
    const supabase = getSupabaseClient();
    await supabase.storage.from(SUPABASE_BUCKET).remove([filename]);
  } catch (err) {
    console.warn("Could not delete Supabase Storage file:", err.message);
  }
}

module.exports = {
  upload,
  uploadToSupabase,
  deleteFromSupabase,
};
